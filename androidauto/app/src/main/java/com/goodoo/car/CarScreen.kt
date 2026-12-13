package com.goodoo.car

import androidx.annotation.DrawableRes
import androidx.car.app.AppManager
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.CarColor
import androidx.car.app.model.CarIcon
import androidx.car.app.model.Template
import androidx.car.app.navigation.model.NavigationTemplate
import androidx.core.graphics.drawable.IconCompat

/**
 * Shows a NavigationTemplate — the only template type that grants a drawing Surface
 * on the car screen. Our WebView / media player is rendered onto that Surface via a
 * VirtualDisplay (see CarSurfaceRenderer).
 *
 * Page buttons are icons in the map action strip, a column on the right edge, so they don't
 * take a band across the top of the page. The template requires a (top) action strip as well;
 * it carries only "reload". Hosts older than Car API 2 get every button in the top strip.
 */
class CarScreen(carContext: CarContext) : Screen(carContext) {

    private val renderer = CarSurfaceRenderer(carContext)

    init {
        carContext.getCarService(AppManager::class.java).setSurfaceCallback(renderer)
        // A text box tapped in the page → Android Auto's keyboard; the result goes back into it.
        renderer.onKeyboard = { value, hint ->
            screenManager.push(KeyboardScreen(carContext, value, hint) { renderer.typeText(it) })
        }
    }

    // GooDoo red. Android Auto ignores custom colours on these buttons, so use its own red.
    private val brand = CarColor.RED

    private fun icon(@DrawableRes res: Int) =
        CarIcon.Builder(IconCompat.createWithResource(carContext, res)).setTint(brand).build()

    private fun iconAction(@DrawableRes res: Int, onClick: () -> Unit) =
        Action.Builder().setIcon(icon(res)).setOnClickListener { onClick() }.build()

    override fun onGetTemplate(): Template {
        val web = iconAction(R.drawable.ic_car_web) { renderer.showWeb() }
        val files = iconAction(R.drawable.ic_car_files) { renderer.showFiles() }
        val mirror = iconAction(R.drawable.ic_car_phone) { renderer.showMirror() }
        val reload = iconAction(R.drawable.ic_car_reload) { renderer.reload() }

        val b = NavigationTemplate.Builder()
        if (carContext.carAppApiLevel >= 2) {
            b.setMapActionStrip(
                ActionStrip.Builder().addAction(web).addAction(files).addAction(mirror).build()
            )
            b.setActionStrip(ActionStrip.Builder().addAction(reload).build())
        } else {
            b.setActionStrip(
                ActionStrip.Builder().addAction(web).addAction(files).addAction(mirror).addAction(reload).build()
            )
        }
        return b.build()
    }
}
