package com.goodoo.car

import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.graphics.SurfaceTexture
import android.net.Uri
import android.view.Surface
import android.view.TextureView
import android.os.Bundle
import android.view.Display
import android.view.Gravity
import android.view.LayoutInflater
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.TextView
import androidx.documentfile.provider.DocumentFile
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

/**
 * The actual UI shown on the car screen (hosted on the VirtualDisplay).
 *  - "เว็บ"  : a WebView that loads the configured PWA URL
 *  - "ไฟล์" : a list of local media files; tapping one plays it with ExoPlayer
 *  - "จอมือถือ": the phone's screen mirrored here (see Mirror.kt)
 */
class CarPresentation(
    private val ctx: Context,
    display: Display,
    private val onKeyboard: (value: String, hint: String) -> Unit,
) : Presentation(ctx, display) {

    private lateinit var content: FrameLayout
    private lateinit var webView: WebView
    private lateinit var fileList: ListView
    private var player: ExoPlayer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#070A10"))
            layoutParams = ViewGroup.LayoutParams(MATCH, MATCH)
        }

        // Page switching lives in Android Auto's own floating buttons (CarScreen's action strip);
        // the old in-page bar duplicated them and sat underneath them.
        this.root = root
        content = FrameLayout(ctx)
        root.addView(content, LinearLayout.LayoutParams(MATCH, 0, 1f))

        CookieManager.getInstance().setAcceptCookie(true)
        webView = WebView(ctx).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            webChromeClient = FsChromeClient(content)
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView, url: String?) {
                    pushRightInset()
                    view.evaluateJavascript(KEYBOARD_JS, null)
                }
                // Netflix/Disney+/Prime/Max/Apple TV+ (or every site with เปิดเว็บแบบเดสก์ท็อป on)
                // get a desktop user-agent, everything else the WebView default.
                override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean =
                    req.isForMainFrame && WebCompat.switchUaFor(view, req.url.toString(), null)
            }
            addJavascriptInterface(KeyboardBridge(), "GooDooCar")
            loadUrl(Config.CAR_URL)   // ?car=1 → the web app's compact car layout
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)
        webHolder = FrameLayout(ctx).apply {
            addView(webView, FrameLayout.LayoutParams(MATCH, MATCH))
        }

        fileList = ListView(ctx).apply { setBackgroundColor(Color.parseColor("#070A10")) }
        buildMirrorPage()
        visibleArea?.let { applyVisibleArea(it) }

        setContentView(root)
        showWeb()
    }

    /* ---------- "จอมือถือ": the phone's screen mirrored onto the car (view only) ---------- */
    private lateinit var mirrorPage: FrameLayout
    private lateinit var mirrorHint: LinearLayout
    private lateinit var mirrorStop: Button
    private var mirrorSurface: Surface? = null
    private val mirrorChanged: () -> Unit = { updateMirrorUi() }

    private fun buildMirrorPage() {
        mirrorPage = FrameLayout(ctx).apply { setBackgroundColor(Color.BLACK) }
        val tv = TextureView(ctx)
        tv.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
            override fun onSurfaceTextureAvailable(st: SurfaceTexture, w: Int, h: Int) {
                val s = Surface(st); mirrorSurface = s
                Mirror.attach(s, w, h, context.resources.displayMetrics.densityDpi)
            }
            override fun onSurfaceTextureSizeChanged(st: SurfaceTexture, w: Int, h: Int) {
                mirrorSurface?.let { Mirror.attach(it, w, h, context.resources.displayMetrics.densityDpi) }
            }
            override fun onSurfaceTextureDestroyed(st: SurfaceTexture): Boolean {
                mirrorSurface?.let { Mirror.detach(it); it.release() }
                mirrorSurface = null
                return true
            }
            override fun onSurfaceTextureUpdated(st: SurfaceTexture) {}
        }
        mirrorPage.addView(tv, FrameLayout.LayoutParams(MATCH, MATCH))

        mirrorHint = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#070A10"))
            setPadding(48, 32, 48, 32)
        }
        mirrorHint.addView(TextView(ctx).apply {
            text = "📱 สะท้อนจอมือถือขึ้นจอรถ\n\nกด \"เริ่ม\" แล้วกดอนุญาตบนมือถือ (เลือก \"ทั้งหน้าจอ\")\n" +
                "ถ้าบนมือถือไม่มีหน้าต่างขึ้น: เปิดแอป GooDoo → ตั้งค่า → สะท้อนจอขึ้นรถ\n\n⚠ ดูเฉพาะตอนจอดรถ · จอรถแสดงภาพอย่างเดียว สั่งงานที่มือถือ"
            setTextColor(Color.parseColor("#C9D4E0"))
            textSize = 18f
            gravity = Gravity.CENTER
        })
        mirrorHint.addView(barButton("▶ เริ่ม") { Mirror.requestStart(ctx) }.apply {
            (layoutParams as LinearLayout.LayoutParams).topMargin = 24
        })
        mirrorPage.addView(mirrorHint, FrameLayout.LayoutParams(MATCH, MATCH))

        mirrorStop = barButton("■ หยุด") { Mirror.requestStop(ctx) }
        mirrorPage.addView(mirrorStop, FrameLayout.LayoutParams(WRAP, WRAP).apply {
            gravity = Gravity.TOP or Gravity.END; topMargin = 12; rightMargin = 12
        })
        // Back to the GooDoo page (same as the web button in Android Auto's side column).
        mirrorPage.addView(barButton("◀ กลับ") { showWeb(); redraw() }, FrameLayout.LayoutParams(WRAP, WRAP).apply {
            gravity = Gravity.TOP or Gravity.START; topMargin = 12; leftMargin = 12
        })
        Mirror.addListener(mirrorChanged)
        updateMirrorUi()
    }

    private fun updateMirrorUi() {
        mirrorHint.visibility = if (Mirror.active) android.view.View.GONE else android.view.View.VISIBLE
        mirrorStop.visibility = if (Mirror.active) android.view.View.VISIBLE else android.view.View.GONE
    }

    /* ---------- keep our content out from under Android Auto's own UI ---------- */
    private var root: ViewGroup? = null
    private var visibleArea: android.graphics.Rect? = null

    /** Android Auto reports the part of the car screen its cards/buttons don't cover. */
    fun setVisibleArea(r: android.graphics.Rect) {
        visibleArea = android.graphics.Rect(r)
        if (root != null) applyVisibleArea(r)
    }

    private fun applyVisibleArea(r: android.graphics.Rect) {
        val dm = context.resources.displayMetrics
        val w = dm.widthPixels; val h = dm.heightPixels
        if (r.isEmpty || r.right > w || r.bottom > h) return
        // The top inset is only the small reload button, which fades out; reserving a full-width
        // band for it wasted the top of the page. Side cards (split view) and the bottom are kept
        // clear here. The right-hand button column is handled per page so the page's own
        // background runs to the edge under the buttons instead of a black strip.
        root?.setPadding(r.left, 0, 0, h - r.bottom)
        rightInset = (w - r.right).coerceAtLeast(0)
        if (::mirrorPage.isInitialized) mirrorPage.setPadding(0, 0, rightInset, 0)
        if (::fileList.isInitialized) fileList.setPadding(0, 0, rightInset, 0)
        pushRightInset()
    }

    private var rightInset = 0

    /** The web app pads its layout by --car-inset-r (css/styles.css, html.car). */
    private fun pushRightInset() {
        if (!::webView.isInitialized) return
        val css = rightInset / context.resources.displayMetrics.density
        webView.evaluateJavascript(
            "document.documentElement.style.setProperty('--car-inset-r','${css.toInt()}px')", null
        )
    }

    // The page is made bigger by the car display's density (CarSurfaceRenderer), not by scaling.
    private lateinit var webHolder: FrameLayout
    /**
     * Push a fresh frame to the car after a page switch. Switches that come from the Android Auto
     * action strip (not a touch on our own views) otherwise stay on the old frame until the
     * next touch, so the floating buttons looked dead.
     */
    fun redraw() {
        val d = window?.decorView ?: return
        d.requestLayout()
        d.invalidate()
        d.postDelayed({ d.invalidate() }, 80)
        d.postDelayed({ d.invalidate() }, 300)
    }

    fun showMirror() {
        releasePlayer()
        content.removeAllViews()
        if (mirrorPage.parent != null) (mirrorPage.parent as ViewGroup).removeView(mirrorPage)
        content.addView(mirrorPage)
        updateMirrorUi()
    }

    private fun barButton(label: String, onClick: () -> Unit): Button =
        Button(ctx).apply {
            text = label
            textSize = 17f
            setTextColor(Color.WHITE)
            isAllCaps = false
            // GooDoo red pill, like the app's primary buttons
            background = android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT,
                intArrayOf(Color.parseColor("#FF4A4A"), Color.parseColor("#D5080C"))   // --brand-grad
            ).apply { cornerRadius = 14 * ctx.resources.displayMetrics.density }
            setPadding(40, 18, 40, 18)
            val lp = LinearLayout.LayoutParams(WRAP, WRAP)
            lp.rightMargin = 12
            layoutParams = lp
            setOnClickListener { onClick() }
        }

    fun showWeb() {
        // Already on the web page but browsed away (e.g. into a streaming site)? Back to GooDoo.
        if (webHolder.parent != null && !(webView.url ?: "").startsWith(Config.WEB_URL)) {
            webView.loadUrl(Config.CAR_URL)
        }
        releasePlayer()
        content.removeAllViews()
        if (webHolder.parent != null) (webHolder.parent as ViewGroup).removeView(webHolder)
        content.addView(webHolder)
    }

    fun showFiles() {
        releasePlayer()
        content.removeAllViews()

        val files = loadMediaFiles()
        if (files.isEmpty()) {
            content.addView(TextView(ctx).apply {
                text = "ยังไม่ได้เลือกโฟลเดอร์สื่อ\n\nเปิดแอป GooDoo บนมือถือ แล้วเลือกโฟลเดอร์วิดีโอ/เพลงก่อน"
                setTextColor(Color.parseColor("#8EA2B8"))
                textSize = 18f
                gravity = Gravity.CENTER
                setPadding(40, 40, 40, 40)
            })
            return
        }

        val names = files.map { it.name ?: "ไฟล์" }
        fileList.adapter = ArrayAdapter(ctx, android.R.layout.simple_list_item_1, names)
        fileList.setOnItemClickListener { _, _, pos, _ -> playLocal(files[pos].uri) }
        if (fileList.parent != null) (fileList.parent as ViewGroup).removeView(fileList)
        content.addView(fileList)
    }

    private fun loadMediaFiles(): List<DocumentFile> {
        val treeUri = Config.mediaTreeUri(ctx) ?: return emptyList()
        val tree = DocumentFile.fromTreeUri(ctx, Uri.parse(treeUri)) ?: return emptyList()
        return tree.listFiles().filter { f ->
            val n = f.name?.lowercase().orEmpty()
            f.isFile && MEDIA_EXT.any { n.endsWith(it) }
        }
    }

    private fun playLocal(uri: Uri) {
        releasePlayer()
        content.removeAllViews()

        val playerView = LayoutInflater.from(ctx)
            .inflate(R.layout.car_player, content, false) as PlayerView
        val exo = ExoPlayer.Builder(ctx).build()
        player = exo
        playerView.player = exo
        exo.setMediaItem(MediaItem.fromUri(uri))
        exo.prepare()
        exo.playWhenReady = true
        content.addView(playerView)
    }

    private fun releasePlayer() {
        player?.release()
        player = null
    }

    fun reload() {
        if (webHolder.parent != null) webView.reload()
    }

    /* ---------- typing: Android's keyboard can't show on the car's VirtualDisplay ---------- */
    /** window.GooDooCar in the car page (any site). Calls arrive on a WebView thread. */
    private inner class KeyboardBridge {
        /** A text box was tapped. */
        @android.webkit.JavascriptInterface
        fun keyboard(value: String?, hint: String?) {
            webView.post { onKeyboard(value.orEmpty(), hint.orEmpty()) }
        }

        /** The web app's "จอมือถือ" tab. */
        @android.webkit.JavascriptInterface
        fun showMirror() {
            webView.post { showMirror(); redraw() }
        }
    }

    /** Fill the text box that was tapped, tell the page it changed, then press Enter. */
    fun typeText(text: String) {
        webView.evaluateJavascript("($TYPE_JS)(${org.json.JSONObject.quote(text)})", null)
    }

    /** Forward car scroll gestures to whatever view is currently shown. */
    fun scrollContent(dx: Float, dy: Float) {
        val v = content.getChildAt(0) ?: return
        (if (v === webHolder) webView else v).scrollBy(dx.toInt(), dy.toInt())
    }

    override fun onStop() {
        super.onStop()
        Mirror.removeListener(mirrorChanged)
        releasePlayer()
        CookieManager.getInstance().flush()
    }

    companion object {
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

        /** On focus of a text box: remember it, drop focus, ask the app for Android Auto's keyboard. */
        private val KEYBOARD_JS = """
            (function(){
              if (window.__gdKb || !window.GooDooCar) return; window.__gdKb = 1;
              var skip = /^(range|checkbox|radio|button|submit|reset|file|color|hidden|image|date|time|datetime-local|month|week)$/i;
              document.addEventListener('focusin', function(e){
                var el = e.target;
                if (!el || !(el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !skip.test(el.type)))) return;
                if (el.readOnly || el.disabled) return;
                window.__gdKbEl = el; el.blur();
                GooDooCar.keyboard(el.value || '', el.placeholder || el.getAttribute('aria-label') || '');
              }, true);
            })();
        """.trimIndent()

        /** Sets the value through the native setter (so React-style pages see it), then Enter. */
        private val TYPE_JS = """
            function(t){
              var el = window.__gdKbEl; if (!el || !el.isConnected) return;
              var d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
              if (d && d.set) d.set.call(el, t); else el.value = t;
              el.dispatchEvent(new Event('input', {bubbles: true}));
              el.dispatchEvent(new Event('change', {bubbles: true}));
              if (el.tagName === 'TEXTAREA') return;
              var k = {key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true};
              var go = el.dispatchEvent(new KeyboardEvent('keydown', k));
              el.dispatchEvent(new KeyboardEvent('keyup', k));
              if (go && el.form) { if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.submit(); }
            }
        """.trimIndent()
        private val MEDIA_EXT = listOf(
            ".mp4", ".mkv", ".webm", ".mov", ".m4v",
            ".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg"
        )
    }
}
