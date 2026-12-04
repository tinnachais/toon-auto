package com.toonauto.car

import android.content.Context

/** Simple persisted settings shared between the phone activity and the car screen. */
object Config {
    private const val PREF = "toonauto"
    private const val DEFAULT_URL = "https://tinnachais.github.io/toon-auto/"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)

    fun webUrl(ctx: Context): String =
        prefs(ctx).getString("webUrl", DEFAULT_URL) ?: DEFAULT_URL

    fun setWebUrl(ctx: Context, url: String) =
        prefs(ctx).edit().putString("webUrl", url.ifBlank { DEFAULT_URL }).apply()

    fun mediaTreeUri(ctx: Context): String? =
        prefs(ctx).getString("mediaTree", null)

    fun setMediaTreeUri(ctx: Context, uri: String) =
        prefs(ctx).edit().putString("mediaTree", uri).apply()
}
