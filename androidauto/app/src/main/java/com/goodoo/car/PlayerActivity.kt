package com.goodoo.car

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.widget.FrameLayout
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

/**
 * Full-screen player for a movie from the phone's media folder ("หนังในรถ").
 * Remembers where each file was stopped and resumes from there.
 */
class PlayerActivity : Activity() {

    private var player: ExoPlayer? = null
    private lateinit var uri: Uri

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        uri = Uri.parse(intent.getStringExtra(EXTRA_URI) ?: run { finish(); return })
        val title = intent.getStringExtra(EXTRA_TITLE) ?: ""

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val view = PlayerView(this).apply {
            setBackgroundColor(Color.BLACK)
            setShowNextButton(false)
            setShowPreviousButton(false)
        }
        setContentView(view, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        window.insetsController?.let {
            it.hide(WindowInsets.Type.systemBars())
            it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        val exo = ExoPlayer.Builder(this).build()
        player = exo
        view.player = exo
        exo.setMediaItem(
            MediaItem.Builder().setUri(uri)
                .setMediaMetadata(MediaMetadata.Builder().setTitle(title).build())
                .build()
        )
        val resumeAt = prefs(this).getLong(uri.toString(), 0L)
        if (resumeAt > 0) exo.seekTo(resumeAt)
        exo.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(state: Int) {
                // Finished: forget the position so it starts from the beginning next time.
                if (state == Player.STATE_ENDED) prefs(this@PlayerActivity).edit().remove(uri.toString()).apply()
            }
        })
        exo.prepare()
        exo.playWhenReady = true
    }

    override fun onPause() {
        super.onPause()
        player?.let { p ->
            p.pause()
            if (p.playbackState != Player.STATE_ENDED && p.currentPosition > 5_000) {
                prefs(this).edit().putLong(uri.toString(), p.currentPosition).apply()
            }
        }
    }

    override fun onDestroy() {
        player?.release()
        player = null
        super.onDestroy()
    }

    companion object {
        const val EXTRA_URI = "uri"
        const val EXTRA_TITLE = "title"
        private fun prefs(ctx: Context) = ctx.getSharedPreferences("goodoo_resume", Context.MODE_PRIVATE)
    }
}
