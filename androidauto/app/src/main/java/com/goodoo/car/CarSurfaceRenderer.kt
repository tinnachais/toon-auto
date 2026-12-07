package com.goodoo.car

import android.content.Context
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.os.SystemClock
import android.util.Log
import android.view.Display
import android.view.MotionEvent
import androidx.car.app.CarContext
import androidx.car.app.SurfaceCallback
import androidx.car.app.SurfaceContainer

/**
 * Bridges the Android Auto drawing Surface to a real Android view hierarchy.
 *
 * Technique: wrap the car Surface in a VirtualDisplay, then show a Presentation on that
 * display. The Presentation hosts a normal view tree (WebView / ExoPlayer), which the
 * system composites onto the car screen. Touch events from the car are forwarded back.
 */
class CarSurfaceRenderer(private val carContext: CarContext) : SurfaceCallback {

    private var virtualDisplay: VirtualDisplay? = null
    private var presentation: CarPresentation? = null

    override fun onSurfaceAvailable(container: SurfaceContainer) {
        val surface = container.surface ?: return
        val width = container.width.coerceAtLeast(1)
        val height = container.height.coerceAtLeast(1)
        val dpi = container.dpi.coerceAtLeast(1)

        val dm = carContext.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
        virtualDisplay = dm.createVirtualDisplay(
            "ToonAutoDisplay", width, height, dpi, surface,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_PRESENTATION
        )
        val display: Display = virtualDisplay?.display ?: return

        presentation = CarPresentation(carContext, display).also {
            try {
                it.show()
            } catch (e: Exception) {
                Log.e(TAG, "Presentation.show() failed", e)
            }
        }
    }

    override fun onSurfaceDestroyed(container: SurfaceContainer) {
        presentation?.dismiss()
        presentation = null
        virtualDisplay?.release()
        virtualDisplay = null
    }

    override fun onClick(x: Float, y: Float) {
        val root = presentation?.window?.decorView ?: return
        val t = SystemClock.uptimeMillis()
        root.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, x, y, 0))
        root.dispatchTouchEvent(MotionEvent.obtain(t, t + 60, MotionEvent.ACTION_UP, x, y, 0))
    }

    override fun onScroll(distanceX: Float, distanceY: Float) {
        presentation?.scrollContent(distanceX, distanceY)
    }

    fun showWeb() = presentation?.showWeb()
    fun showFiles() = presentation?.showFiles()
    fun showMirror() = presentation?.showMirror()
    fun reload() = presentation?.reload()

    companion object {
        private const val TAG = "ToonAuto"
    }
}
