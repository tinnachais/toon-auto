# GooDoo — iOS + CarPlay

แอป iPhone ที่เปิด GooDoo (เว็บแอป + login LINE/OTP) และมีหน้าจอ **CarPlay หมวด Audio** (วิทยุไทย + ต่างประเทศ → Now Playing)

```
ios/
├─ project.yml                 # XcodeGen spec (สร้าง .xcodeproj)
└─ GooDoo/
   ├─ App/        AppDelegate, SceneDelegate (มือถือ)
   ├─ Web/        WebViewController (WKWebView + Safari view สำหรับลิงก์บริการ)
   │              NativeBridge (window.GooDooNative ให้เว็บ เหมือนแอป Android: เวอร์ชันแอป, หนังในรถ)
   ├─ Media/      LocalMedia (โฟลเดอร์หนังที่เลือก) + MoviePlayerViewController (เล่นเต็มจอ จำตำแหน่ง)
   ├─ CarPlay/    CarPlaySceneDelegate (แท็บวิทยุ → Now Playing)
   ├─ Player/     AudioPlayer (AVPlayer + Now Playing + ปุ่มควบคุม)
   ├─ Model/      Station + RadioBrowser
   ├─ Config.swift   ← ตั้ง URL ของ backend ตรงนี้
   ├─ PrivacyInfo.xcprivacy (privacy manifest: UserDefaults)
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

1. **Signing**: Target GooDoo → Signing & Capabilities → เลือก Team (หรือใส่ `DEVELOPMENT_TEAM` ใน `project.yml`) Bundle ID คือ `tv.goodoo.app` (`com.goodoo.app` ถูกนักพัฒนาอื่นจองไว้แล้ว)
2. **URL backend**: แก้ `Config.appURL` ใน `GooDoo/Config.swift` ให้ชี้ไปที่ backend ที่ deploy แล้ว (เช่น URL ของ Render หรือ `https://goodoo.tv/` เมื่อโดเมนพร้อม)
3. Run บน Simulator ได้เลย

## ทดสอบ CarPlay (Simulator)

Run แอปบน iPhone Simulator → เมนู **I/O → External Displays → CarPlay** → จะเห็นไอคอน GooDoo บนจอ CarPlay → แท็บ "วิทยุไทย" / "ต่างประเทศ" → แตะสถานี → หน้า Now Playing

## สิทธิ์ CarPlay (สำคัญ)

แอป CarPlay ต้องได้ entitlement จาก Apple ก่อนลงเครื่องจริง/ส่ง App Store:

- ขอที่ <https://developer.apple.com/contact/carplay/> → เลือกหมวด **Audio**
- **ทีม 3A6U29Y482 ได้รับอนุมัติแล้ว (ธ.ค. 2026)** และเปิด **CarPlay Audio App** ไว้ที่ App ID `tv.goodoo.app` แล้ว (Identifiers → Additional Capabilities) — อย่าติ๊ก CarPlay Video คู่กัน แอปเดียวใช้ทั้งสองแบบไม่ได้
- ถ้า build ขึ้น `Entitlement com.apple.developer.carplay-audio not found` แปลว่า App ID ไม่ได้เปิด Audio ไว้ หรือ Xcode ใช้โปรไฟล์เก่าที่แคชไว้ใน `~/Library/Developer/Xcode/UserData/Provisioning Profiles/` (ลบแล้ว build ใหม่ด้วย `-allowProvisioningUpdates`)
- หมวด Audio อนุญาตเฉพาะเทมเพลตเสียง (รายการ/แท็บ/Now Playing) — **วิดีโอ/เบราว์เซอร์บนจอ CarPlay ไม่อยู่ในหมวดนี้** จึงทำเป็นวิทยุ/เสียงบนจอรถ ส่วนดูวิดีโอใช้บนมือถือ

## หมายเหตุ App Store

- แอปที่เป็น "เว็บห่อด้วย WebView" อย่างเดียวเสี่ยงโดนปฏิเสธ (Guideline 4.2) — ส่วน CarPlay + เครื่องเล่นเสียง native ช่วยให้มีฟีเจอร์ของแอปเอง
- ต้องมี Privacy Policy (เก็บชื่อ/รูป LINE + เบอร์มือถือ) และกรอก App Privacy ให้ตรง

## ฟีเจอร์ที่ตรงกับแอป Android

เว็บ (`js/app.js`) เรียก `window.GooDooNative` แบบเดียวกันทั้งสองแพลตฟอร์ม — iOS ฉีด object นี้ก่อนหน้าเว็บโหลด (`NativeBridge.swift`) เฉพาะหน้า goodoo.tv:

| ฟังก์ชัน | ทำอะไร |
|---|---|
| `platform()` / `appVersion()` | บรรทัดเวอร์ชันท้ายหน้าตั้งค่า เช่น "iOS 1.0.0 (2)" |
| `pickMediaFolder()` | เปิดตัวเลือกโฟลเดอร์ของ Files (เก็บเป็น security-scoped bookmark) |
| `hasMediaFolder()` / `listMovies()` | รายการ "หนังในรถ" (โฟลเดอร์ + ซับโฟลเดอร์ 1 ชั้น) |
| `playMovie(uri, title)` | เล่นเต็มจอ จำตำแหน่งที่หยุดไว้ (เล่นได้เฉพาะไฟล์ในโฟลเดอร์ที่เลือก) |

ทดสอบ bridge กับหน้าเว็บในเครื่อง (Debug build เท่านั้น): ส่ง launch argument `-GooDooURL http://localhost:8765/page.html`

## ขึ้น TestFlight

เพิ่มเลข build ทุกครั้งที่อัปโหลด (build ล่าสุดที่อัปโหลดคือเลขใน `CURRENT_PROJECT_VERSION` ของ `project.yml`):

```bash
cd ios && xcodegen generate
xcodebuild -project GooDoo.xcodeproj -scheme GooDoo -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/GooDoo.xcarchive \
  -allowProvisioningUpdates CURRENT_PROJECT_VERSION=<เลข build ถัดไป> archive
xcodebuild -exportArchive -archivePath build/GooDoo.xcarchive -exportPath build/export \
  -exportOptionsPlist ExportOptions.plist -allowProvisioningUpdates
```

`ExportOptions.plist` ตั้ง `destination: upload` ไว้แล้ว — คำสั่งที่สองอัปโหลดขึ้น App Store Connect เลย (ใช้บัญชีที่ล็อกอินใน Xcode)
