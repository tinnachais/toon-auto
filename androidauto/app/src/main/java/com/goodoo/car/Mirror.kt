package com.goodoo.car

import android.app.Activity
import android.app.ActivityOptions
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Display
import android.view.Surface
import android.widget.Toast

/**
 * Phone screen → car screen ("จอมือถือ" page on the car).
 *
 * The phone grants a MediaProjection (MirrorActivity → MirrorService); the car page hands us a
 * Surface (a TextureView on the car's Presentation). When both exist we mirror the phone's
 * display into that Surface. The system keeps the phone's aspect ratio (black bars).
 * Android 14+: a MediaProjection may create only ONE VirtualDisplay, so when the car page goes
 * away we just detach the Surface and re-attach it later instead of creating a new display.
 * View only: touches on the car are not sent to the phone.
 */
object Mirror {
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var surface: Surface? = null
    private var width = 0
    private var height = 0
    private var dpi = 160
    private val main = Handler(Looper.getMainLooper())
    private val listeners = mutableSetOf<() -> Unit>()

    val active: Boolean get() = projection != null

    fun addListener(l: () -> Unit) { listeners += l }
    fun removeListener(l: () -> Unit) { listeners -= l }
    private fun changed() = main.post { listeners.toList().forEach { it() } }

    @Synchronized fun start(p: MediaProjection) {
        if (projection != null && projection !== p) stop()
        projection = p
        connect()
        changed()
    }

    /** Ends mirroring (from the app, the notification, or the car). */
    @Synchronized fun stop() {
        val p = projection
        projection = null
        display?.release(); display = null
        try { p?.stop() } catch (_: Exception) {}
        changed()
    }

    /** The system ended the projection (user tapped "stop sharing", screen locked, …). */
    @Synchronized fun onProjectionStopped(p: MediaProjection) {
        if (projection !== p) return
        projection = null
        display?.release(); display = null
        changed()
    }

    @Synchronized fun attach(s: Surface, w: Int, h: Int, densityDpi: Int) {
        surface = s; width = w.coerceAtLeast(1); height = h.coerceAtLeast(1); dpi = densityDpi.coerceAtLeast(1)
        connect()
    }

    @Synchronized fun detach(s: Surface) {
        if (surface !== s) return
        surface = null
        display?.surface = null
    }

    private fun connect() {
        val p = projection ?: return
        val s = surface ?: return
        val d = display
        if (d == null) {
            display = try {
                p.createVirtualDisplay("GooDooMirror", width, height, dpi,
                    DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, s, null, null)
            } catch (_: Exception) { null }
        } else {
            d.resize(width, height, dpi)
            d.surface = s
        }
    }

    /** Opens the phone's "start screen sharing?" prompt. */
    fun requestStart(ctx: Context) {
        // The car page's context belongs to the car's virtual display; launching from it targets
        // that display and Android refuses ("Permission Denial ... launchDisplayId=N"). The
        // permission prompt must open on the phone's own screen.
        val app = ctx.applicationContext
        val opts = ActivityOptions.makeBasic().setLaunchDisplayId(Display.DEFAULT_DISPLAY)
        try {
            app.startActivity(
                Intent(app, MirrorActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                opts.toBundle()
            )
        } catch (_: Exception) { }
    }

    fun requestStop(ctx: Context) {
        stop()
        try { ctx.startService(Intent(ctx, MirrorService::class.java).setAction(MirrorService.ACTION_STOP)) } catch (_: Exception) { }
    }
}

/** Invisible activity: asks once for screen capture, then hands the grant to MirrorService. */
class MirrorActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // The "stop" button lives in a notification; ask for that permission first (Android 13+).
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), REQ_NOTIFY)
        } else askCapture()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_NOTIFY) askCapture()
    }

    private fun askCapture() {
        val mpm = getSystemService(MediaProjectionManager::class.java)
        startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_CAPTURE && resultCode == RESULT_OK && data != null) {
            startForegroundService(Intent(this, MirrorService::class.java)
                .putExtra(MirrorService.EXTRA_CODE, resultCode)
                .putExtra(MirrorService.EXTRA_DATA, data))
            Toast.makeText(this, "สะท้อนจอขึ้นรถแล้ว · เปิดหน้า \"จอมือถือ\" บนจอรถ", Toast.LENGTH_LONG).show()
        }
        finish()
    }

    companion object {
        private const val REQ_NOTIFY = 201
        private const val REQ_CAPTURE = 202
    }
}

/** Foreground service that owns the MediaProjection while mirroring (required since Android 10/14). */
class MirrorService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) { Mirror.stop(); finish(); return START_NOT_STICKY }
        val code = intent?.getIntExtra(EXTRA_CODE, 0) ?: 0
        val data: Intent? = if (Build.VERSION.SDK_INT >= 33) intent?.getParcelableExtra(EXTRA_DATA, Intent::class.java)
            else @Suppress("DEPRECATION") intent?.getParcelableExtra(EXTRA_DATA)
        if (data == null) { finish(); return START_NOT_STICKY }

        // Must be in the foreground (type mediaProjection) before getMediaProjection().
        startForeground(NOTE_ID, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        val p = try { getSystemService(MediaProjectionManager::class.java).getMediaProjection(code, data) } catch (_: Exception) { null }
        if (p == null) { finish(); return START_NOT_STICKY }
        p.registerCallback(object : MediaProjection.Callback() {
            override fun onStop() { Mirror.onProjectionStopped(p); finish() }
        }, Handler(Looper.getMainLooper()))
        Mirror.start(p)
        return START_NOT_STICKY
    }

    override fun onDestroy() { Mirror.stop(); super.onDestroy() }

    private fun finish() { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf() }

    private fun notification(): Notification {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "สะท้อนจอขึ้นรถ", NotificationManager.IMPORTANCE_LOW))
        val stop = PendingIntent.getService(this, 1, Intent(this, MirrorService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val open = PendingIntent.getActivity(this, 2, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.presence_video_online)
            .setContentTitle("GooDoo กำลังสะท้อนจอขึ้นรถ")
            .setContentText("ดูเฉพาะตอนจอดรถ · แตะ หยุด เพื่อเลิกแชร์จอ")
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(Notification.Action.Builder(null, "หยุด", stop).build())
            .build()
    }

    companion object {
        const val ACTION_STOP = "com.goodoo.car.MIRROR_STOP"
        const val EXTRA_CODE = "code"
        const val EXTRA_DATA = "data"
        private const val CHANNEL = "mirror"
        private const val NOTE_ID = 42
    }
}
