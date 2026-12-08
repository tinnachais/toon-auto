import Foundation

struct Station: Hashable, Codable {
    let name: String
    let url: URL
    let subtitle: String?
}

/// Thai stations from radio-browser.info (public, no key).
enum RadioBrowser {
    private struct Raw: Decodable {
        let name: String
        let url_resolved: String?
        let url: String?
        let tags: String?
    }

    static func thaiStations(limit: Int = 60) async -> [Station] {
        guard var comps = URLComponents(string: Config.radioAPI) else { return [] }
        comps.queryItems = [
            .init(name: "countrycode", value: "TH"),
            .init(name: "hidebroken", value: "true"),
            .init(name: "order", value: "votes"),
            .init(name: "reverse", value: "true"),
            .init(name: "limit", value: String(limit)),
        ]
        guard let url = comps.url else { return [] }
        var req = URLRequest(url: url, timeoutInterval: 10)
        req.setValue("GooDoo/1.0", forHTTPHeaderField: "User-Agent")
        guard let (data, _) = try? await URLSession.shared.data(for: req),
              let raws = try? JSONDecoder().decode([Raw].self, from: data) else { return [] }

        var seen = Set<String>()
        return raws.compactMap { r in
            let name = r.name.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !name.isEmpty, seen.insert(name).inserted,
                  let s = [r.url_resolved, r.url].compactMap({ $0 }).first(where: { !$0.isEmpty }),
                  let u = URL(string: s) else { return nil }
            let tags = r.tags?.split(separator: ",").prefix(2).map { $0.trimmingCharacters(in: .whitespaces) }
            return Station(name: name, url: u, subtitle: tags?.isEmpty == false ? tags!.joined(separator: " · ") : nil)
        }
    }
}
