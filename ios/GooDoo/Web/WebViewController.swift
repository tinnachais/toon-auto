import UIKit
import WebKit

/// Hosts the GooDoo web app. Login (LINE + SMS OTP) happens inside the web app;
/// cookies persist in the default website data store.
final class WebViewController: UIViewController, WKUIDelegate, WKNavigationDelegate {

    private var webView: WKWebView!
    private var bridge: NativeBridge!
    private let background = UIColor(red: 0.03, green: 0.03, blue: 0.04, alpha: 1)

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        webView = WKWebView(frame: .zero, configuration: config)
        webView.uiDelegate = self
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = background
        webView.scrollView.backgroundColor = background
        // The page uses viewport-fit=cover + env(safe-area-inset-*) itself.
        webView.scrollView.contentInsetAdjustmentBehavior = .never

        let refresh = UIRefreshControl()
        refresh.tintColor = .systemRed
        refresh.addTarget(self, action: #selector(reload(_:)), for: .valueChanged)
        webView.scrollView.refreshControl = refresh

        // window.GooDooNative for the web app (version, หนังในรถ), as in the Android app.
        bridge = NativeBridge(webView: webView, host: self)
        config.userContentController.add(bridge, name: NativeBridge.handlerName)

        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        bridge.installScript()
        webView.load(URLRequest(url: Config.appURL))
        // Files may have been added to the media folder while the app was away.
        NotificationCenter.default.addObserver(self, selector: #selector(didBecomeActive),
                                               name: UIApplication.didBecomeActiveNotification, object: nil)
        #if DEBUG
        addCarPreviewButton()
        #endif
    }

    #if DEBUG
    /// Debug builds only: opens the car screen on the phone (CarPreviewController).
    private func addCarPreviewButton() {
        var c = UIButton.Configuration.filled()
        c.cornerStyle = .capsule
        c.baseBackgroundColor = UIColor(red: 1, green: 0.29, blue: 0.29, alpha: 0.9)
        c.baseForegroundColor = .white
        c.image = UIImage(systemName: "car.fill")
        c.title = "จอรถ"
        c.imagePadding = 4
        c.contentInsets = NSDirectionalEdgeInsets(top: 6, leading: 10, bottom: 6, trailing: 10)
        let b = UIButton(configuration: c, primaryAction: UIAction { [weak self] _ in
            let vc = CarPreviewController()
            vc.modalPresentationStyle = .fullScreen
            self?.present(vc, animated: true)
        })
        b.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(b)
        NSLayoutConstraint.activate([
            b.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -10),
            b.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -90),
        ])
    }
    #endif

    @objc private func didBecomeActive() {
        bridge.installScript()
        bridge.pushState()
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    @objc private func reload(_ sender: UIRefreshControl) {
        webView.reload()
        sender.endRefreshing()
    }

    // window.open / target=_blank (the streaming-service tiles) -> the in-app browser,
    // which keeps them out of the YouTube/Netflix apps and hides their "Open app" buttons.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { openExternally(url) }
        return nil
    }

    // Non-web schemes (line://, tel:, mailto:) go to the system.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url,
           let scheme = url.scheme?.lowercased(),
           !["http", "https", "about", "blob", "data"].contains(scheme) {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        // Fresh bridge state for the page about to load (it reads it once at start-up).
        if navigationAction.targetFrame?.isMainFrame == true { bridge.installScript() }
        decisionHandler(.allow)
    }

    // Allow the web app's alert()/confirm() dialogs.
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

    private func openExternally(_ url: URL) {
        guard let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else {
            UIApplication.shared.open(url)
            return
        }
        present(BrowserViewController(url: url), animated: true)
    }
}
