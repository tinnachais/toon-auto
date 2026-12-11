# GooDoo — App Store listing kit (iPhone + CarPlay)

Everything App Store Connect asks for, ready to paste. Screenshots are in `store/ios/`.
App Store Connect → Apps → GooDoo → iOS App 1.0 (Prepare for Submission).

## ⚠️ Do these before submitting

| # | What | Why |
|---|---|---|
| 1 | ~~Add Sign in with Apple next to LINE~~ **Done** in build 10 (needs the server deployed) | Guideline 4.8: an app with a social login (LINE) must also offer an equivalent private login. |
| 2 | ~~Demo account~~ Not needed: reviewers can use Sign in with Apple, which skips the SMS OTP | Reviewers can't receive our SMS (guideline 2.1). |
| 3 | Keep the PromptPay / Stripe donate UI hidden in the iOS app (it already is: `IN_NATIVE_APP` in `js/app.js`) | Guideline 3.1.1: tips to the developer inside the app must use In-App Purchase. |
| 4 | Don't put Netflix / Disney+ / YouTube … names or logos in screenshots or text | Guideline 5.2.1 (third-party trademarks). The text below avoids them. Screenshot 2 shows the service tiles: if Apple objects, drop it. |

## App information

| Field | Value |
|---|---|
| Name (≤ 30) | GooDoo กูดู |
| Subtitle, Thai (≤ 30) | วิทยุ ทีวี สตรีมมิ่ง บนจอรถ |
| Subtitle, English (≤ 30) | Radio, TV & streaming in car |
| Bundle ID | tv.goodoo.app |
| SKU | goodoo-ios |
| Primary language | Thai |
| Primary category | Entertainment |
| Secondary category | Music |
| Price | Free |
| Content rights | Does not contain, show or access third-party content **that we own**; answer "Yes, it accesses third-party content" and confirm the user signs in with their own accounts |
| Copyright | 2026 GooDoo |
| Support URL | https://goodoo.tv |
| Marketing URL | https://goodoo.tv |
| Privacy Policy URL | https://goodoo.tv/privacy (already covers iPhone and CarPlay) |

## Promotional text (≤ 170, can change any time without review)

ไทย:
> ฟังวิทยุไทยกว่า 60 สถานีบนจอรถด้วย CarPlay เปิดบริการสตรีมมิ่งของคุณ และดูทีวีออนไลน์ตอนจอดรถ ใช้ฟรีทุกฟีเจอร์

English:
> 60+ Thai radio stations on your car screen with CarPlay, your streaming services and online TV for when you're parked. Every feature is free.

## Description (≤ 4000)

ไทย:

GooDoo (กูดู) รวมวิทยุไทย ทีวีออนไลน์ และบริการสตรีมมิ่งที่คุณใช้ ไว้ในแอปเดียว ออกแบบมาให้ใช้ในรถ ปุ่มใหญ่ ตัวอักษรชัด แตะง่าย

ฟังในรถ
• วิทยุไทยกว่า 60 สถานี และวิทยุต่างประเทศ
• ใช้กับ CarPlay: เลือกสถานีจากจอรถได้เลย ไม่ต้องหยิบมือถือ
• แท็บ "ล่าสุด" และ "โปรด" บนจอรถ กดดาวเพื่อเก็บสถานีที่ชอบ
• ต่อรถแล้วเล่นสถานีที่ฟังค้างไว้ต่อให้เอง
• เพิ่มสถานีเอง และฟังพอดแคสต์จากลิงก์ RSS

นำทาง
• ค้นหาปลายทาง แล้วให้ GooDoo บอกทางทีละจุด
• เสียงบอกทางภาษาไทยและอังกฤษ บอกระยะก่อนถึงทางเลี้ยว
• ออกนอกเส้นทาง แอปหาเส้นทางใหม่ให้เอง

ดูในแอพ
• เปิดบริการสตรีมมิ่งและเว็บที่คุณใช้ ด้วยบัญชีของคุณเอง ในเบราว์เซอร์ของแอป
• ค้นหาเว็บหรือพิมพ์ลิงก์ได้จากช่องเดียว
• จัดเรียงไอคอนเองได้ กดค้างแล้วลาก

ดูในรถ (ตอนจอดรถ)
• ดูทีวีออนไลน์จากเพลย์ลิสต์ IPTV (M3U) ที่คุณมี
• หนังในรถ: เล่นไฟล์หนังในเครื่องแบบเต็มจอ ดูต่อจากที่ค้างไว้ได้

ใช้สะดวกบนรถ
• โหมดขับขี่: ซ่อนวิดีโอ เล่นเฉพาะเสียงระหว่างขับ
• ปรับขนาดตัวอักษรและปุ่มได้
• 3 ภาษา: ไทย อังกฤษ จีน

ใช้ฟรีทุกฟีเจอร์ ไม่มีโฆษณา

เพื่อความปลอดภัย โปรดดูวิดีโอเฉพาะเมื่อจอดรถ บนจอรถ CarPlay มีเฉพาะเสียง
GooDoo ไม่ได้ให้บริการเนื้อหาวิดีโอเอง บริการสตรีมมิ่งและช่องทีวีเป็นของเจ้าของแต่ละราย และ GooDoo ไม่ได้เป็นตัวแทนหรือพันธมิตรของบริการเหล่านั้น

English:

GooDoo brings Thai radio, online TV and the streaming services you already use into one app built for the car: big buttons, clear text, easy to tap.

Listen in the car
• 60+ Thai radio stations and international radio
• Works with CarPlay: pick a station right from the car screen
• Recent and Favorites tabs on the car screen; tap the star to keep a station
• Connect to the car and the station you were listening to carries on
• Add your own stations and podcasts (RSS)

