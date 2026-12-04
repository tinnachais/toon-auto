# Toon Auto — Android Auto app (foundation)

แอป **Android Auto** ที่แสดง **เบราว์เซอร์ (WebView) + เครื่องเล่นไฟล์วิดีโอ/เพลงในเครื่อง** บนจอรถ

> ⚠️ **Sideload เท่านั้น — ลง Play Store ไม่ได้** (ใช้เทคนิค nav-Surface + VirtualDisplay แบบเดียวกับ Fermata/Screen2Auto)
> ใช้ส่วนตัว / ผู้โดยสาร / จอดรถ เท่านั้น

## ทำงานยังไง

```
Android Auto host
   └─ CarWebService (CarAppService, category=NAVIGATION)
        └─ CarScreen → NavigationTemplate (ได้ Surface ของจอรถ)
             └─ CarSurfaceRenderer: Surface → VirtualDisplay → Presentation
                  └─ CarPresentation: WebView | ExoPlayer (ไฟล์ในเครื่อง)
```
- **เว็บ** = WebView โหลด URL ที่ตั้งไว้ (ดีฟอลต์คือ PWA ที่เรา deploy: `https://tinnachais.github.io/toon-auto/`)
- **ไฟล์** = ลิสต์ไฟล์จากโฟลเดอร์ที่เลือกบนมือถือ (SAF) แตะเพื่อเล่นด้วย ExoPlayer (TextureView → ไม่จอดำ)
- touch จากจอรถถูกส่งกลับเข้า view ผ่าน `SurfaceCallback.onClick/onScroll`

## Build

**วิธีที่ง่ายสุด — Android Studio**
1. เปิดโฟลเดอร์ `androidauto/` ใน Android Studio (Hedgehog ขึ้นไป)
2. รอ Gradle sync (โหลด AGP, car-app, media3 อัตโนมัติ)
3. เสียบมือถือ (USB debugging) → กด **Run** ▶ ติดตั้งลงเครื่อง

**หรือ command line** (มี Gradle wrapper ให้แล้ว)
```powershell
cd androidauto
.\gradlew.bat :app:assembleDebug
```
ได้ APK ที่ `app/build/outputs/apk/debug/app-debug.apk`

ติดตั้ง:
```powershell
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

## เปิดใช้งานบน Android Auto

1. เปิดแอป **Android Auto** บนมือถือ → Settings → แตะ **Version** ~10 ครั้ง → เปิด **Developer settings**
2. ในเมนู ⋮ → **Developer settings** → เปิด **Unknown sources**
3. เปิดแอป **Toon Auto** บนมือถือ → เลือกโฟลเดอร์สื่อ / ตั้ง URL
4. เสียบรถที่รองรับ Android Auto **หรือ** รัน **Desktop Head Unit (DHU)**:
   ```powershell
   # ติดตั้ง DHU ผ่าน Android Studio → SDK Manager → SDK Tools → "Android Auto Desktop Head Unit emulator"
   adb forward tcp:5277 tcp:5277
   # แล้วรัน desktop-head-unit.exe ใน <SDK>\extras\google\auto\
   ```
5. ในจอ AA/DHU → เมนูแอป → เลือก **Toon Auto** (อยู่ในกลุ่มแอปนำทาง เพราะใช้ category NAVIGATION)

## ข้อจำกัดที่รู้ไว้

- 🟥 **วิดีโอในเว็บ (YouTube/DRM)** อาจ **จอดำ** บนบางหัวรถ เพราะ WebView ใช้ hardware overlay ที่ไม่ composite ลง VirtualDisplay — ส่วน **ไฟล์ในเครื่อง** เล่นผ่าน ExoPlayer+TextureView จึงแสดงได้ปกติ
- การพิมพ์บนจอรถทำไม่ได้สะดวก → ตั้ง URL จากมือถือ, ใช้ปุ่ม/ไทล์บนเว็บแทน
- touch forwarding เป็นแบบ tap/scroll พื้นฐาน (ไม่มี multi-touch)
- บาง head unit/Android รุ่นใหม่อาจไม่ส่ง Surface ให้ ต้องปรับจูนตามเครื่อง

## ต่อยอด (ฟีเจอร์ทดลอง ยังไม่รวมในฐานนี้)

- เปิดแอปอื่นขึ้นจอรถ: `ActivityOptions.setLaunchDisplayId(virtualDisplay.display.displayId)` (ต้องยิง `WRITE_SECURE_SETTINGS` ผ่าน ADB, Android 12+ มักบล็อก)
- มิเรอร์หน้าจอเต็ม: MediaProjection + AccessibilityService ส่ง touch
