package com.goodoo.car

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.os.Message
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.Toast

/**
 * Phone entry point. Opens straight into a fullscreen WebView of the LOCKED url.
 *
 * Login persistence:
 *  - the in-app WebView keeps cookies + DOM storage across restarts (flushed on pause)
 *  - streaming tiles (window.open) are opened in a Chrome Custom Tab, which shares the real
 *    Chrome session — so Netflix/YouTube logins persist and Google OAuth works (it refuses
 *    to run inside a plain WebView).
 */
class MainActivity : Activity() {

    private lateinit var web: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        CookieManager.getInstance().setAcceptCookie(true)

        val root = FrameLayout(this).apply { setBackgroundColor(Color.parseColor("#070A10")) }

        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.setSupportMultipleWindows(true)
            settings.javaScriptCanOpenWindowsAutomatically = true
            webViewClient = object : WebViewClient() {
                // Web pages (incl. LINE's login page) stay in the app; other schemes
                // (line://, intent://, tel:) are handed to Android instead of erroring.
                override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                    val scheme = req.url.scheme?.lowercase() ?: return false
                    if (scheme == "http" || scheme == "https") return false
                    try {
                        if (scheme == "intent") {
                            val intent = Intent.parseUri(req.url.toString(), Intent.URI_INTENT_SCHEME)
                            try { startActivity(intent) } catch (_: ActivityNotFoundException) {
                                intent.getStringExtra("browser_fallback_url")?.let { view.loadUrl(it) }
                            }
                        } else {
                            startActivity(Intent(Intent.ACTION_VIEW, req.url))
                        }
                    } catch (_: Exception) { /* nothing can handle it — stay on the page */ }
                    return true
                }
            }
            webChromeClient = object : FsChromeClient(root) {
                // window.open()/_blank (the streaming tiles) -> open in the in-app browser
                // so the login is remembered and DRM playback works.
                override fun onCreateWindow(
                    view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message
                ): Boolean {
                    val proxy = WebView(view.context)
                    proxy.webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                            openInBrowser(req.url.toString())
                            return true
                        }
                    }
                    (resultMsg.obj as WebView.WebViewTransport).webView = proxy
                    resultMsg.sendToTarget()
                    return true
                }
            }
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        // Expose the native media-folder picker to the web Settings screen.
        // (Replaces the old floating overlay button; the picker now lives in
        //  ตั้งค่า → โหมดในรถ inside the web UI.)
        web.addJavascriptInterface(WebBridge(), "GooDooNative")
        web.loadUrl(Config.WEB_URL)
        root.addView(web, FrameLayout.LayoutParams(MATCH, MATCH))

        setContentView(root)
        SystemUi.padForSystemBars(root)
        SystemUi.webBack(this) { web }
    }

    private fun openInBrowser(url: String) {
        WebCompat.appFor(this, url)?.let { WebCompat.openInApp(this, url, it); return }
        startActivity(Intent(this, BrowserActivity::class.java).putExtra(BrowserActivity.EXTRA_URL, url))
    }

    private fun pickFolder() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or
                    Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            )
        }
        startActivityForResult(i, REQ_PICK)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_PICK && resultCode == RESULT_OK) {
            val uri = data?.data ?: return
            try {
                contentResolver.takePersistableUriPermission(
                    uri, Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: SecurityException) { }
            Config.setMediaTreeUri(this, uri.toString())
            Toast.makeText(this, "เลือกโฟลเดอร์สื่อแล้ว", Toast.LENGTH_SHORT).show()
            // Let the web app refresh its "หนังในรถ" list.
            web.evaluateJavascript("window.goodooMediaChanged && window.goodooMediaChanged()", null)
        }
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush() // persist login cookies to disk
    }

    // Android 12 and older; Android 13+ uses SystemUi.webBack.
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    /** Bridge so a button in the web Settings UI can open the native folder picker. */
    inner class WebBridge {
        @JavascriptInterface
        fun pickMediaFolder() { runOnUiThread { pickFolder() } }

        /** Movies in the picked folder as JSON [{name, title, uri, size}] ("" folder not picked → "[]"). */
        @JavascriptInterface
        fun listMovies(): String {
            val arr = org.json.JSONArray()
            for (f in LocalMedia.movies(this@MainActivity)) {
                arr.put(org.json.JSONObject()
                    .put("name", f.name).put("title", LocalMedia.title(f.name))
                    .put("uri", f.uri.toString()).put("size", f.size))
            }
            return arr.toString()
        }

        @JavascriptInterface
        fun hasMediaFolder(): Boolean = LocalMedia.hasFolder(this@MainActivity)

        @JavascriptInterface
        fun playMovie(uri: String, title: String) {
            runOnUiThread {
                startActivity(Intent(this@MainActivity, PlayerActivity::class.java)
                    .putExtra(PlayerActivity.EXTRA_URI, uri)
                    .putExtra(PlayerActivity.EXTRA_TITLE, title))
            }
        }

        /** Settings → สะท้อนจอขึ้นรถ: phone screen on the car's "จอมือถือ" page. */
        @JavascriptInterface
        fun startMirror() { runOnUiThread { Mirror.requestStart(this@MainActivity) } }

        @JavascriptInterface
        fun stopMirror() { runOnUiThread { Mirror.requestStop(this@MainActivity) } }

        @JavascriptInterface
        fun isMirroring(): Boolean = Mirror.active

        /** Settings → เปิดเว็บแบบเดสก์ท็อป; the web app sends it on load and on every toggle. */
        @JavascriptInterface
        fun setDesktopWeb(on: Boolean) = Config.setDesktopWeb(this@MainActivity, on)

        /** Shown at the bottom of the web Settings screen, e.g. "1.4 (5)". */
        @JavascriptInterface
        fun appVersion(): String = try {
            val info = packageManager.getPackageInfo(packageName, 0)
            "${info.versionName} (${info.longVersionCode})"
        } catch (_: Exception) { "" }
    }

    companion object {
        private const val REQ_PICK = 101
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
