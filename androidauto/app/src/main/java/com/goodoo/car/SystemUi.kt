package com.goodoo.car

import android.app.Activity
import android.os.Build
import android.view.View
import android.view.WindowInsets
import android.webkit.WebView
import android.window.OnBackInvokedDispatcher

/**
 * Android 15+ (target 35+) draws every app edge to edge, and Android 16 (target 36) routes the
 * back gesture through OnBackInvokedCallback instead of onBackPressed().
 */
object SystemUi {

    /** Keep [root]'s content clear of the status/navigation bars, display cutout and keyboard. */
    fun padForSystemBars(root: View) {
        root.setOnApplyWindowInsetsListener { v, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val ime = insets.getInsets(WindowInsets.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsets.CONSUMED
        }
        root.requestApplyInsets()
    }

    /** Back steps through the WebView's history first, then leaves the activity. */
    fun webBack(activity: Activity, web: () -> WebView) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) {
                val w = web()
                if (w.canGoBack()) w.goBack() else activity.finish()
            }
        }
    }
}
