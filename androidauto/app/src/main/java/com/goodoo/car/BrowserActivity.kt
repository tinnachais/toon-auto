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
import android.widget.Button
import android.widget.FrameLayout

/**
 * In-app fullscreen web browser. Streaming tiles open here instead of bouncing to the
 * native YouTube/Netflix app or an external browser:
 *  - a standard Chrome user-agent (no "wv" marker) so sites serve the full web experience
 *    and Google/YouTube sign-in is allowed
 *  - http/https stays inside this WebView; app-deep-link schemes (intent://, youtube://, …)
 *    are swallowed, so no native app is ever launched
 *  - cookies + storage persist, so logins are remembered
 */
class BrowserActivity : Activity() {

    private lateinit var web: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val url = intent.getStringExtra(EXTRA_URL) ?: "https://www.google.com"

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
            settings.userAgentString = CHROME_UA
            webChromeClient = FsChromeClient(root)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                    val scheme = req.url.scheme?.lowercase() ?: ""
                    // Keep web navigation inside the WebView; swallow everything that would
                    // hand off to a native app.
                    return !(scheme == "http" || scheme == "https")
                }
            }
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        web.loadUrl(url)
        root.addView(web, FrameLayout.LayoutParams(MATCH, MATCH))

        val close = Button(this).apply {
            text = "✕"
            textSize = 16f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#CC1F2C3E"))
            setOnClickListener { finish() }
        }
        root.addView(close, FrameLayout.LayoutParams(WRAP, WRAP).apply {
            gravity = Gravity.TOP or Gravity.START
            val m = (10 * resources.displayMetrics.density).toInt()
            topMargin = m; leftMargin = m
        })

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
        private const val CHROME_UA =
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"
    }
}
