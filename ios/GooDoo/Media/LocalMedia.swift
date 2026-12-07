import Foundation

/// Movie files in the folder picked in the web Settings → โหมดในรถ ("หนังในรถ"),
/// the iOS counterpart of the Android app's LocalMedia (a persisted SAF tree there,
/// a security-scoped bookmark here).
enum LocalMedia {

    struct Movie {
        let name: String
        let url: URL
        let size: Int64

        /// File name without its extension, for titles.
        var title: String { (name as NSString).deletingPathExtension }
    }

    private static let bookmarkKey = "mediaFolderBookmark"
    private static let videoExt: Set<String> = ["mp4", "mkv", "webm", "mov", "m4v", "3gp", "avi", "ts"]

    static var hasFolder: Bool { UserDefaults.standard.data(forKey: bookmarkKey) != nil }

    /// Remembers [url] (from the folder picker) across launches.
    static func setFolder(_ url: URL) {
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        if let data = try? url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil) {
            UserDefaults.standard.set(data, forKey: bookmarkKey)
        }
    }

    /// The picked folder, re-saving the bookmark if iOS reports it stale.
    static func folder() -> URL? {
        guard let data = UserDefaults.standard.data(forKey: bookmarkKey) else { return nil }
        var stale = false
        guard let url = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil,
                                 bookmarkDataIsStale: &stale) else { return nil }
        if stale { setFolder(url) }
        return url
    }

    /// Runs [body] with read access to the picked folder (and everything inside it).
    static func withFolderAccess<T>(_ body: (URL) -> T) -> T? {
        guard let dir = folder() else { return nil }
        let scoped = dir.startAccessingSecurityScopedResource()
        defer { if scoped { dir.stopAccessingSecurityScopedResource() } }
        return body(dir)
    }

    /// Movies in the folder and one level of sub-folders, sorted by name. Empty if none picked.
    static func movies(limit: Int = 500) -> [Movie] {
        withFolderAccess { dir in
            var out: [Movie] = []
            func scan(_ d: URL, depth: Int) {
                let keys: [URLResourceKey] = [.isDirectoryKey, .fileSizeKey]
                guard let kids = try? FileManager.default.contentsOfDirectory(
                    at: d, includingPropertiesForKeys: keys, options: [.skipsHiddenFiles]) else { return }
                for f in kids {
                    if out.count >= limit { return }
                    let v = try? f.resourceValues(forKeys: Set(keys))
                    if v?.isDirectory == true { if depth < 1 { scan(f, depth: depth + 1) }; continue }
                    if videoExt.contains(f.pathExtension.lowercased()) {
                        out.append(Movie(name: f.lastPathComponent, url: f, size: Int64(v?.fileSize ?? 0)))
                    }
                }
            }
            scan(dir, depth: 0)
            return out.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
        } ?? []
    }

    /// True if [url] is inside the picked folder: the web page may only ask to play those.
    static func isInsideFolder(_ url: URL) -> Bool {
        guard let dir = folder() else { return false }
        let base = dir.standardizedFileURL.path.hasSuffix("/") ? dir.standardizedFileURL.path
                                                               : dir.standardizedFileURL.path + "/"
        return url.standardizedFileURL.path.hasPrefix(base)
    }
}
