package com.toonauto.car

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

/**
 * Phone-side launcher. The real UI lives on the car screen; this screen is only for setup:
 *  - set the web URL the car browser opens
 *  - grant access to a local media folder (SAF) so the car "ไฟล์" tab can list it
 */
class MainActivity : Activity() {

    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val pad = (24 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
        }

        root.addView(TextView(this).apply { text = "Toon Auto"; textSize = 28f })
        root.addView(TextView(this).apply {
            text = "แอปนี้แสดงบนจอ Android Auto ในรถ\n\n" +
                "วิธีเปิดใช้:\n" +
                "1) แอป Android Auto → แตะเวอร์ชัน 10 ครั้งเพื่อเปิด Developer settings\n" +
                "2) เปิด \"Unknown sources\"\n" +
                "3) เสียบรถ หรือรัน Desktop Head Unit (DHU)\n" +
                "4) เลือกแอป Toon Auto จากจอรถ\n\n" +
                "ตั้งค่าด้านล่าง:"
            textSize = 15f
            setPadding(0, pad, 0, pad)
        })

        val urlInput = EditText(this).apply {
            setText(Config.webUrl(this@MainActivity))
            hint = "URL เว็บที่จะเปิดบนจอรถ"
        }
        root.addView(urlInput)
        root.addView(Button(this).apply {
            text = "บันทึก URL"
            setOnClickListener {
                Config.setWebUrl(this@MainActivity, urlInput.text.toString().trim())
                toast("บันทึก URL แล้ว")
                refresh()
            }
        })

        root.addView(Button(this).apply {
            text = "เลือกโฟลเดอร์วิดีโอ/เพลง"
            setOnClickListener { pickFolder() }
        })

        status = TextView(this).apply { textSize = 14f; setPadding(0, pad, 0, 0) }
        root.addView(status)

        val scroll = ScrollView(this)
        scroll.addView(root, ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        setContentView(scroll)
        refresh()
    }

    private fun pickFolder() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or
                    Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            )
        }
        startActivityForResult(i, REQ_PICK)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_PICK && resultCode == RESULT_OK) {
            val uri = data?.data ?: return
            try {
                contentResolver.takePersistableUriPermission(
                    uri, Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: SecurityException) { /* best effort */ }
            Config.setMediaTreeUri(this, uri.toString())
            toast("เลือกโฟลเดอร์แล้ว")
            refresh()
        }
    }

    private fun refresh() {
        status.text = "เว็บ: ${Config.webUrl(this)}\n" +
            "โฟลเดอร์สื่อ: ${Config.mediaTreeUri(this) ?: "ยังไม่ได้เลือก"}"
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    companion object {
        private const val REQ_PICK = 101
    }
}
