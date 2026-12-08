import Foundation

/// Recently played and favourite stations, kept on the phone (UserDefaults) for the
/// CarPlay "ล่าสุด" and "โปรด" tabs. A station is identified by its stream URL.
enum StationLibrary {

    /// Posted on the main queue whenever recents or favourites change.
    static let didChange = Notification.Name("StationLibraryDidChange")

    private static let recentsKey = "carRecentStations"
    private static let favoritesKey = "carFavoriteStations"
    static let maxRecents = 20

    static var recents: [Station] { load(recentsKey) }
    static var favorites: [Station] { load(favoritesKey) }

    static func isFavorite(_ station: Station) -> Bool {
        favorites.contains { $0.url == station.url }
    }

    /// Moves [station] to the top of the recents list.
    static func addRecent(_ station: Station) {
        var list = recents.filter { $0.url != station.url }
        list.insert(station, at: 0)
        save(Array(list.prefix(maxRecents)), recentsKey)
    }

    /// Adds [station] to the top of the favourites, or removes it if it's already there.
    static func toggleFavorite(_ station: Station) {
        var list = favorites
        if list.contains(where: { $0.url == station.url }) {
            list.removeAll { $0.url == station.url }
        } else {
            list.insert(station, at: 0)
        }
        save(list, favoritesKey)
    }

    private static func load(_ key: String) -> [Station] {
        guard let data = UserDefaults.standard.data(forKey: key) else { return [] }
        return (try? JSONDecoder().decode([Station].self, from: data)) ?? []
    }

    private static func save(_ list: [Station], _ key: String) {
        UserDefaults.standard.set(try? JSONEncoder().encode(list), forKey: key)
        let post = { NotificationCenter.default.post(name: didChange, object: nil) }
        Thread.isMainThread ? post() : DispatchQueue.main.async(execute: post)
    }
}
