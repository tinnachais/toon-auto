package com.toonauto.car

import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Display
import android.view.Gravity
import android.view.LayoutInflater
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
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
 */
class CarPresentation(private val ctx: Context, display: Display) : Presentation(ctx, display) {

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

        val bar = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Color.parseColor("#0D131B"))
            setPadding(16, 12, 16, 12)
        }
        bar.addView(barButton("🌐 เว็บ") { showWeb() })
        bar.addView(barButton("📁 ไฟล์") { showFiles() })
        bar.addView(barButton("⟳") { reload() })
        root.addView(bar, LinearLayout.LayoutParams(MATCH, WRAP))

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
            webChromeClient = WebChromeClient()
            webViewClient = WebViewClient()
            loadUrl(Config.webUrl(ctx))
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        fileList = ListView(ctx).apply { setBackgroundColor(Color.parseColor("#070A10")) }

        setContentView(root)
        showWeb()
    }

    private fun barButton(label: String, onClick: () -> Unit): Button =
        Button(ctx).apply {
            text = label
            textSize = 17f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1F2C3E"))
            setPadding(28, 16, 28, 16)
            val lp = LinearLayout.LayoutParams(WRAP, WRAP)
            lp.rightMargin = 12
            layoutParams = lp
            setOnClickListener { onClick() }
        }

    fun showWeb() {
        releasePlayer()
        content.removeAllViews()
        if (webView.parent != null) (webView.parent as ViewGroup).removeView(webView)
        content.addView(webView)
    }

    fun showFiles() {
        releasePlayer()
        content.removeAllViews()

        val files = loadMediaFiles()
        if (files.isEmpty()) {
            content.addView(TextView(ctx).apply {
                text = "ยังไม่ได้เลือกโฟลเดอร์สื่อ\n\nเปิดแอป Toon Auto บนมือถือ แล้วเลือกโฟลเดอร์วิดีโอ/เพลงก่อน"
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
        if (webView.parent != null) webView.reload()
    }

    /** Forward car scroll gestures to whatever view is currently shown. */
    fun scrollContent(dx: Float, dy: Float) {
        content.getChildAt(0)?.scrollBy(dx.toInt(), dy.toInt())
    }

    override fun onStop() {
        super.onStop()
        releasePlayer()
        CookieManager.getInstance().flush()
    }

    companion object {
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
        private val MEDIA_EXT = listOf(
            ".mp4", ".mkv", ".webm", ".mov", ".m4v",
            ".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg"
        )
    }
}
