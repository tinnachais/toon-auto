package com.goodoo.car

import android.content.Context
import android.net.Uri
import android.webkit.WebView

/**
 * Sites that need special handling inside our WebViews (same rule as the iPhone app's WebCompat).
 *
 * Netflix, Disney+, Prime Video, Max and Apple TV+ refuse phone browsers ("get the app"), so they
 * load as their desktop site and stay in GooDoo; nothing is handed to their own apps.
 * Note: in an Android WebView their DRM player may still refuse to play (Netflix M7702-1003,
 * tested 2026-12-08), but the site itself opens.
 * With ตั้งค่า → เปิดเว็บแบบเดสก์ท็อป on, every site loads as its desktop site.
 */
object WebCompat {
    const val MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"
    const val DESKTOP_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"

    private val DESKTOP_HOSTS = listOf(
        "netflix.com", "disneyplus.com", "disney.com", "primevideo.com", "max.com", "hbomax.com", "tv.apple.com",
    )

    private fun host(url: String?) = url?.let { Uri.parse(it).host?.lowercase() }

    /** True when [url] should load as the desktop site. */
    fun wantsDesktop(ctx: Context, url: String?): Boolean {
        if (Config.desktopWeb(ctx)) return true
        val h = host(url) ?: return false
        return DESKTOP_HOSTS.any { h == it || h.endsWith(".$it") }
    }

    /**
     * Before [view] navigates to [url]: if that page needs the other user-agent, switch it and
     * reload [url] with it. Returns true when it took over the navigation.
     * [mobileUa] is the phone user-agent for everything else (null = the WebView's own default).
     */
    fun switchUaFor(view: WebView, url: String, mobileUa: String?): Boolean {
        val scheme = Uri.parse(url).scheme?.lowercase()
        if (scheme != "http" && scheme != "https") return false
        val want = if (wantsDesktop(view.context, url)) DESKTOP_UA else mobileUa
        val current = view.settings.userAgentString
        val defaultUa = android.webkit.WebSettings.getDefaultUserAgent(view.context)
        if ((want ?: defaultUa) == current) return false
        view.settings.userAgentString = want
        view.loadUrl(url)
        return true
    }
}
