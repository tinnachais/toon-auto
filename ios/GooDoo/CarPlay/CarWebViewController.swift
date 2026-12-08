import UIKit
import WebKit

/// The GooDoo web app full screen on the CarPlay display, like the Android Auto car screen
/// (CarPresentation.kt): ดูในแอพ / ดูในรถ / ฟังในรถ in the compact car layout (`/app?car=1`),
/// with a slim bar for back, forward, home, reload and the map (นำทาง).
///
/// Shown inside CarScreenController, which CarPlay hosts either in a navigation app's window
/// (CPWindow, com.apple.developer.carplay-maps) or in a CarPlay window scene
/// (CarWindowSceneDelegate). See ios/README.md.
///
/// Video only while parked (CarDriving): while the car moves, every <video> on the page and in
/// its frames is made invisible and taken out of full screen, but keeps playing, so music,
/// radio and YouTube go on as sound. The rest of the page stays usable.
final class CarWebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {

    private var webView: WKWebView!
    private let titleLabel = UILabel()
    private let backButton = UIButton(type: .system)
    private let forwardButton = UIButton(type: .system)
    private let drivingNote = UILabel()
    private var observations: [NSKeyValueObservation] = []
    private var isDesktop = false
    private var driving = true
    /// Car screen → map (CarScreenController).
    var onShowMap: (() -> Void)?

    static var carURL: URL {
        var c = URLComponents(url: Config.appURL, resolvingAgainstBaseURL: false)!
        c.queryItems = (c.queryItems ?? []) + [URLQueryItem(name: "car", value: "1")]
        return c.url!
    }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()          // same login as the phone app
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.isElementFullscreenEnabled = true

        webView = WKWebView(frame: .zero, configuration: config)
        webView.customUserAgent = BrowserViewController.safariUA
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.contentInsetAdjustmentBehavior = .never

        let root = UIView()
        root.backgroundColor = .black
        let bar = UIView()
        bar.backgroundColor = UIColor(red: 0.07, green: 0.07, blue: 0.08, alpha: 1)

