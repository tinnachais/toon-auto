package com.toonauto.car

import android.content.Intent
import androidx.car.app.Screen
import androidx.car.app.Session

class CarSession : Session() {
    override fun onCreateScreen(intent: Intent): Screen = CarScreen(carContext)
}
