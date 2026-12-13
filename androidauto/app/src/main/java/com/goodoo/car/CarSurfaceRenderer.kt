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
        // Render the car page at a higher density than the car reports, so the phone-sized web UI
        // comes out ~640 dp wide and reads from the driver's seat. Drawing natively at that density
        // keeps text sharp (scaling a finished view afterwards made it blurry).
        val carDpi = container.dpi.coerceAtLeast(1)
        val dpWidth = width / (carDpi / 160f)
        val dpi = (carDpi * (dpWidth / 640f).coerceIn(1f, 1.6f)).toInt()

        val dm = carContext.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
        virtualDisplay = dm.createVirtualDisplay(
            "ToonAutoDisplay", width, height, dpi, surface,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_PRESENTATION
        )
        val display: Display = virtualDisplay?.display ?: return

        presentation = CarPresentation(carContext, display) { value, hint -> onKeyboard?.invoke(value, hint) }.also {
            visibleArea?.let { r -> it.setVisibleArea(r) }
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

    private var visibleArea: android.graphics.Rect? = null

    /** The part of the car screen not covered by Android Auto's cards and buttons. */
    override fun onVisibleAreaChanged(visibleArea: android.graphics.Rect) {
        this.visibleArea = android.graphics.Rect(visibleArea)
        presentation?.run { setVisibleArea(visibleArea); redraw() }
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

    // Action-strip buttons: switch the page, then make sure the car gets the new frame.
    fun showWeb() = presentation?.run { showWeb(); redraw() }
    fun showFiles() = presentation?.run { showFiles(); redraw() }
    fun showMirror() = presentation?.run { showMirror(); redraw() }
    fun reload() = presentation?.run { reload(); redraw() }

    /** Called when a text box in the page is tapped: (current text, hint). */
    var onKeyboard: ((String, String) -> Unit)? = null
    /** Puts text typed on Android Auto's keyboard into that text box and presses Enter. */
    fun typeText(text: String) = presentation?.run { typeText(text); redraw() }

    companion object {
        private const val TAG = "ToonAuto"
    }
}
