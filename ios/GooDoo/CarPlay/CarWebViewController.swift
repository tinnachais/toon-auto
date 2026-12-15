import UIKit
import WebKit

/// The GooDoo web app full screen on the CarPlay display, like the Android Auto car screen
/// (CarPresentation.kt): แอพในรถ / ดูในรถ / ฟังในรถ in the compact car layout (`/app?car=1`),
/// with the same main menu down the left: ย้อนกลับ, the web app's tabs, นำทาง (the map), ตั้งค่า.
///
/// Shown inside CarScreenController, which CarPlay hosts in a navigation app's window
/// (CPWindow, com.apple.developer.carplay-maps). See ios/README.md.
///
/// Video only while parked (CarDriving): while the car moves, every <video> on the page and in
/// its frames is made invisible and taken out of full screen, but keeps playing, so music,
/// radio and YouTube go on as sound. The rest of the page stays usable.
final class CarWebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {

    private var webView: WKWebView!
    private let backButton = UIButton(type: .custom)
    private var railButtons: [String: UIButton] = [:]
    private var activeKey = "browser"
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
        webView.configuration.userContentController.add(MessageProxy(self), name: "goodooCar")

        let root = UIView()
        root.backgroundColor = UIColor(red: 0.027, green: 0.039, blue: 0.063, alpha: 1)

