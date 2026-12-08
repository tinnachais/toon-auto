import UIKit
import WebKit

/// The GooDoo web app full screen on the CarPlay display, like the Android Auto car screen
/// (CarPresentation.kt): ดูในแอพ / ดูในรถ / ฟังในรถ in the compact car layout (`/app?car=1`),
/// with a slim bar for back, forward, home and reload.
///
/// Only a CarPlay *navigation* app gets a window it can draw in (CPWindow), so this needs the
/// com.apple.developer.carplay-maps entitlement. Without it CarPlay shows the audio templates
/// (CarPlaySceneDelegate). See ios/README.md.
///
/// Video only while parked: when CarPlay limits the UI (the car is moving), the page is covered
/// and paused; audio-only pages (radio) keep playing.
final class CarWebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {

    private var webView: WKWebView!
    private let titleLabel = UILabel()
    private let backButton = UIButton(type: .system)
    private let forwardButton = UIButton(type: .system)
    private let drivingCover = UIView()
    private var observations: [NSKeyValueObservation] = []
    private var isDesktop = false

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
        config.userContentController.addUserScript(
            WKUserScript(source: BrowserViewController.hideOpenAppJS, injectionTime: .atDocumentEnd, forMainFrameOnly: true))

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
        barButton(backButton, "chevron.left", "ย้อนกลับ") { [weak self] in self?.webView.goBack() }
        barButton(forwardButton, "chevron.right", "ไปข้างหน้า") { [weak self] in self?.webView.goForward() }
        barButton(home, "house.fill", "GooDoo") { [weak self] in self?.goHome() }
        barButton(reload, "arrow.clockwise", "โหลดใหม่") { [weak self] in self?.webView.reload() }

        titleLabel.font = .systemFont(ofSize: 15, weight: .medium)
        titleLabel.textColor = UIColor(white: 1, alpha: 0.75)
        titleLabel.textAlignment = .center
        titleLabel.lineBreakMode = .byTruncatingMiddle

        let stack = UIStackView(arrangedSubviews: [backButton, forwardButton, home, titleLabel, reload])
        stack.axis = .horizontal
        stack.alignment = .center
        stack.spacing = 6
        for b in [backButton, forwardButton, home, reload] {
            b.widthAnchor.constraint(equalToConstant: 48).isActive = true
        }

        // Covers the page while the car moves (see setDriving).
        drivingCover.backgroundColor = UIColor(white: 0, alpha: 0.92)
        drivingCover.isHidden = true
        let msg = UILabel()
        msg.text = "เพื่อความปลอดภัย วิดีโอแสดงเฉพาะตอนจอดรถ\nเสียงยังเล่นต่อได้"
        msg.numberOfLines = 0
        msg.textAlignment = .center
        msg.textColor = .white
        msg.font = .systemFont(ofSize: 20, weight: .semibold)

        for v in [bar, stack, webView!, drivingCover, msg] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(webView)
        root.addSubview(bar)
        bar.addSubview(stack)
        root.addSubview(drivingCover)
        drivingCover.addSubview(msg)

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
            webView.topAnchor.constraint(equalTo: bar.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            drivingCover.topAnchor.constraint(equalTo: webView.topAnchor),
            drivingCover.leadingAnchor.constraint(equalTo: webView.leadingAnchor),
            drivingCover.trailingAnchor.constraint(equalTo: webView.trailingAnchor),
            drivingCover.bottomAnchor.constraint(equalTo: webView.bottomAnchor),
            msg.centerXAnchor.constraint(equalTo: drivingCover.centerXAnchor),
            msg.centerYAnchor.constraint(equalTo: drivingCover.centerYAnchor),
            msg.widthAnchor.constraint(lessThanOrEqualTo: drivingCover.widthAnchor, constant: -40),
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
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        goHome()
    }

    func goHome() {
        setDesktop(false)
        webView.load(URLRequest(url: Self.carURL))
    }

    /// The car is moving (CarPlay limits the UI): hide the page and pause video, keep audio.
    func setDriving(_ driving: Bool) {
        drivingCover.isHidden = !driving
        guard driving else { return }
        webView.evaluateJavaScript("document.querySelectorAll('video').forEach(function (v) { v.pause(); });")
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
