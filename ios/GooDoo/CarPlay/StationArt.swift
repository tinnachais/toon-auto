import UIKit

/// Station pictures for the CarPlay lists and Now Playing: the station's own logo when it loads
/// and is big enough to read, otherwise a coloured badge with the start of its name.
enum StationArt {
    private static let size = CGSize(width: 120, height: 120)
    private static let cache = NSCache<NSURL, UIImage>()
    private static let badges = NSCache<NSString, UIImage>()
    /// Directory entries that point at parked-domain placeholders instead of a logo.
    private static let blockedHosts = ["sedoparking.com"]

    /// The logo if it has been loaded already, else the badge. Never waits.
    static func image(for station: Station) -> UIImage {
        if let url = station.favicon, let hit = cache.object(forKey: url as NSURL) { return hit }
        return badge(for: station.name)
    }

    /// Loads the station's logo, framed for the car. nil when it has none or it can't be used.
    static func load(_ station: Station) async -> UIImage? {
        guard let url = station.favicon else { return nil }
        if let hit = cache.object(forKey: url as NSURL) { return hit }
        if let host = url.host?.lowercased(), blockedHosts.contains(where: { host.hasSuffix($0) }) { return nil }
        var req = URLRequest(url: url, timeoutInterval: 8)
        req.setValue("GooDoo/1.0", forHTTPHeaderField: "User-Agent")
        guard let (data, resp) = try? await URLSession.shared.data(for: req),
              (resp as? HTTPURLResponse).map({ (200..<300).contains($0.statusCode) }) ?? true,
              let logo = UIImage(data: data),
              min(logo.size.width * logo.scale, logo.size.height * logo.scale) >= 48 else { return nil }
        let framed = frame(logo)
        cache.setObject(framed, forKey: url as NSURL)
        return framed
    }

    /// The logo centred on a white rounded tile, so dark and transparent logos stay visible.
    private static func frame(_ logo: UIImage) -> UIImage {
        UIGraphicsImageRenderer(size: size).image { _ in
            let rect = CGRect(origin: .zero, size: size)
            UIColor.white.setFill()
            UIBezierPath(roundedRect: rect, cornerRadius: 22).fill()
            let inset = rect.insetBy(dx: 10, dy: 10)
            let scale = min(inset.width / logo.size.width, inset.height / logo.size.height)
            let w = logo.size.width * scale, h = logo.size.height * scale
            logo.draw(in: CGRect(x: inset.midX - w / 2, y: inset.midY - h / 2, width: w, height: h))
        }
    }

    /// A rounded tile in a colour picked from the name, with its frequency ("91.5") or first letters.
    static func badge(for name: String) -> UIImage {
        if let hit = badges.object(forKey: name as NSString) { return hit }
        let palette: [UIColor] = [
            UIColor(red: 0.86, green: 0.22, blue: 0.27, alpha: 1), UIColor(red: 0.95, green: 0.50, blue: 0.13, alpha: 1),
            UIColor(red: 0.13, green: 0.59, blue: 0.40, alpha: 1), UIColor(red: 0.16, green: 0.45, blue: 0.86, alpha: 1),
            UIColor(red: 0.47, green: 0.30, blue: 0.84, alpha: 1), UIColor(red: 0.80, green: 0.25, blue: 0.60, alpha: 1),
            UIColor(red: 0.10, green: 0.60, blue: 0.70, alpha: 1), UIColor(red: 0.55, green: 0.40, blue: 0.25, alpha: 1),
        ]
        // Stable across launches (String.hashValue is not).
        let seed = name.unicodeScalars.reduce(0) { ($0 &* 31 &+ Int($1.value)) & 0xFFFF }
        let color = palette[seed % palette.count]
        let label = badgeLabel(name)
        let image = UIGraphicsImageRenderer(size: size).image { _ in
            let rect = CGRect(origin: .zero, size: size)
            color.setFill()
            UIBezierPath(roundedRect: rect, cornerRadius: 22).fill()
            let font = UIFont.systemFont(ofSize: label.count > 3 ? 34 : 46, weight: .bold)
            let attrs: [NSAttributedString.Key: Any] = [.font: font, .foregroundColor: UIColor.white]
            let text = label as NSString
            let t = text.size(withAttributes: attrs)
            text.draw(at: CGPoint(x: rect.midX - t.width / 2, y: rect.midY - t.height / 2), withAttributes: attrs)
        }
        badges.setObject(image, forKey: name as NSString)
        return image
    }

    /// "106 Family News Radio" → "106", "FM 93.50 MHz" → "93.5", "Cool fahrenheit" → "CO", "สวพ.91" → "สว".
    private static func badgeLabel(_ name: String) -> String {
        if let r = name.range(of: #"\d{2,3}(\.\d{1,2})?"#, options: .regularExpression),
           name.distance(from: name.startIndex, to: r.lowerBound) <= 4 {
            var number = String(name[r])
            if number.contains(".") { while number.hasSuffix("0") { number.removeLast() } }
            if number.hasSuffix(".") { number.removeLast() }
            return number
        }
        let letters = name.filter { $0.isLetter }
        return String(letters.prefix(2)).uppercased()
    }
}
