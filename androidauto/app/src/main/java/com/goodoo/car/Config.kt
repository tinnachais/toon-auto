package com.goodoo.car

import android.content.Context

/** Settings shared between the phone activity and the car screen. The web URL is LOCKED. */
object Config {
    private const val PREF = "toonauto"

    /** Locked web URL — the app always opens this, no in-app configuration.
     *  /app = the GooDoo web app behind LINE login + mobile OTP. */
    const val WEB_URL = "https://goodoo.tv/app"
    /** The car screen's page: same app, compact layout for the short, wide car display. */
    const val CAR_URL = "$WEB_URL?car=1"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)

    fun webUrl(@Suppress("UNUSED_PARAMETER") ctx: Context): String = WEB_URL

    fun mediaTreeUri(ctx: Context): String? =
        prefs(ctx).getString("mediaTree", null)

    fun setMediaTreeUri(ctx: Context, uri: String) =
        prefs(ctx).edit().putString("mediaTree", uri).apply()

    /** ตั้งค่า → เปิดเว็บแบบเดสก์ท็อป: sites in the in-app browser get the computer version. */
    fun desktopWeb(ctx: Context): Boolean = prefs(ctx).getBoolean("desktopWeb", false)

    fun setDesktopWeb(ctx: Context, on: Boolean) =
        prefs(ctx).edit().putBoolean("desktopWeb", on).apply()
}