Navigate
• Search for a destination and get turn-by-turn directions
• Spoken guidance in Thai and English before each turn
• Leave the route and GooDoo finds a new one

Watch in the app
• Open the streaming services and websites you use, with your own accounts, in the app's browser
• Search the web or type a link from one box
• Arrange the tiles your way: press and hold, then drag

Watch in the car (when parked)
• Online TV from your own IPTV (M3U) playlist
• Movies in the car: play movie files from your phone full screen and resume where you stopped

Made for the road
• Driving mode hides video and plays audio only while you drive
• Scale text and buttons
• Thai, English and Chinese

Every feature is free. No ads.

For your safety, watch video only when parked. On the CarPlay screen GooDoo is audio only.
GooDoo provides no video content of its own. Streaming services and TV channels belong to their owners; GooDoo is not affiliated with them.

## Keywords (≤ 100, comma separated, no spaces needed)

ไทย (92):
```
วิทยุ,วิทยุออนไลน์,วิทยุไทย,จอรถ,ในรถ,ทีวีออนไลน์,IPTV,M3U,สตรีมมิ่ง,ดูหนัง,พอดแคสต์,ฟังเพลง
```

English (83):
```
radio,thai radio,car,iptv,m3u,online tv,streaming,podcast,fm,movies,driving,station
```

No brand names (Apple rejects keywords with other companies' trademarks); "CarPlay" stays in the description only.

## Screenshots

iPhone 6.9" display (1320 × 2868), taken on the iPhone 17 Pro Max simulator. The app is iPhone only, so no iPad screenshots are needed.

| Order | File | Shows |
|---|---|---|
| 1 | `store/ios/iphone-1-listen.png` | ฟังในรถ: Thai radio stations |
| 2 | `store/ios/iphone-2-browser.png` | ดูในแอพ: streaming tiles (see ⚠️ 4) |
| 3 | `store/ios/iphone-3-watch.png` | ดูในรถ: movies and IPTV |
| 4 | `store/ios/iphone-4-settings.png` | ตั้งค่า: language, theme, desktop sites, driving mode |

App Store Connect has no CarPlay screenshot slot. A CarPlay photo can go in App Review → Attachment instead.

## App Privacy (the "nutrition label")

Tracking: **No**. Data is not used for ads and not shared with data brokers.

| Apple data type | Collected | Linked to user | Used for |
|---|---|---|---|
| Contact Info → Name | Yes (LINE display name) | Yes | App Functionality |
| Contact Info → Email Address | Yes, only if allowed in LINE | Yes | App Functionality |
| Contact Info → Phone Number | Yes (SMS OTP) | Yes | App Functionality |
| Identifiers → User ID | Yes (LINE user ID) | Yes | App Functionality |
| Usage Data → Product Interaction | Yes (tabs, services opened, channels, stations, listening time) | Yes | Analytics |
| Location | No: used on the iPhone only for directions (MapKit); never sent to the GooDoo server | — | — |
| Contacts, Photos, Financial, Health, Browsing History, Search History, Diagnostics | No | — | — |

(Same facts as the Play Store Data safety answers in `store/play-listing.md`.)

## Age rating

Answer **None / No** to every content question, except:

- **Unrestricted Web Access: Yes** (the in-app browser opens any website). This makes the rating **18+**, which fits: the app is for drivers.
- User-generated content, messaging, advertising, location sharing, dating, gambling, contests: **No**.

## App Review information

- Sign-in required: **No** (untick it): reviewers sign in with their own Apple ID through Sign in with Apple.
- Contact: your name, phone and email (only reviewers see these).
- Notes: paste the text below.

```
GooDoo is a car entertainment app for Thai drivers. It has three parts:

1. Listen (native): 60+ Thai radio stations and international radio, played
   with AVPlayer in the background, with lock-screen controls and a native
   CarPlay Audio app (com.apple.developer.carplay-audio). The CarPlay app has
   four tabs: Thai radio, International, Recent and Favorites, plus a
   favourite (star) button on the Now Playing screen. When the car reconnects,
   the station that was interrupted resumes (it does not start new audio on
   its own). CarPlay is audio only; no video is ever shown on the car screen.

2. Watch in the app: an in-app browser that opens websites and the streaming
   services the user already subscribes to, signed in with the user's own
   account. GooDoo does not host, provide or re-stream any of that content.

3. Watch when parked: plays the user's own movie files from a folder they
   pick (Files), and online TV from an IPTV (M3U) playlist URL that the user
   adds themselves. The app ships with no playlists and no channels.

Sign-in: please use "Sign in with Apple" (ลงชื่อเข้าด้วย Apple) on the first
screen; it needs no extra steps. The other option, LINE Login, also asks for a
one-time SMS code to a Thai mobile number.

Account deletion: Settings (ตั้งค่า) → "ลบบัญชีและข้อมูลของฉัน"
(Delete my account and data). It deletes the account and all its data at once,
and revokes the Sign in with Apple token.

Navigation (นำทาง tab on the phone, build 12+): destination search and driving
directions with MapKit, a turn-by-turn card and spoken prompts
(AVSpeechSynthesizer). Location is used only while that screen is open or
while guidance is running; the "location" background mode keeps spoken
guidance going when the screen locks during active guidance, and is switched
off when guidance stops. Location is not sent to our server.

There are no purchases, subscriptions or ads in the app.

To test CarPlay: connect to a CarPlay unit or use the Simulator's
I/O → External Displays → CarPlay, open GooDoo and pick a station.
The app's language can be switched to English in Settings → ภาษา → English.
```
