import UIKit
import WebKit

/// In-app full-screen browser for the streaming tiles and other outside links, as in the
/// Android app's BrowserActivity:
///  - web pages stay in here; links that would hand off to a native app (youtube://, app
///    universal links) are swallowed, so YouTube/Netflix apps are never opened
///  - sites' "Open app" / "เปิดแอป" buttons and app banners are hidden, since they can't work
///  - a mobile Safari user agent, so sites serve their normal mobile pages and Google sign-in works
///  - cookies persist (default data store), so logins are remembered
final class BrowserViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {

    private let startURL: URL
    private var webView: WKWebView!
    private let titleLabel = UILabel()
    private var urlObservation: NSKeyValueObservation?
    private static let barColor = UIColor(red: 0.07, green: 0.07, blue: 0.08, alpha: 1)

    init(url: URL) {
        startURL = url
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.isElementFullscreenEnabled = true
        config.userContentController.addUserScript(
            WKUserScript(source: Self.hideOpenAppJS, injectionTime: .atDocumentEnd, forMainFrameOnly: true))

        webView = WKWebView(frame: .zero, configuration: config)
        webView.customUserAgent = Self.safariUA   // desktop sites switch it in setDesktop(_:)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true

        // A thin bar above the page holds ✕ and the site name, so nothing covers the page
        // (a floating ✕ sat on top of sites' logos).
        let root = UIView()
        root.backgroundColor = Self.barColor
        let bar = UIView()
        bar.backgroundColor = Self.barColor

        var cfg = UIButton.Configuration.plain()
        cfg.image = UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .semibold))
        cfg.baseForegroundColor = .white
        cfg.contentInsets = NSDirectionalEdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14)
        let close = UIButton(configuration: cfg, primaryAction: UIAction { [weak self] _ in
            self?.dismiss(animated: true)
        })
        close.accessibilityLabel = "ปิด"

        titleLabel.font = .systemFont(ofSize: 15, weight: .medium)
        titleLabel.textColor = UIColor(white: 1, alpha: 0.7)
        titleLabel.textAlignment = .center
        titleLabel.lineBreakMode = .byTruncatingMiddle

        for v in [bar, webView!, close, titleLabel] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(bar)
        root.addSubview(webView)
        bar.addSubview(close)
        bar.addSubview(titleLabel)

        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: root.safeAreaLayoutGuide.topAnchor),
            bar.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            bar.heightAnchor.constraint(equalToConstant: 44),
            close.leadingAnchor.constraint(equalTo: bar.safeAreaLayoutGuide.leadingAnchor, constant: 2),
            close.centerYAnchor.constraint(equalTo: bar.centerYAnchor),
            titleLabel.centerXAnchor.constraint(equalTo: bar.centerXAnchor),
            titleLabel.centerYAnchor.constraint(equalTo: bar.centerYAnchor),
            titleLabel.leadingAnchor.constraint(greaterThanOrEqualTo: close.trailingAnchor, constant: 8),
            webView.topAnchor.constraint(equalTo: bar.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: root.bottomAnchor),
        ])
        // Site name in the bar, e.g. "youtube.com".
        urlObservation = webView.observe(\.url, options: [.initial, .new]) { [weak self] wv, _ in
            var host = wv.url?.host ?? ""
            if host.hasPrefix("www.") { host.removeFirst(4) } else if host.hasPrefix("m.") { host.removeFirst(2) }
            self?.titleLabel.text = host
        }
        view = root
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        setDesktop(Self.wantsDesktop(startURL))
        webView.load(URLRequest(url: startURL))
    }

    // MARK: - Desktop sites

    /// Sites that refuse to play in a phone browser ("get the app") get the desktop site instead,
    /// like Safari's "Request Desktop Website". Netflix only, for now.
    private static let desktopHosts = ["netflix.com"]
    private var isDesktop = false

    private static func wantsDesktop(_ url: URL?) -> Bool {
        guard let host = url?.host?.lowercased() else { return false }
        return desktopHosts.contains { host == $0 || host.hasSuffix("." + $0) }
    }

    private func setDesktop(_ on: Bool) {
        isDesktop = on
        webView.customUserAgent = on ? Self.macSafariUA : Self.safariUA
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    // MARK: - Navigation

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 preferences: WKWebpagePreferences,
                 decisionHandler: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
        let url = navigationAction.request.url
        let scheme = url?.scheme?.lowercased() ?? ""
        guard ["http", "https", "about", "blob", "data"].contains(scheme) else {
            decisionHandler(.cancel, preferences)   // youtube://, intent:// … would open another app
            return
        }
        // Moving between a desktop site and a mobile one: the user agent is fixed when a load
        // starts, so switch it and load the same request again.
        if navigationAction.targetFrame?.isMainFrame == true, ["http", "https"].contains(scheme),
           Self.wantsDesktop(url) != isDesktop {
            setDesktop(!isDesktop)
            decisionHandler(.cancel, preferences)
            webView.load(navigationAction.request)
            return
        }
        preferences.preferredContentMode = isDesktop ? .desktop : .mobile
        // allow + 2 is WebKit's "allow without trying app links": a tap on a link that a native
        // app claims as a universal link (youtube.com, netflix.com …) stays in this web view
        // instead of switching apps. Older WebKit treats an unknown value as plain allow.
        decisionHandler(WKNavigationActionPolicy(rawValue: WKNavigationActionPolicy.allow.rawValue + 2) ?? .allow,
                        preferences)
    }

    // target=_blank / window.open: open in this same view (no pop-up windows).
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "ตกลง", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "ยกเลิก", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "ตกลง", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    // MARK: - Scripts

    private static let macSafariUA =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"

    private static let safariUA =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"

    /// Same as HIDE_OPEN_APP_JS in the Android BrowserActivity: hides "Open app" style buttons and
    /// app-install banners now and whenever the page redraws (YouTube is a single-page site).
    /// Only short clickable labels are matched, so normal page content is left alone.
    private static let hideOpenAppJS = """
    (function () {
      if (window.__gdNoOpenApp) return; window.__gdNoOpenApp = true;
      var css = document.createElement('style');
      css.textContent = '[class*="open-app" i],[class*="openapp" i],[class*="open_app" i],[class*="app-banner" i],' +
        '[class*="smartbanner" i],[class*="smart-banner" i],[id*="smartbanner" i],[class*="app-promo" i],' +
        'ytm-open-app-button,ytm-open-app-banner-renderer,.mobile-topbar-header-open-app-button{display:none!important}';
      (document.head || document.documentElement).appendChild(css);
      var RE = /^(open( the)? app|open in( the)? app|use( the)? app|get( the)? app|continue in( the)? app|switch to( the)? app|เปิดแอ[ปพ].*|เปิดในแอ[ปพ].*|ใช้แอ[ปพ].*|ดาวน์โหลดแอ[ปพ].*|ดูในแอ[ปพ].*|打开\\s*app|在\\s*app\\s*中打开)$/i;
      function sweep() {
        var els = document.querySelectorAll('a,button,[role="button"],[role="link"]');
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (e.dataset.gdHidden) continue;
          var t = (e.innerText || e.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
          if (t && t.length <= 40 && RE.test(t)) { e.style.setProperty('display', 'none', 'important'); e.dataset.gdHidden = '1'; }
        }
      }
      sweep();
      var pending = false;
      new MutationObserver(function () {
        if (pending) return; pending = true;
        setTimeout(function () { pending = false; sweep(); }, 300);
      }).observe(document.documentElement, { childList: true, subtree: true });
    })();
    """
}
