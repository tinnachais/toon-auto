import Foundation

struct Station: Hashable, Codable {
    let name: String
    let url: URL
    let subtitle: String?
    /// The station's logo, when its directory lists one (CarPlay lists and Now Playing).
    var favicon: URL? = nil
}

/// A titled group of stations, shown as one section of a CarPlay list.
struct StationSection {
    let title: String
    let stations: [Station]
}

/// Thai stations from radio-browser.info (public, no key).
enum RadioBrowser {
    private struct Raw: Decodable {
        let name: String
        let url_resolved: String?
        let url: String?
        let tags: String?
        let favicon: String?
        let bitrate: Int?
    }

    /// Thai stations grouped for the car: music, ลูกทุ่ง, news and religious stations, each sorted
    /// by listener votes. TV streams are left out, and so are duplicate names.
    static func thaiSections(limit: Int = 100) async -> [StationSection] {
        let stations = await thaiStations(limit: limit)
        var groups: [Genre: [Station]] = [:]
        for (station, genre) in stations { groups[genre, default: []].append(station) }
        return Genre.allCases.compactMap { g in
            guard let list = groups[g], !list.isEmpty else { return nil }
            return StationSection(title: g.title, stations: list)
        }
    }

    private enum Genre: CaseIterable {
        case music, looktung, news, religion

        var title: String {
            switch self {
            case .music: return "เพลง"
            case .looktung: return "ลูกทุ่ง · อีสาน"
            case .news: return "ข่าว · จราจร"
            case .religion: return "ธรรมะ · ศาสนา"
            }
        }

        /// From the station's name and tags; anything not matched is music.
        static func of(name: String, tags: String) -> Genre {
            let text = (name + " " + tags).lowercased()
            func has(_ words: [String]) -> Bool { words.contains { text.contains($0) } }
            if has(["วัด", "ธรรม", "ธัมมะ", "สังฆ", "อิสลาม", "buddh", "dhamma", "islam", "relig"]) { return .religion }
            if has(["ลูกทุ่ง", "looktung", "isan", "อีสาน", "หมอลำ", "molam", "country"]) { return .looktung }
            if has(["ข่าว", "news", "traffic", "จราจร", "สวพ", "js100", "js 100", "politic", "talk",
                    "mcot", "สถานีวิทยุกระจายเสียงแห่งประเทศไทย"]) { return .news }
            return .music
        }
    }

    private static func thaiStations(limit: Int) async -> [(Station, Genre)] {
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
            let tags = r.tags ?? ""
            guard !name.isEmpty, !isTV(name: name, tags: tags),
                  seen.insert(dedupeKey(name)).inserted,
                  let s = [r.url_resolved, r.url].compactMap({ $0 }).first(where: { !$0.isEmpty }),
                  let u = URL(string: s) else { return nil }
            let station = Station(name: name, url: u, subtitle: subtitle(tags: tags, bitrate: r.bitrate),
                                  favicon: r.favicon.flatMap { $0.isEmpty ? nil : URL(string: $0) })
            return (station, Genre.of(name: name, tags: tags))
        }
    }

    /// Video channels listed as radio (Thai PBS TV, Top News HLS): not for the car.
    private static func isTV(name: String, tags: String) -> Bool {
        let t = tags.lowercased().split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }
        if t.contains(where: { $0 == "tv" || $0.contains("video") }) { return true }
        let n = name.lowercased()
        return n.hasSuffix(" tv") || n.contains(" tv ") || n.contains("240p") || n.contains("720p")
    }

    /// "JS100" and "JS 100", "Cool fahrenheit" and "Cool Fahrenheit" are one station.
    private static func dedupeKey(_ name: String) -> String {
        String(name.lowercased().unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) })
    }

    /// Up to two short genre tags ("pop · dance"), else the bit rate.
    private static func subtitle(tags: String, bitrate: Int?) -> String? {
        let short = tags.split(separator: ",")
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty && $0.count <= 20 }
            .prefix(2)
        if !short.isEmpty { return short.joined(separator: " · ") }
        if let b = bitrate, b > 0 { return "\(b) kbps" }
        return nil
    }
}

/// International music from SomaFM (listener-supported, no ads), grouped by style.
/// Falls back to Config.intlStations when the channel list can't be loaded.
enum SomaFM {
    private static let channelsURL = URL(string: "https://somafm.com/channels.json")!

    static func sections() async -> [StationSection] {
        var req = URLRequest(url: channelsURL, timeoutInterval: 10)
        req.setValue("GooDoo/1.0", forHTTPHeaderField: "User-Agent")
        guard let (data, _) = try? await URLSession.shared.data(for: req),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let channels = json["channels"] as? [[String: Any]], !channels.isEmpty else {
            return [StationSection(title: "แนะนำ", stations: Config.intlStations)]
        }

        let holidaySeason = [11, 12].contains(Calendar.current.component(.month, from: Date()))
        var groups: [Style: [(Station, Int)]] = [:]
        for c in channels {
            guard let id = c["id"] as? String, let title = c["title"] as? String,
                  let stream = URL(string: "https://ice1.somafm.com/\(id)-128-mp3") else { continue }
            let genre = (c["genre"] as? String ?? "").lowercased()
            let style = Style.of(genre)
            if style == .holiday && !holidaySeason { continue }
            let listeners = Int(c["listeners"] as? String ?? "") ?? 0
            let logo = (c["largeimage"] as? String ?? c["image"] as? String).flatMap(URL.init(string:))
            let station = Station(name: title, url: stream, subtitle: c["description"] as? String, favicon: logo)
            groups[style, default: []].append((station, listeners))
        }
        let sections = Style.allCases.compactMap { s -> StationSection? in
            guard let list = groups[s], !list.isEmpty else { return nil }
            return StationSection(title: s.title, stations: list.sorted { $0.1 > $1.1 }.map(\.0))
        }
        return sections.isEmpty ? [StationSection(title: "แนะนำ", stations: Config.intlStations)] : sections
    }

    private enum Style: CaseIterable {
        case chill, lounge, pop, electronic, holiday

        var title: String {
            switch self {
            case .chill: return "ชิล · แอมเบียนต์"
            case .lounge: return "เลานจ์ · แจ๊ส"
            case .pop: return "ป๊อป · ร็อก · อื่น ๆ"
            case .electronic: return "อิเล็กทรอนิกส์"
            case .holiday: return "เพลงคริสต์มาส"
            }
        }

        static func of(_ genre: String) -> Style {
            if genre.contains("holiday") { return .holiday }
            if genre.contains("ambient") { return .chill }
            if genre.contains("lounge") || genre.contains("jazz") { return .lounge }
            if genre.contains("electronic") || genre.contains("dubstep") || genre.contains("idm") { return .electronic }
            return .pop
        }
    }
}
