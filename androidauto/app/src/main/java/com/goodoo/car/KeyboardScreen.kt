package com.goodoo.car

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.Row
import androidx.car.app.model.SearchTemplate
import androidx.car.app.model.Template

/**
 * Typing on the car screen. Our page is drawn on a VirtualDisplay, where Android's own keyboard
 * never appears, so a tap on a text box in the page opens this screen instead: Android Auto's
 * search bar with its own keyboard (and voice input). The text goes back into the box the user
 * tapped, followed by Enter. Android Auto hides the keyboard while the car is moving.
 */
class KeyboardScreen(
    carContext: CarContext,
    initial: String,
    private val hint: String,
    private val onDone: (String) -> Unit,
) : Screen(carContext) {

    private var text = initial
    private var done = false

    private fun finish(value: String) {
        if (done) return
        done = true
        onDone(value)
        screenManager.pop()
    }

    override fun onGetTemplate(): Template {
        val list = ItemList.Builder()
        if (text.isNotBlank()) {
            list.addItem(
                Row.Builder()
                    .setTitle("✓ ใช้: $text")
                    .setOnClickListener { finish(text) }
                    .build()
            )
        } else {
            list.setNoItemsMessage("พิมพ์หรือพูด แล้วกดค้นหาบนคีย์บอร์ด")
        }
        return SearchTemplate.Builder(object : SearchTemplate.SearchCallback {
            override fun onSearchTextChanged(searchText: String) {
                text = searchText
                invalidate()   // keep the "✓ ใช้: …" row in step with what was typed
            }

            override fun onSearchSubmitted(searchText: String) = finish(searchText)
        })
            .setHeaderAction(Action.BACK)
            .setInitialSearchText(text)
            .setSearchHint(hint.ifBlank { "พิมพ์ที่นี่" })
            .setShowKeyboardByDefault(true)
            .setItemList(list.build())
            .build()
    }
}
