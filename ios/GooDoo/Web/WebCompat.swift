import Foundation

/// Sites that need special handling in the in-app browser.
///
/// Netflix, Disney+, Prime Video, Max and Apple TV+ refuse phone browsers ("get the app"), so they
/// load as their desktop site, like Safari's "Request Desktop Website", and stay in GooDoo.
/// (The Android app opens the first four in their own apps instead: in an Android WebView their
/// DRM player fails even as the desktop site, Netflix M7702-1003. Whether iOS plays them is
/// still to be seen on a real account.)
enum WebCompat {

    private static let desktopHosts = [
        "netflix.com", "disneyplus.com", "disney.com", "primevideo.com", "max.com", "hbomax.com", "tv.apple.com",
    ]

    /// Settings → เปิดเว็บแบบเดสก์ท็อป, sent by the web app (GooDooNative.setDesktopWeb).
    static var desktopWeb: Bool {
        get { UserDefaults.standard.bool(forKey: "desktopWeb") }
        set { UserDefaults.standard.set(newValue, forKey: "desktopWeb") }
    }

    /// True when [url] should load as the desktop site.
    static func wantsDesktop(_ url: URL?) -> Bool {
        if desktopWeb { return true }
        guard let host = url?.host?.lowercased() else { return false }
        return desktopHosts.contains { host == $0 || host.hasSuffix("." + $0) }
    }
}