        // Main menu down the left, as on Android Auto (CarPresentation.kt): it stays on every page.
        let rail = UIStackView()
        rail.axis = .vertical
        rail.distribution = .fill
        rail.spacing = 4
        rail.backgroundColor = Self.railBG
        rail.isLayoutMarginsRelativeArrangement = true
        rail.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 6, leading: 8, bottom: 6, trailing: 8)

        configureRailButton(backButton, symbol: "chevron.left", label: "ย้อนกลับ", small: true) { [weak self] in
            self?.goBack()
        }
        rail.addArrangedSubview(backButton)
        var first: UIButton?
        for item in Self.railItems {
            let b = UIButton(type: .custom)
            configureRailButton(b, symbol: item.symbol, label: item.label, small: false) { [weak self] in
                self?.open(item.key)
            }
            railButtons[item.key] = b
            rail.addArrangedSubview(b)
            if let f = first { b.heightAnchor.constraint(equalTo: f.heightAnchor).isActive = true } else { first = b }
        }
        if let f = first { backButton.heightAnchor.constraint(equalTo: f.heightAnchor, multiplier: 0.8).isActive = true }

        // A small strip over the page while video is hidden (see setDriving).
        drivingNote.backgroundColor = UIColor(red: 0.16, green: 0.12, blue: 0.02, alpha: 1)
        drivingNote.textColor = UIColor(red: 1, green: 0.85, blue: 0.45, alpha: 1)
        drivingNote.font = .systemFont(ofSize: 14, weight: .semibold)
        drivingNote.textAlignment = .center
        drivingNote.adjustsFontSizeToFitWidth = true
        drivingNote.minimumScaleFactor = 0.7
        drivingNote.isHidden = true

        for v in [rail, webView!, drivingNote] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(webView)
        root.addSubview(rail)
        root.addSubview(drivingNote)

        // CarPlay's own controls sit along one edge of the car screen; the safe area keeps the
        // menu and the page clear of them.
        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            rail.topAnchor.constraint(equalTo: safe.topAnchor),
            rail.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            rail.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            rail.widthAnchor.constraint(equalToConstant: 108),
            webView.topAnchor.constraint(equalTo: safe.topAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: rail.trailingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            drivingNote.topAnchor.constraint(equalTo: webView.topAnchor),
            drivingNote.leadingAnchor.constraint(equalTo: webView.leadingAnchor),
            drivingNote.trailingAnchor.constraint(equalTo: webView.trailingAnchor),
            drivingNote.heightAnchor.constraint(equalToConstant: 26),
        ])

        observations = [
            webView.observe(\.canGoBack, options: [.initial, .new]) { [weak self] _, _ in self?.updateBack() },
        ]
        view = root
        installScripts()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        setActive("browser")
        goHome()
    }

    func goHome() {
        setDesktop(false)
        webView.load(URLRequest(url: Self.carURL))
    }

    // MARK: - Main menu (left rail)

    private struct RailItem { let key, label, symbol: String }
    /// GooDoo's own pages (the web app's tabs) and the map. Same order and names as Android Auto.
    private static let railItems = [
        RailItem(key: "browser", label: "แอพในรถ", symbol: "globe"),
        RailItem(key: "watch", label: "ดูในรถ", symbol: "car.fill"),
        RailItem(key: "listen", label: "ฟังในรถ", symbol: "music.note"),
        RailItem(key: "map", label: "นำทาง", symbol: "location.north.line.fill"),
        RailItem(key: "settings", label: "ตั้งค่า", symbol: "gearshape.fill"),
    ]
    private static let railBG = UIColor(red: 0.043, green: 0.055, blue: 0.078, alpha: 1)      // #0B0E14
    private static let railActiveBG = UIColor(red: 0.153, green: 0.153, blue: 0.188, alpha: 1) // #272730
    private static let railIdle = UIColor(red: 0.557, green: 0.596, blue: 0.659, alpha: 1)     // #8E98A8
    private static let brandRed = UIColor(red: 1, green: 0.29, blue: 0.29, alpha: 1)           // #FF4A4A

    private func configureRailButton(_ b: UIButton, symbol: String, label: String, small: Bool,
                                     action: @escaping () -> Void) {
        var c = UIButton.Configuration.plain()
        c.image = UIImage(systemName: symbol,
                          withConfiguration: UIImage.SymbolConfiguration(pointSize: small ? 20 : 26, weight: .semibold))
        c.imagePlacement = .top
        c.imagePadding = 4
        var title = AttributedString(label)
        title.font = .systemFont(ofSize: small ? 13 : 16, weight: .bold)
        c.attributedTitle = title
        c.titleLineBreakMode = .byClipping
        c.baseForegroundColor = Self.railIdle
        c.background.cornerRadius = 14
        c.background.backgroundColor = .clear
        c.contentInsets = NSDirectionalEdgeInsets(top: 2, leading: 0, bottom: 2, trailing: 0)
        b.configuration = c
        b.accessibilityLabel = label
        b.addAction(UIAction { _ in action() }, for: .touchUpInside)
        // CarPlay touch screens send press and release together: flash what was hit.
        b.configurationUpdateHandler = { btn in
            btn.alpha = btn.isHighlighted ? 0.6 : (btn.isEnabled ? 1 : 0.35)
        }
    }

    /// Highlights the open page: red icon, white label, lighter tile.
    private func setActive(_ key: String) {
        activeKey = key
        for (k, b) in railButtons {
            let on = k == key
            b.configuration?.background.backgroundColor = on ? Self.railActiveBG : .clear
            b.configuration?.imageColorTransformer = UIConfigurationColorTransformer { _ in on ? Self.brandRed : Self.railIdle }
            var title = b.configuration?.attributedTitle
            title?.foregroundColor = on ? .white : Self.railIdle
            b.configuration?.attributedTitle = title
        }
        updateBack()
    }

    private func onGooDoo() -> Bool {
        guard let u = webView.url, let host = Config.appURL.host else { return false }
        return u.host == host && u.path.hasPrefix(Config.appURL.path)
    }

    /// A menu button: GooDoo's tabs go through the web app (instant when it's already open),
    /// นำทาง opens the map.
    private func open(_ key: String) {
        if key == "map" { onShowMap?(); return }
        if onGooDoo() {
            webView.evaluateJavaScript("window.goodooView&&goodooView('\(key)')", completionHandler: nil)
        } else {
            setDesktop(false)
            var c = URLComponents(url: Self.carURL, resolvingAgainstBaseURL: false)!
            if key != "browser" { c.queryItems = (c.queryItems ?? []) + [URLQueryItem(name: "view", value: key)] }
            webView.load(URLRequest(url: c.url!))
        }
        setActive(key)
    }

    /// Back inside the open site.
    private func goBack() {
        if webView.canGoBack { webView.goBack() }
    }

    private func updateBack() { backButton.isEnabled = webView.canGoBack }

    /// The web app tells us which tab it switched to (GooDooCar.viewChanged), e.g. from a link.
    fileprivate func webViewChanged(to name: String) {
        if railButtons[name] != nil { setActive(name) }
    }

    /// GooDooCar for the web app's car layout: hasRail() hides its own tab rail (html.nrail),
    /// viewChanged(name) keeps ours in step. Same names as the Android app's bridge.
    /// `GooDooNative` is left empty: the car screen has no phone bridge, but the page's gate
    /// (index.html) sends any browser without one, or without a WebView user agent, to the
    /// landing page, and this WebView sends Safari's user agent. The web app checks each
    /// GooDooNative function before using it, so an empty object turns nothing else on.
    private static let bridgeJS = """
    window.GooDooNative = window.GooDooNative || {};
    window.GooDooCar = window.GooDooCar || {
      hasRail: function () { return true; },
      viewChanged: function (name) {
        try { window.webkit.messageHandlers.goodooCar.postMessage(String(name)); } catch (_) {}
      }
    };
    """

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
        ucc.addUserScript(WKUserScript(source: Self.bridgeJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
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

/// Forwards GooDooCar.viewChanged from the page without the content controller keeping the
/// car screen alive.
private final class MessageProxy: NSObject, WKScriptMessageHandler {
    private weak var target: CarWebViewController?
    init(_ target: CarWebViewController) { self.target = target }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let name = message.body as? String else { return }
        target?.webViewChanged(to: name)
    }
}
