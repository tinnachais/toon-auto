# GooDoo — iOS + CarPlay

แอป iPhone ที่เปิด GooDoo (เว็บแอป + login LINE/OTP) และมีหน้าจอ **CarPlay หมวด Audio** (วิทยุไทย + ต่างประเทศ → Now Playing)

```
ios/
├─ project.yml                 # XcodeGen spec (สร้าง .xcodeproj)
└─ GooDoo/
   ├─ App/        AppDelegate, SceneDelegate (มือถือ)
   ├─ Web/        WebViewController (WKWebView + Safari view สำหรับลิงก์บริการ)
   ├─ CarPlay/    CarPlaySceneDelegate (แท็บวิทยุ → Now Playing)
   ├─ Player/     AudioPlayer (AVPlayer + Now Playing + ปุ่มควบคุม)
   ├─ Model/      Station + RadioBrowser
   ├─ Config.swift   ← ตั้ง URL ของ backend ตรงนี้
   └─ Assets.xcassets (ไอคอนแอป 1024 แบบทึบ, สี accent)
```

## เริ่มบน Mac

```bash
git pull
brew install xcodegen
cd ios
xcodegen generate        # ได้ GooDoo.xcodeproj (ไม่ได้ commit ไว้ — สร้างใหม่ทุกครั้งหลัง pull)
open GooDoo.xcodeproj
```

1. **Signing**: Target GooDoo → Signing & Capabilities → เลือก Team (หรือใส่ `DEVELOPMENT_TEAM` ใน `project.yml`) และเปลี่ยน Bundle ID ถ้าต้องการ (`com.goodoo.app`)
2. **URL backend**: แก้ `Config.appURL` ใน `GooDoo/Config.swift` ให้ชี้ไปที่ backend ที่ deploy แล้ว (เช่น URL ของ Render หรือ `https://goodoo.tv/` เมื่อโดเมนพร้อม)
3. Run บน Simulator ได้เลย

## ทดสอบ CarPlay (Simulator)

Run แอปบน iPhone Simulator → เมนู **I/O → External Displays → CarPlay** → จะเห็นไอคอน GooDoo บนจอ CarPlay → แท็บ "วิทยุไทย" / "ต่างประเทศ" → แตะสถานี → หน้า Now Playing

## สิทธิ์ CarPlay (สำคัญ)

แอป CarPlay ต้องได้ entitlement จาก Apple ก่อนลงเครื่องจริง/ส่ง App Store:

- ขอที่ <https://developer.apple.com/contact/carplay/> → เลือกหมวด **Audio**
- ระหว่างรออนุมัติ ถ้าจะลง **iPhone จริง** ให้ลบ `com.apple.developer.carplay-audio` ออกจาก `project.yml` ชั่วคราวแล้ว `xcodegen generate` ใหม่ (ส่วนมือถือใช้ได้ปกติ แค่ไม่มี CarPlay)
- หมวด Audio อนุญาตเฉพาะเทมเพลตเสียง (รายการ/แท็บ/Now Playing) — **วิดีโอ/เบราว์เซอร์บนจอ CarPlay ไม่อยู่ในหมวดนี้** จึงทำเป็นวิทยุ/เสียงบนจอรถ ส่วนดูวิดีโอใช้บนมือถือ

## หมายเหตุ App Store

- แอปที่เป็น "เว็บห่อด้วย WebView" อย่างเดียวเสี่ยงโดนปฏิเสธ (Guideline 4.2) — ส่วน CarPlay + เครื่องเล่นเสียง native ช่วยให้มีฟีเจอร์ของแอปเอง
- ต้องมี Privacy Policy (เก็บชื่อ/รูป LINE + เบอร์มือถือ) และกรอก App Privacy ให้ตรง
