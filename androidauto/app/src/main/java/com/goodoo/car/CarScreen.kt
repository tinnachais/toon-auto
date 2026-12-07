package com.goodoo.car

import androidx.car.app.AppManager
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.Template
import androidx.car.app.navigation.model.NavigationTemplate

/**
 * Shows a NavigationTemplate — the only template type that grants a drawing Surface
 * on the car screen. Our WebView / media player is rendered onto that Surface via a
 * VirtualDisplay (see CarSurfaceRenderer). The action strip gives tap controls that
 * work with the car's rotary/touch input.
 */
class CarScreen(carContext: CarContext) : Screen(carContext) {

    private val renderer = CarSurfaceRenderer(carContext)

    init {
        carContext.getCarService(AppManager::class.java).setSurfaceCallback(renderer)
    }

    override fun onGetTemplate(): Template {
        val web = Action.Builder()
            .setTitle("เว็บ")
            .setOnClickListener { renderer.showWeb() }
            .build()

        val files = Action.Builder()
            .setTitle("ไฟล์")
            .setOnClickListener { renderer.showFiles() }
            .build()

        val mirror = Action.Builder()
            .setTitle("จอมือถือ")
            .setOnClickListener { renderer.showMirror() }
            .build()

        val reload = Action.Builder()
            .setTitle("⟳")
            .setOnClickListener { renderer.reload() }
            .build()

        val strip = ActionStrip.Builder()
            .addAction(web)
            .addAction(files)
            .addAction(mirror)
            .addAction(reload)
            .build()

        return NavigationTemplate.Builder()
            .setActionStrip(strip)
            .build()
    }
}
