package com.goodoo.car

import android.content.Context
import android.net.Uri
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.UserAgentMetadata
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.util.WeakHashMap

/**
 * Sites that need special handling inside our WebViews (same rule as the iPhone app's WebCompat).
 *
 * Netflix, Disney+, Prime Video, Max and Apple TV+ refuse phone browsers ("get the app"), so they
 * load as their desktop site and stay in GooDoo; nothing is handed to their own apps.
 * The desktop identity has to be consistent: the user-agent names the WebView's own Chrome
 * version (an old fixed version looked like an unsupported browser), the client hints
 * (Sec-CH-UA-*, navigator.userAgentData) say Windows too, and on those sites navigator.platform
 * says Win32. Before 1.16 the hints still said Android, and Netflix cut playback off.
 * Their DRM player may still refuse an Android WebView (Netflix M7702-1003, tested 2026-12-08).
 * With ตั้งค่า → เปิดเว็บแบบเดสก์ท็อป on, every site loads as its desktop site.
 */
object WebCompat {
    const val MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"

    private val DESKTOP_HOSTS = listOf(
        "netflix.com", "disneyplus.com", "disney.com", "primevideo.com", "max.com", "hbomax.com", "tv.apple.com",
    )

    /** Chrome major version of the installed WebView (it is Chrome's engine, same version). */
    private fun chromeMajor(ctx: Context): String = try {
        Regex("Chrome/(\\d+)").find(WebSettings.getDefaultUserAgent(ctx))?.groupValues?.get(1)
    } catch (_: Exception) { null } ?: "131"

    /** Windows desktop Chrome, same major version as the engine underneath. */
    fun desktopUa(ctx: Context): String =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) " +
            "Chrome/${chromeMajor(ctx)}.0.0.0 Safari/537.36"

    private fun desktopMetadata(ctx: Context): UserAgentMetadata {
        val major = chromeMajor(ctx)
        fun brand(name: String, v: String) =
            UserAgentMetadata.BrandVersion.Builder().setBrand(name).setMajorVersion(v).setFullVersion("$v.0.0.0").build()
        return UserAgentMetadata.Builder()
            .setBrandVersionList(listOf(brand("Google Chrome", major), brand("Chromium", major), brand("Not_A Brand", "24")))
            .setFullVersion("$major.0.0.0")
            .setPlatform("Windows")
            .setPlatformVersion("15.0.0")
            .setArchitecture("x86")
            .setBitness(64)
            .setModel("")
            .setMobile(false)
            .setWow64(false)
            .build()
    }

    /** The WebView's own client hints, kept so a page can go back to them after a desktop site. */
    private val originalMeta = WeakHashMap<WebSettings, UserAgentMetadata>()

    private val metaSupported get() = WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)

    /** On the desktop-only sites: navigator.platform and touch points of a Windows PC. */
    private const val DESKTOP_JS = """
        (function(){
          try {
            var N = Navigator.prototype;
            Object.defineProperty(N, 'platform', {get: function(){ return 'Win32'; }, configurable: true});
            Object.defineProperty(N, 'maxTouchPoints', {get: function(){ return 0; }, configurable: true});
          } catch (e) {}
        })();
    """

    /** Call once per WebView that can open streaming sites. */
    fun setup(view: WebView) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
        val rules = DESKTOP_HOSTS.flatMap { listOf("https://$it", "https://*.$it") }.toSet()
        WebViewCompat.addDocumentStartJavaScript(view, DESKTOP_JS, rules)
    }

    /** Set [view]'s identity: Windows desktop Chrome, or [mobileUa] (null = the WebView default). */
    fun applyUa(view: WebView, desktop: Boolean, mobileUa: String?) {
        val s = view.settings
        s.userAgentString = if (desktop) desktopUa(view.context) else mobileUa
        if (!metaSupported) return
        try {
            if (desktop) {
                if (!originalMeta.containsKey(s)) originalMeta[s] = WebSettingsCompat.getUserAgentMetadata(s)
                WebSettingsCompat.setUserAgentMetadata(s, desktopMetadata(view.context))
            } else {
                originalMeta.remove(s)?.let { WebSettingsCompat.setUserAgentMetadata(s, it) }
            }
        } catch (_: Exception) {}
    }

    private fun host(url: String?) = url?.let { Uri.parse(it).host?.lowercase() }

    /** True when [url] should load as the desktop site. */
    fun wantsDesktop(ctx: Context, url: String?): Boolean {
        if (Config.desktopWeb(ctx)) return true
        val h = host(url) ?: return false
        return DESKTOP_HOSTS.any { h == it || h.endsWith(".$it") }
    }

    /**
     * Before [view] navigates to [url]: if that page needs the other identity, switch it and
     * reload [url] with it. Returns true when it took over the navigation.
     * [mobileUa] is the phone user-agent for everything else (null = the WebView's own default).
     */
    fun switchUaFor(view: WebView, url: String, mobileUa: String?): Boolean {
        val scheme = Uri.parse(url).scheme?.lowercase()
        if (scheme != "http" && scheme != "https") return false
        val desktop = wantsDesktop(view.context, url)
        val want = if (desktop) desktopUa(view.context) else mobileUa
        val current = view.settings.userAgentString
        val defaultUa = WebSettings.getDefaultUserAgent(view.context)
        if ((want ?: defaultUa) == current) return false
        applyUa(view, desktop, mobileUa)
        view.loadUrl(url)
        return true
    }
}
