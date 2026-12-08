import UIKit
import UniformTypeIdentifiers
import WebKit

/// iOS version of the Android app's `GooDooNative` JavaScript interface, so the web app's
/// Settings (app version, media folder) and "หนังในรถ" work the same on both platforms.
///
/// Android's interface is synchronous (`listMovies()` returns a string). WKWebView messages are
/// one-way, so the state the web page reads is injected before the page's own scripts run
/// (js/app.js reads `window.GooDooNative` once at load) and pushed again whenever it changes.
final class NativeBridge: NSObject, WKScriptMessageHandler, UIDocumentPickerDelegate {

    static let handlerName = "goodoo"

    private weak var webView: WKWebView?
    private weak var host: UIViewController?

    init(webView: WKWebView, host: UIViewController) {
        self.webView = webView
        self.host = host
        super.init()
    }

    // MARK: - Script

    /// Re-installs the shim with fresh state. Call before each main-frame navigation.
    func installScript() {
        guard let ucc = webView?.configuration.userContentController else { return }
        ucc.removeAllUserScripts()
        ucc.addUserScript(WKUserScript(source: Self.shim(state: stateJSON()),
                                       injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    /// Sends the current folder/movie state to the loaded page and lets it re-render.
    func pushState() {
        let js = "window.__goodooSetMedia && window.__goodooSetMedia(\(stateJSON()));"
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    private func stateJSON() -> String {
        let movies = LocalMedia.movies().map { m -> [String: Any] in
            ["name": m.name, "title": m.title, "uri": m.url.absoluteString, "size": m.size]
        }
        let state: [String: Any] = [
            "version": Self.appVersion,
            "hasFolder": LocalMedia.hasFolder,
            "movies": movies,
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: state),
              let s = String(data: data, encoding: .utf8) else { return "{}" }
        return s
    }

    /// e.g. "1.0.0 (3)", shown at the bottom of the web Settings screen.
    static var appVersion: String {
        let info = Bundle.main.infoDictionary ?? [:]
        let v = info["CFBundleShortVersionString"] as? String ?? ""
        let b = info["CFBundleVersion"] as? String ?? ""
        return "\(v) (\(b))"
    }

    /// Only the GooDoo site gets the bridge, not pages it navigates to (LINE login etc.).
    private static func shim(state: String) -> String {
        let host = Config.appURL.host ?? "goodoo.tv"
        return """
        (function () {
          if (location.hostname !== "\(host)") return;
          var s = \(state);
          function post(m) { try { window.webkit.messageHandlers.\(handlerName).postMessage(m); } catch (_) {} }
          window.GooDooNative = {
            platform: function () { return "iOS"; },
            appVersion: function () { return s.version || ""; },
            hasMediaFolder: function () { return !!s.hasFolder; },
            listMovies: function () { return JSON.stringify(s.movies || []); },
            pickMediaFolder: function () { post({ cmd: "pickMediaFolder" }); },
            setDesktopWeb: function (on) { post({ cmd: "setDesktopWeb", on: !!on }); },
            signInWithApple: function (nonce) { post({ cmd: "signInWithApple", nonce: String(nonce || "") }); },
            openNavigation: function () { post({ cmd: "openNavigation" }); },
            playMovie: function (uri, title) { post({ cmd: "playMovie", uri: String(uri), title: String(title || "") }); }
          };
          window.__goodooSetMedia = function (n) {
            s.hasFolder = n.hasFolder; s.movies = n.movies;
            if (typeof window.goodooMediaChanged === "function") window.goodooMediaChanged();
          };
        })();
        """
    }

    // MARK: - Messages from the page

    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.request.url?.host == Config.appURL.host,
              let body = message.body as? [String: Any],
              let cmd = body["cmd"] as? String else { return }
        switch cmd {
        case "pickMediaFolder":
            pickFolder()
        case "setDesktopWeb":
            // Settings → เปิดเว็บแบบเดสก์ท็อป: used by the in-app browser (BrowserViewController).
            WebCompat.desktopWeb = body["on"] as? Bool ?? false
        case "signInWithApple":
            // Login screen: Apple's sign-in sheet; the result goes back to window.goodooAppleResult.
            let nonce = body["nonce"] as? String ?? ""
            AppleSignIn.start(nonce: nonce, from: host) { [weak self] result in
                guard let data = try? JSONSerialization.data(withJSONObject: result),
                      let json = String(data: data, encoding: .utf8) else { return }
                self?.webView?.evaluateJavaScript("window.goodooAppleResult && window.goodooAppleResult(\(json));")
            }
        case "openNavigation":
            // Tab bar → นำทาง: the native map screen (search, route, spoken guidance).
            host?.present(NavigationViewController(), animated: true)
        case "playMovie":
            guard let s = body["uri"] as? String, let url = URL(string: s), url.isFileURL,
                  LocalMedia.isInsideFolder(url) else { return }
            let title = body["title"] as? String ?? url.deletingPathExtension().lastPathComponent
            host?.present(MoviePlayerViewController(url: url, title: title), animated: true)
        default:
            break
        }
    }

    // MARK: - Folder picker

    private func pickFolder() {
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
        picker.delegate = self
        picker.allowsMultipleSelection = false
        host?.present(picker, animated: true)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        LocalMedia.setFolder(url)
        installScript()
        pushState()
    }
}
