package com.toonauto.car

import androidx.car.app.CarAppService
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

/**
 * Entry point the Android Auto host binds to.
 * NOTE: ALLOW_ALL_HOSTS is fine for sideloaded/dev use. For any distribution you would
 * restrict this to the known Android Auto host signatures.
 */
class CarWebService : CarAppService() {

    override fun createHostValidator(): HostValidator =
        HostValidator.ALLOW_ALL_HOSTS_VALIDATOR

    override fun onCreateSession(): Session = CarSession()
}
