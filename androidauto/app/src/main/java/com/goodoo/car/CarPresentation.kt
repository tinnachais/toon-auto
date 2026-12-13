package com.goodoo.car

import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.graphics.SurfaceTexture
import android.graphics.drawable.GradientDrawable
import android.view.View
import android.widget.ImageView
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
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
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
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Color.parseColor("#070A10"))
            layoutParams = ViewGroup.LayoutParams(MATCH, MATCH)
        }

        // The main menu is drawn here, outside the WebView, so it stays on screen whatever is
        // open: GooDoo's own pages, YouTube/Netflix, local files or the phone mirror.
        this.root = root
        root.addView(buildRail(), LinearLayout.LayoutParams(dp(RAIL_DP), MATCH))
        content = FrameLayout(ctx)
        root.addView(content, LinearLayout.LayoutParams(0, MATCH, 1f))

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
                override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                    applyTopInset(url)
                }
                override fun onPageFinished(view: WebView, url: String?) {
                    applyTopInset(url)
                    pushRightInset()
                    view.evaluateJavascript(KEYBOARD_JS, null)
                }
                // Netflix/Disney+/Prime/Max/Apple TV+ (or every site with เปิดเว็บแบบเดสก์ท็อป on)
                // get a desktop user-agent, everything else the WebView default.
                override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean =
                    req.isForMainFrame && WebCompat.switchUaFor(view, req.url.toString(), null)
            }
            addJavascriptInterface(KeyboardBridge(), "GooDooCar")
            WebCompat.setup(this)
            // The keyboard hook in every frame (search boxes inside embedded players too) and
            // before the page's own scripts, so a tap on a slow-loading page still gets it.
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                WebViewCompat.addDocumentStartJavaScript(this, KEYBOARD_JS, setOf("*"))
            }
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
        attachWeb()
        setActive("browser")
    }

    /* ---------- main menu (left rail) ---------- */
    private class RailItem(val key: String, val label: String, val icon: Int)

    private val railItems = listOf(
        RailItem("browser", "ดูในแอพ", R.drawable.ic_car_web),
        RailItem("watch", "ดูในรถ", R.drawable.ic_car_car),
        RailItem("listen", "ฟังในรถ", R.drawable.ic_car_music),
        RailItem("files", "ไฟล์", R.drawable.ic_car_files),
        RailItem("mirror", "จอมือถือ", R.drawable.ic_car_phone),
        RailItem("settings", "ตั้งค่า", R.drawable.ic_car_settings),
    )
    private val railButtons = mutableMapOf<String, LinearLayout>()
    private var activeKey = ""

    private fun dp(v: Int) = (v * ctx.resources.displayMetrics.density).toInt()

    private fun buildRail(): View {
        val rail = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(Color.parseColor("#0B0E14"))
            setPadding(dp(8), dp(6), dp(8), dp(6))
        }
        // ย้อนกลับ: back inside whatever site is open (Android Auto has no back button for us)
        rail.addView(railButton("back", "ย้อนกลับ", R.drawable.ic_car_back, small = true) { goBack() },
            LinearLayout.LayoutParams(MATCH, 0, 0.8f).apply { bottomMargin = dp(6) })
        railItems.forEach { item ->
            val b = railButton(item.key, item.label, item.icon) { open(item.key) }
            railButtons[item.key] = b
            rail.addView(b, LinearLayout.LayoutParams(MATCH, 0, 1f).apply { bottomMargin = dp(4) })
        }
        return rail
    }

    private fun railButton(key: String, label: String, icon: Int, small: Boolean = false, onClick: () -> Unit) =
        LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            tag = key
            isClickable = true
            background = GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(Color.TRANSPARENT) }
            addView(ImageView(ctx).apply {
                setImageResource(icon)
                setColorFilter(Color.parseColor("#8E98A8"))
            }, LinearLayout.LayoutParams(dp(if (small) 26 else 34), dp(if (small) 26 else 34)))
            addView(TextView(ctx).apply {
                text = label
                textSize = if (small) 13f else 16f
                setTextColor(Color.parseColor("#8E98A8"))
                typeface = android.graphics.Typeface.DEFAULT_BOLD
                gravity = Gravity.CENTER
                maxLines = 1
            }, LinearLayout.LayoutParams(WRAP, WRAP).apply { topMargin = dp(3) })
            setOnClickListener { onClick() }
        }

    private fun setActive(key: String) {
        activeKey = key
        railButtons.forEach { (k, b) ->
            val on = k == key
            (b.background as GradientDrawable).setColor(if (on) Color.parseColor("#272730") else Color.TRANSPARENT)
            val c = if (on) Color.parseColor("#FF4A4A") else Color.parseColor("#8E98A8")
            (b.getChildAt(0) as ImageView).setColorFilter(c)
            (b.getChildAt(1) as TextView).setTextColor(if (on) Color.WHITE else Color.parseColor("#8E98A8"))
        }
        redraw()
    }

    private fun onGooDoo() = (webView.url ?: "").startsWith(Config.WEB_URL)

    /** A menu button: GooDoo's own tabs go through the web app; files and mirror are native pages. */
    private fun open(key: String) {
        when (key) {
            "files" -> showFiles()
            "mirror" -> showMirror()
            else -> {
                attachWeb()
                if (onGooDoo()) webView.evaluateJavascript("window.goodooView&&goodooView('$key')", null)
                else webView.loadUrl(if (key == "browser") Config.CAR_URL else "${Config.CAR_URL}&view=$key")
            }
        }
        setActive(key)
    }

    /** Back inside the open site; from files or the mirror, back to the web page as it was. */
    private fun goBack() {
        if (webHolder.parent == null) { attachWeb(); setActive("browser"); return }
        if (webView.canGoBack()) webView.goBack()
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

    /* Android Auto's reload button sits at the top right, over the page. GooDoo's own pages only
       move their top-bar buttons out from under it (--car-inset-t); every other page (other
       sites, files, the phone mirror) starts below it. */
    private var topInset = 0

    fun setStableArea(r: android.graphics.Rect) {
        val h = context.resources.displayMetrics.heightPixels
        if (r.isEmpty || r.bottom > h) return
        topInset = r.top.coerceIn(0, h / 4)
        if (root != null) applyTopInset(null)
    }

    private fun applyTopInset(url: String?) {
        if (!::content.isInitialized || !::webHolder.isInitialized) return
        val onWeb = webHolder.parent === content
        val own = (url ?: webView.url ?: "").startsWith(Config.WEB_URL)
        val pad = if (onWeb && own) 0 else topInset
        if (content.paddingTop != pad) content.setPadding(0, pad, 0, 0)
        pushRightInset()
    }

    /** The web app pads its layout by --car-inset-r (css/styles.css, html.car). */
    private fun pushRightInset() {
        if (!::webView.isInitialized) return
        val d = context.resources.displayMetrics.density
        val r = (rightInset / d).toInt(); val t = (topInset / d).toInt()
        webView.evaluateJavascript(
            "var s=document.documentElement.style;s.setProperty('--car-inset-r','${r}px');" +
                "s.setProperty('--car-inset-t','${t}px')", null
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
        applyTopInset(null)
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

    private fun attachWeb() {
        if (webHolder.parent === content && content.childCount == 1) return
        releasePlayer()
        content.removeAllViews()
        if (webHolder.parent != null) (webHolder.parent as ViewGroup).removeView(webHolder)
        content.addView(webHolder)
        applyTopInset(null)
    }

    fun showFiles() {
        releasePlayer()
        content.removeAllViews()
        applyTopInset(null)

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
        /** A text box was tapped (older pages: no frame token). */
        @android.webkit.JavascriptInterface
        fun keyboard(value: String?, hint: String?) = keyboardIn(value, hint, "")

        /** A text box was tapped in some frame; [token] routes the typed text back to it. */
        @android.webkit.JavascriptInterface
        fun keyboardIn(value: String?, hint: String?, token: String?) {
            webView.post {
                kbToken = token.orEmpty()
                onKeyboard(value.orEmpty(), hint.orEmpty())
            }
        }

        /** The web app's "จอมือถือ" tab (web pages from before the app had its own menu). */
        @android.webkit.JavascriptInterface
        fun showMirror() {
            webView.post { open("mirror") }
        }

        /** The app draws the main menu itself, so the page hides its own tab rail. */
        @android.webkit.JavascriptInterface
        fun hasRail(): Boolean = true

        /** The page switched tabs on its own (or was opened with ?view=): light up the same one. */
        @android.webkit.JavascriptInterface
        fun viewChanged(view: String?) {
            val v = view.orEmpty()
            webView.post { if (webHolder.parent != null && railButtons.containsKey(v)) setActive(v) }
        }
    }

    private var kbToken = ""

    /** Fill the text box that was tapped (whichever frame it is in), then press Enter. */
    fun typeText(text: String) {
        val q = org.json.JSONObject::quote
        webView.evaluateJavascript("($TYPE_JS)(${q(text)},${q(kbToken)})", null)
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
        private const val RAIL_DP = 116

        /**
         * Any text box, search box or editable area: when the user taps it (or the page focuses
         * it right after a tap), ask the app for Android Auto's keyboard. Runs in every frame.
         * A box that is already focused opens it again on the next tap. The typed text comes
         * back as a message carrying this frame's token, so it lands in the box that was tapped.
         */
        private val KEYBOARD_JS = """
            (function(){
              if (window.__gdKb || !window.GooDooCar) return; window.__gdKb = 1;
              var skip = /^(range|checkbox|radio|button|submit|reset|file|color|hidden|image|date|time|datetime-local|month|week)$/i;
              var lastTap = 0, openedAt = 0, typing = false, cur = null, tok = '';
              function isField(el){ return el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'); }
              function editable(el){
                if (!el || el.nodeType !== 1 || el.disabled || el.readOnly) return false;
                if (el.tagName === 'TEXTAREA') return true;
                if (el.tagName === 'INPUT') return !skip.test(el.type || 'text');
                return !!el.isContentEditable;
              }
              function target(e){
                var p = e.composedPath ? e.composedPath() : null, el = (p && p[0]) || e.target;
                return el && el.nodeType === 3 ? el.parentElement : el;
              }
              function valueOf(el){ return isField(el) ? (el.value || '') : (el.innerText || ''); }
              function hintOf(el){
                return el.placeholder || el.getAttribute('aria-label') || el.getAttribute('title') || '';
              }
              function open(el){
                var now = Date.now();
                if (typing || now - openedAt < 700) return;
                openedAt = now; cur = el; window.__gdKbEl = el;
                tok = Math.random().toString(36).slice(2);
                try { el.blur(); } catch (_) {}
                if (GooDooCar.keyboardIn) GooDooCar.keyboardIn(valueOf(el), hintOf(el), tok);
                else GooDooCar.keyboard(valueOf(el), hintOf(el));
              }
              ['pointerdown', 'touchstart', 'mousedown'].forEach(function(t){
                document.addEventListener(t, function(){ lastTap = Date.now(); }, true);
              });
              document.addEventListener('focusin', function(e){
                var el = target(e);
                if (editable(el) && Date.now() - lastTap < 1500) open(el);   // not autofocus on load
              }, true);
              document.addEventListener('click', function(e){
                var el = target(e); if (editable(el)) open(el);
              }, true);
              function enter(el, type){
                var ev = new KeyboardEvent(type, {key: 'Enter', code: 'Enter', bubbles: true, cancelable: true, composed: true});
                try { Object.defineProperty(ev, 'keyCode', {get: function(){ return 13; }});
                      Object.defineProperty(ev, 'which', {get: function(){ return 13; }}); } catch (_) {}
                return el.dispatchEvent(ev);
              }
              function type(t){
                var el = cur; if (!el || !el.isConnected) return;
                typing = true;
                try { el.focus(); } catch (_) {}
                var ok = false;
                try {
                  if (isField(el)) el.select();
                  else { var r = document.createRange(); r.selectNodeContents(el);
                         var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
                  ok = document.execCommand('insertText', false, t);
                } catch (_) {}
                if (!ok || (isField(el) && el.value !== t)) {
                  if (isField(el)) {
                    var d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
                    if (d && d.set) d.set.call(el, t); else el.value = t;
                  } else el.textContent = t;
                  el.dispatchEvent(new Event('input', {bubbles: true}));
                }
                el.dispatchEvent(new Event('change', {bubbles: true}));
                var go = enter(el, 'keydown'); enter(el, 'keypress'); enter(el, 'keyup');
                if (go && el.tagName === 'INPUT' && el.form) {
                  if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.submit();
                }
                setTimeout(function(){ typing = false; try { if (el.isConnected) el.blur(); } catch (_) {} }, 300);
              }
              window.addEventListener('message', function(e){
                var d = e.data;
                if (d && typeof d === 'object' && '__gdType' in d && tok && d.tok === tok) {
                  tok = ''; type(String(d.__gdType));
                }
              });
            })();
        """.trimIndent()

        /** Hands the typed text to every frame; only the one holding [k] uses it. */
        private val TYPE_JS = """
            function(t, k){
              (function send(w){
                try { w.postMessage({__gdType: t, tok: k}, '*'); } catch (_) {}
                try { for (var i = 0; i < w.frames.length; i++) send(w.frames[i]); } catch (_) {}
              })(window);
            }
        """.trimIndent()
        private val MEDIA_EXT = listOf(
            ".mp4", ".mkv", ".webm", ".mov", ".m4v",
            ".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg"
        )
    }
}