        func barButton(_ b: UIButton, _ symbol: String, _ label: String, _ action: @escaping () -> Void) {
            b.setImage(UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 20, weight: .semibold)), for: .normal)
            b.tintColor = .white
            b.accessibilityLabel = label
            b.addAction(UIAction { _ in action() }, for: .touchUpInside)
        }
        let home = UIButton(type: .system)
        let reload = UIButton(type: .system)
        let map = UIButton(type: .system)
        barButton(backButton, "chevron.left", "ย้อนกลับ") { [weak self] in self?.webView.goBack() }
        barButton(forwardButton, "chevron.right", "ไปข้างหน้า") { [weak self] in self?.webView.goForward() }
        barButton(home, "house.fill", "GooDoo") { [weak self] in self?.goHome() }
        barButton(reload, "arrow.clockwise", "โหลดใหม่") { [weak self] in self?.webView.reload() }
        barButton(map, "location.north.line.fill", "นำทาง") { [weak self] in self?.onShowMap?() }

        titleLabel.font = .systemFont(ofSize: 15, weight: .medium)
        titleLabel.textColor = UIColor(white: 1, alpha: 0.75)
        titleLabel.textAlignment = .center
        titleLabel.lineBreakMode = .byTruncatingMiddle

        let stack = UIStackView(arrangedSubviews: [backButton, forwardButton, home, titleLabel, reload, map])
        stack.axis = .horizontal
        stack.alignment = .center
        stack.spacing = 6
        for b in [backButton, forwardButton, home, reload, map] {
            b.widthAnchor.constraint(equalToConstant: 48).isActive = true
        }

        // A small strip under the bar while video is hidden (see setDriving).
        drivingNote.backgroundColor = UIColor(red: 0.16, green: 0.12, blue: 0.02, alpha: 1)
        drivingNote.textColor = UIColor(red: 1, green: 0.85, blue: 0.45, alpha: 1)
        drivingNote.font = .systemFont(ofSize: 14, weight: .semibold)
        drivingNote.textAlignment = .center
        drivingNote.adjustsFontSizeToFitWidth = true
        drivingNote.minimumScaleFactor = 0.7
        drivingNote.isHidden = true

        for v in [bar, stack, webView!, drivingNote] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(webView)
        root.addSubview(bar)
        bar.addSubview(stack)
        root.addSubview(drivingNote)

        // CarPlay's own controls sit along one edge of the car screen; the safe area keeps the
        // page clear of them.
        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: safe.topAnchor),
            bar.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            bar.heightAnchor.constraint(equalToConstant: 44),
            stack.leadingAnchor.constraint(equalTo: bar.leadingAnchor, constant: 6),
            stack.trailingAnchor.constraint(equalTo: bar.trailingAnchor, constant: -6),
            stack.topAnchor.constraint(equalTo: bar.topAnchor),
            stack.bottomAnchor.constraint(equalTo: bar.bottomAnchor),
            drivingNote.topAnchor.constraint(equalTo: bar.bottomAnchor),
            drivingNote.leadingAnchor.constraint(equalTo: bar.leadingAnchor),
            drivingNote.trailingAnchor.constraint(equalTo: bar.trailingAnchor),
            drivingNote.heightAnchor.constraint(equalToConstant: 26),
            webView.topAnchor.constraint(equalTo: bar.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
        ])

        observations = [
            webView.observe(\.url, options: [.initial, .new]) { [weak self] wv, _ in
                var host = wv.url?.host ?? ""
                if host.hasPrefix("www.") { host.removeFirst(4) } else if host.hasPrefix("m.") { host.removeFirst(2) }
                self?.titleLabel.text = host
            },
            webView.observe(\.canGoBack, options: [.initial, .new]) { [weak self] wv, _ in self?.backButton.isEnabled = wv.canGoBack },
            webView.observe(\.canGoForward, options: [.initial, .new]) { [weak self] wv, _ in self?.forwardButton.isEnabled = wv.canGoForward },
        ]
        view = root
        installScripts()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        goHome()
    }

    func goHome() {
        setDesktop(false)
        webView.load(URLRequest(url: Self.carURL))
    }

    // MARK: - Video only while parked

    /// The car is moving: hide video (sound keeps playing). [reason] picks the note shown.
    func setDriving(_ on: Bool, reason: CarDriving.Reason) {
        drivingNote.text = reason == .noLocation
            ? "เปิดสิทธิ์ตำแหน่งในไอโฟน เพื่อดูวิดีโอตอนจอดรถ · เสียงเล่นได้ตามปกติ"
            : "รถกำลังวิ่ง ซ่อนภาพวิดีโอไว้ · เสียงยังเล่นต่อ"
        drivingNote.isHidden = !on
        guard on != driving else { return }
        driving = on
        installScripts()
        webView.evaluateJavaScript("window.__gdOn = \(on); window.__gdVideo && window.__gdVideo(\(on));",
                                   in: nil, in: .defaultClient, completionHandler: nil)
    }

    /// Page scripts: hide sites' "open app" buttons, and the video switch for every frame.
    /// The video switch runs in its own script world, so pages can't call or undo it; it starts
    /// in the current state, so frames that load later are already right.
    private func installScripts() {
        let ucc = webView.configuration.userContentController
        ucc.removeAllUserScripts()
        ucc.addUserScript(WKUserScript(source: BrowserViewController.hideOpenAppJS,
                                       injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        ucc.addUserScript(WKUserScript(source: Self.videoSwitchJS(driving: driving), injectionTime: .atDocumentStart,
                                       forMainFrameOnly: false, in: .defaultClient))
    }

    private static func videoSwitchJS(driving: Bool) -> String {
        """
        (function () {
          if (window.__gdVideo) return;
          var style = null;
          function apply(on) {
            window.__gdOn = on;
            var root = document.documentElement;
            if (!root) return;
            if (!style) {
              style = document.createElement("style");
              style.textContent = "html.gd-driving video { opacity: 0 !important; }";
              root.appendChild(style);
            }
            root.classList.toggle("gd-driving", on);
            if (on) {
              try { if (document.fullscreenElement) document.exitFullscreen(); } catch (_) {}
              try { if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch (_) {}
              document.querySelectorAll("video").forEach(function (v) {
                try { if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); } catch (_) {}
              });
            }
            for (var i = 0; i < window.frames.length; i++) {
              try { window.frames[i].postMessage({ __gdDriving: on }, "*"); } catch (_) {}
            }
          }
          window.__gdVideo = apply;
          window.addEventListener("message", function (e) {
            if (e.source === window.parent && e.source !== window && e.data && typeof e.data.__gdDriving === "boolean") apply(e.data.__gdDriving);
          });
          // A site going full screen while driving is sent straight back.
          document.addEventListener("fullscreenchange", function () { if (window.__gdOn) apply(true); });
          document.addEventListener("webkitfullscreenchange", function () { if (window.__gdOn) apply(true); });
          window.__gdOn = \(driving);
          if (document.documentElement) apply(\(driving));
          document.addEventListener("DOMContentLoaded", function () { apply(window.__gdOn); });
        })();
        """
    }

    private func setDesktop(_ on: Bool) {
        isDesktop = on
        webView.customUserAgent = on ? BrowserViewController.macSafariUA : BrowserViewController.safariUA
    }

    // MARK: - Navigation (same rules as the phone's in-app browser)

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 preferences: WKWebpagePreferences,
                 decisionHandler: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
        let url = navigationAction.request.url
        let scheme = url?.scheme?.lowercased() ?? ""
        guard ["http", "https", "about", "blob", "data"].contains(scheme) else {
            decisionHandler(.cancel, preferences)   // app links (youtube://, line://) can't open on the car
            return
        }
        if navigationAction.targetFrame?.isMainFrame == true, ["http", "https"].contains(scheme),
           WebCompat.wantsDesktop(url) != isDesktop {
            setDesktop(!isDesktop)
            decisionHandler(.cancel, preferences)
            webView.load(navigationAction.request)
            return
        }
        preferences.preferredContentMode = isDesktop ? .desktop : .mobile
        decisionHandler(WKNavigationActionPolicy(rawValue: WKNavigationActionPolicy.allow.rawValue + 2) ?? .allow,
                        preferences)
    }

    // The streaming tiles use window.open: open them here, Back returns to GooDoo.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
        return nil
    }
}
