package com.goodoo.car

import android.content.Context

/** Settings shared between the phone activity and the car screen. The web URL is LOCKED. */
object Config {
    private const val PREF = "toonauto"

    /** Locked web URL — the app always opens this, no in-app configuration.
     *  /app = the GooDoo web app behind LINE login + mobile OTP. */
    const val WEB_URL = "https://goodoo.tv/app"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)

    fun webUrl(@Suppress("UNUSED_PARAMETER") ctx: Context): String = WEB_URL

    fun mediaTreeUri(ctx: Context): String? =
        prefs(ctx).getString("mediaTree", null)

    fun setMediaTreeUri(ctx: Context, uri: String) =
        prefs(ctx).edit().putString("mediaTree", uri).apply()
}
