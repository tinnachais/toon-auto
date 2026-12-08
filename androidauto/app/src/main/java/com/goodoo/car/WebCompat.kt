package com.goodoo.car

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.WebView

/**
 * Sites that need special handling inside our WebViews.
 *
 * Netflix, Disney+, Prime Video and Max don't play in a WebView: they refuse mobile browsers,
 * and their DRM player fails there (Netflix M7702-1003, tested 2026-12-08). So on the phone they
 * open in their own app (or its Play Store page), and on the car they show a notice instead.
 * Apple TV+ gets a desktop user-agent (it refuses mobile browsers too).
 */
object WebCompat {
    const val MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"
    const val DESKTOP_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"

    /** Site host → the Android app that plays it. */
    private val APP_ONLY = mapOf(
        "netflix.com" to "com.netflix.mediaclient",
        "disneyplus.com" to "com.disney.disneyplus",
        "primevideo.com" to "com.amazon.avod.thirdpartyclient",
        "max.com" to "com.wbd.stream",
        "hbomax.com" to "com.wbd.stream",
    )
    private val DESKTOP_HOSTS = listOf("tv.apple.com")

    private fun host(url: String?) = url?.let { Uri.parse(it).host?.lowercase() }
    private fun matches(host: String, site: String) = host == site || host.endsWith(".$site")

    /**
     * The app package for a site that only plays in its own app, else null.
     * With ตั้งค่า → เปิดเว็บแบบเดสก์ท็อป on, the user asked for the computer site, so it's null
     * and the site opens in our WebView (its player may still refuse, see the note above).
     */
    fun appFor(ctx: Context, url: String?): String? {
        if (Config.desktopWeb(ctx)) return null
        val h = host(url) ?: return null
        return APP_ONLY.entries.firstOrNull { matches(h, it.key) }?.value
    }

    fun needsDesktop(url: String?): Boolean {
        val h = host(url) ?: return false
        return DESKTOP_HOSTS.any { matches(h, it) }
    }

    /**
     * Opens [url] in [pkg]'s app (deep link when it handles it, else its launcher screen),
     * or its Play Store page when it isn't installed.
     */
    fun openInApp(ctx: Context, url: String, pkg: String) {
        val tries = listOfNotNull(
            Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(pkg),
            ctx.packageManager.getLaunchIntentForPackage(pkg),
            Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$pkg")),
            Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$pkg")),
        )
        for (i in tries) {
            try { ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return } catch (_: ActivityNotFoundException) {}
        }
    }

    /**
     * Before [view] navigates to [url]: if that page needs the other user-agent, switch it and
     * reload [url] with it. Returns true when it took over the navigation.
     * [mobileUa] is what the WebView uses everywhere else (null = the WebView's own default).
     */
    fun switchUaFor(view: WebView, url: String, mobileUa: String?): Boolean {
        val scheme = Uri.parse(url).scheme?.lowercase()
        if (scheme != "http" && scheme != "https") return false
        val want = if (needsDesktop(url)) DESKTOP_UA else mobileUa
        val current = view.settings.userAgentString
        val defaultUa = android.webkit.WebSettings.getDefaultUserAgent(view.context)
        if ((want ?: defaultUa) == current) return false
        view.settings.userAgentString = want
        view.loadUrl(url)
        return true
    }
}
