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
 * The main menu is drawn by CarPresentation down the left of the page; the template's required
 * action strip carries only "reload".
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
        // Page switching is GooDoo's own menu down the left of the page (CarPresentation), which
        // stays on screen on every page; the template's required action strip carries only reload.
        val reload = iconAction(R.drawable.ic_car_reload) { renderer.reload() }
        return NavigationTemplate.Builder()
            .setActionStrip(ActionStrip.Builder().addAction(reload).build())
            .build()
    }
}
