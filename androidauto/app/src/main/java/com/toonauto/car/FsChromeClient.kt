package com.toonauto.car

import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.widget.FrameLayout

/**
 * WebChromeClient that supports HTML5 fullscreen video (the YouTube/player fullscreen button).
 * Without onShowCustomView, tapping fullscreen does nothing. The custom view is overlaid on
 * [host] and removed on exit. Subclass to add extra behavior (e.g. onCreateWindow).
 */
open class FsChromeClient(private val host: FrameLayout) : WebChromeClient() {

    private var customView: View? = null
    private var callback: CustomViewCallback? = null

    override fun onShowCustomView(view: View, cb: CustomViewCallback) {
        if (customView != null) { onHideCustomView(); return }
        customView = view
        callback = cb
        host.addView(view, FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        host.keepScreenOn = true
    }

    override fun onConsoleMessage(m: ConsoleMessage): Boolean {
        Log.d("ToonAutoWeb", "[${m.messageLevel()}] ${m.message()} (${m.sourceId()}:${m.lineNumber()})")
        return true
    }

    override fun onHideCustomView() {
        customView?.let { host.removeView(it) }
        customView = null
        host.keepScreenOn = false
        try { callback?.onCustomViewHidden() } catch (_: Exception) {}
        callback = null
    }
}
