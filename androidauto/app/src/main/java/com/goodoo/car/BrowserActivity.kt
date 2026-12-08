package com.goodoo.car

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.text.TextUtils
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * In-app fullscreen web browser. Streaming tiles open here instead of bouncing to the
 * native YouTube/Netflix app or an external browser:
 *  - a standard Chrome user-agent (no "wv" marker) so sites serve the full web experience
 *    and Google/YouTube sign-in is allowed. Netflix/Disney+/Prime/Max open in their own
 *    apps instead (they don't play in a WebView), see WebCompat
 *  - http/https stays inside this WebView; app-deep-link schemes (intent://, youtube://, …)
 *    are swallowed, so no native app is ever launched
 *  - cookies + storage persist, so logins are remembered
 */
class BrowserActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var hostLabel: TextView

    private fun hostOf(url: String?) = url?.let { android.net.Uri.parse(it).host?.removePrefix("www.") } ?: ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val url = intent.getStringExtra(EXTRA_URL) ?: "https://www.google.com"
        WebCompat.appFor(this, url)?.let { WebCompat.openInApp(this, url, it); finish(); return }
        // ตั้งค่า → เปิดเว็บแบบเดสก์ท็อป
        val baseUa = if (Config.desktopWeb(this)) WebCompat.DESKTOP_UA else WebCompat.MOBILE_UA

        CookieManager.getInstance().setAcceptCookie(true)

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }

        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.setSupportMultipleWindows(false)
            settings.userAgentString = if (WebCompat.needsDesktop(url)) WebCompat.DESKTOP_UA else baseUa
            // Pinch-zoom for computer-version pages (no on-screen +/- buttons).
            settings.setSupportZoom(true)
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            webChromeClient = FsChromeClient(root)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                    val scheme = req.url.scheme?.lowercase() ?: ""
                    // Keep web navigation inside the WebView; swallow everything that would
                    // hand off to a native app.
                    if (!(scheme == "http" || scheme == "https")) return true
                    if (req.isForMainFrame) WebCompat.appFor(this@BrowserActivity, req.url.toString())?.let {
                        WebCompat.openInApp(this@BrowserActivity, req.url.toString(), it); return true
                    }
                    return req.isForMainFrame && WebCompat.switchUaFor(v, req.url.toString(), baseUa)
                }
                // Sites show "Open app" buttons/banners; app hand-offs are blocked here, so hide them.
                override fun onPageCommitVisible(v: WebView, url: String?) { v.evaluateJavascript(HIDE_OPEN_APP_JS, null) }
                override fun onPageFinished(v: WebView, url: String?) {
                    v.evaluateJavascript(HIDE_OPEN_APP_JS, null)
                    hostLabel.text = hostOf(url)
                }
            }
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        web.loadUrl(url)

        // A slim bar above the page (not floating over it), so the close button never covers
        // the site's own logo or menu. Fullscreen video still overlays everything via root.
        val dp = resources.displayMetrics.density
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#070A10"))
        }
        val close = TextView(this).apply {
            text = "✕"
            textSize = 18f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            contentDescription = "ปิด"
            setOnClickListener { finish() }
        }
        hostLabel = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.parseColor("#9AA6B5"))
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            text = hostOf(url)
        }
        bar.addView(close, LinearLayout.LayoutParams((48 * dp).toInt(), MATCH))
        bar.addView(hostLabel,LinearLayout.LayoutParams(0, WRAP, 1f).apply { rightMargin = (16 * dp).toInt() })

        val column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        column.addView(bar, LinearLayout.LayoutParams(MATCH, (40 * dp).toInt()))
        column.addView(web, LinearLayout.LayoutParams(MATCH, 0, 1f))
        root.addView(column, FrameLayout.LayoutParams(MATCH, MATCH))

        setContentView(root)
        SystemUi.padForSystemBars(root)
        SystemUi.webBack(this) { web }
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    // Android 12 and older; Android 13+ uses SystemUi.webBack.
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    companion object {
        const val EXTRA_URL = "url"
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
        /**
         * Hides "Open app" / "เปิดแอป" style buttons and app-install banners on any site, now and
         * whenever the page changes (single-page sites like YouTube redraw their top bar).
         * Only short clickable labels are matched, so normal page content is left alone.
         */
        private const val HIDE_OPEN_APP_JS = """
(function () {
  if (window.__gdNoOpenApp) return; window.__gdNoOpenApp = true;
  var css = document.createElement('style');
  css.textContent = '[class*="open-app" i],[class*="openapp" i],[class*="open_app" i],[class*="app-banner" i],' +
    '[class*="smartbanner" i],[class*="smart-banner" i],[id*="smartbanner" i],[class*="app-promo" i],' +
    'ytm-open-app-button,ytm-open-app-banner-renderer,.mobile-topbar-header-open-app-button{display:none!important}';
  (document.head || document.documentElement).appendChild(css);
  var RE = /^(open( the)? app|open in( the)? app|use( the)? app|get( the)? app|continue in( the)? app|switch to( the)? app|เปิดแอ[ปพ].*|เปิดในแอ[ปพ].*|ใช้แอ[ปพ].*|ดาวน์โหลดแอ[ปพ].*|ดูในแอ[ปพ].*|打开\s*app|在\s*app\s*中打开)$/i;
  function sweep() {
    var els = document.querySelectorAll('a,button,[role="button"],[role="link"]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.dataset.gdHidden) continue;
      var t = (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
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
}
