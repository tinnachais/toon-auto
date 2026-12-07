package com.goodoo.car

import android.app.PendingIntent
import android.content.Intent
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.LibraryResult
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession
import com.google.common.collect.ImmutableList
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import com.google.common.util.concurrent.SettableFuture
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Radio for the car screen as an Android Auto MEDIA app (Thai + international stations).
 *
 * Android Auto lists sideloaded MEDIA apps once its developer "Unknown sources" switch is on,
 * but it does not admit sideloaded Car App Library (template) apps such as [CarWebService]:
 * those must be installed from Google Play. This service is what lets GooDoo show up in the
 * car when the APK comes from goodoo.tv. Same station sources as the iOS CarPlay app.
 */
class RadioService : MediaLibraryService() {

    private var session: MediaLibrarySession? = null
    private val io = Executors.newSingleThreadExecutor()
    @Volatile private var thai: List<MediaItem>? = null

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(C.USAGE_MEDIA)
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .build(),
                /* handleAudioFocus = */ true
            )
            .setHandleAudioBecomingNoisy(true)
            .build()
        val openApp = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        session = MediaLibrarySession.Builder(this, player, Callback())
            .setSessionActivity(openApp)
            .build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? = session

    override fun onDestroy() {
        session?.run {
            player.release()
            release()
        }
        session = null
        io.shutdown()
        super.onDestroy()
    }

    private inner class Callback : MediaLibrarySession.Callback {

        override fun onGetLibraryRoot(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<MediaItem>> =
            Futures.immediateFuture(LibraryResult.ofItem(folder(ROOT, "GooDoo"), params))

        override fun onGetChildren(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            parentId: String,
            page: Int,
            pageSize: Int,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> = when (parentId) {
            ROOT -> Futures.immediateFuture(
                LibraryResult.ofItemList(listOf(folder(THAI, "วิทยุไทย"), folder(INTL, "ต่างประเทศ")), params)
            )
            INTL -> Futures.immediateFuture(LibraryResult.ofItemList(INTL_STATIONS, params))
            THAI -> onIo { LibraryResult.ofItemList(thaiStations(), params) }
            else -> Futures.immediateFuture(LibraryResult.ofItemList(emptyList(), params))
        }

        override fun onGetItem(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            mediaId: String
        ): ListenableFuture<LibraryResult<MediaItem>> = onIo {
            findStation(mediaId)?.let { LibraryResult.ofItem(it, null) }
                ?: LibraryResult.ofError(LibraryResult.RESULT_ERROR_BAD_VALUE)
        }

        // Controllers such as Android Auto send items that carry only a mediaId; attach the stream URI.
        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>
        ): ListenableFuture<MutableList<MediaItem>> = onIo {
            mediaItems.mapNotNull { item ->
                findStation(item.mediaId) ?: item.takeIf { it.localConfiguration != null }
            }.toMutableList()
        }
    }

    private fun <T> onIo(block: () -> T): ListenableFuture<T> {
        val result = SettableFuture.create<T>()
        io.execute {
            try {
                result.set(block())
            } catch (t: Throwable) {
                result.setException(t)
            }
        }
        return result
    }

    private fun findStation(id: String): MediaItem? =
        INTL_STATIONS.firstOrNull { it.mediaId == id }
            ?: if (id.startsWith("th:")) thaiStations().firstOrNull { it.mediaId == id } else null

    /** Thai stations from radio-browser.info (public, no key); cached after the first good load. */
    private fun thaiStations(): List<MediaItem> {
        thai?.let { return it }
        val loaded = try {
            val url = URL(
                "https://de1.api.radio-browser.info/json/stations/search" +
                    "?countrycode=TH&hidebroken=true&order=votes&reverse=true&limit=60"
            )
            val conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 10_000
                readTimeout = 10_000
                setRequestProperty("User-Agent", "GooDoo/1.3")
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            conn.disconnect()
            val arr = JSONArray(body)
            val seen = HashSet<String>()
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.getJSONObject(i)
                val name = o.optString("name").trim()
                val stream = o.optString("url_resolved").ifBlank { o.optString("url") }
                val uuid = o.optString("stationuuid")
                if (name.isEmpty() || stream.isBlank() || uuid.isBlank() || !seen.add(name)) return@mapNotNull null
                val tags = o.optString("tags").split(",").map { it.trim() }.filter { it.isNotEmpty() }.take(2)
                station("th:$uuid", name, stream, tags.joinToString(" · ").ifEmpty { null })
            }
        } catch (_: Exception) {
            emptyList()
        }
        if (loaded.isNotEmpty()) thai = loaded
        return loaded
    }

    companion object {
        private const val ROOT = "root"
        private const val THAI = "thai"
        private const val INTL = "intl"

        private fun folder(id: String, title: String): MediaItem =
            MediaItem.Builder()
                .setMediaId(id)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle(title)
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_RADIO_STATIONS)
                        .build()
                )
                .build()

        private fun station(id: String, name: String, url: String, subtitle: String?): MediaItem =
            MediaItem.Builder()
                .setMediaId(id)
                .setUri(url)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle(name)
                        .setArtist(subtitle ?: "GooDoo")
                        .setIsBrowsable(false)
                        .setIsPlayable(true)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_RADIO_STATION)
                        .build()
                )
                .build()

        private val INTL_STATIONS: List<MediaItem> = listOf(
            station("intl:groovesalad", "SomaFM Groove Salad", "https://ice1.somafm.com/groovesalad-128-mp3", "Ambient · Downtempo"),
            station("intl:dronezone", "SomaFM Drone Zone", "https://ice1.somafm.com/dronezone-128-mp3", "Ambient"),
            station("intl:lush", "SomaFM Lush", "https://ice1.somafm.com/lush-128-mp3", "Vocal · Chill"),
            station("intl:secretagent", "SomaFM Secret Agent", "https://ice1.somafm.com/secretagent-128-mp3", "Lounge"),
            station("intl:indiepop", "SomaFM Indie Pop Rocks", "https://ice1.somafm.com/indiepop-128-mp3", "Indie"),
        )
    }
}
