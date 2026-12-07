# GooDoo — Google Play listing kit

Everything Play Console asks for, ready to paste. Images are in this folder.

## App details

| Field | Value |
|---|---|
| App name | GooDoo กูดู |
| Package | `com.goodoo.car` |
| Default language | ไทย (th-TH) |
| App or game | App |
| Free or paid | Free |
| Category | Auto & Vehicles (ยานยนต์) |
| Contact email | cityparking.developer@gmail.com |
| Website | https://goodoo.tv |
| Privacy policy | https://goodoo.tv/privacy |
| Account deletion URL | https://goodoo.tv/delete-account |

## Short description (≤ 80 characters)

ไทย:
> ดูทีวี ฟังวิทยุ เปิดสตรีมมิ่ง บนจอรถ Android Auto ใช้ฟรีทุกฟีเจอร์

English:
> Watch TV, listen to radio and open streaming apps on your car screen. Free.

## Full description (≤ 4000 characters)

ไทย:

GooDoo (กูดู) รวมบริการสตรีมมิ่งที่คุณใช้ ทีวีออนไลน์ และวิทยุไทยไว้ในแอปเดียว ออกแบบมาให้ใช้บนจอรถ ปุ่มใหญ่ ตัวอักษรชัด แตะง่าย

ดูในแอพ
• เปิด YouTube, Netflix, Disney+, Prime Video และบริการอื่นๆ ด้วยบัญชีของคุณเอง
• ค้นหาเว็บหรือพิมพ์ลิงก์ได้จากช่องเดียว
• จัดเรียงไอคอนเองได้ กดค้างแล้วลาก

ดูในรถ
• ดูทีวีออนไลน์จากเพลย์ลิสต์ IPTV (M3U) ที่คุณมี
• หนังในรถ: เล่นไฟล์หนังในมือถือแบบเต็มจอ ดูต่อจากที่ค้างไว้ได้

ฟังในรถ
• วิทยุไทยกว่า 60 สถานี และวิทยุต่างประเทศ
• บน Android Auto เลือกสถานีจากจอรถได้เลย
• เพิ่มสถานีเอง และฟังพอดแคสต์จากลิงก์ RSS

ใช้สะดวกบนรถ
• โหมดขับขี่: ซ่อนวิดีโอ เล่นเฉพาะเสียงระหว่างขับ
• ปรับขนาดตัวอักษรและปุ่มให้พอดีจอรถ
• 3 ภาษา: ไทย อังกฤษ จีน

ใช้ฟรีทุกฟีเจอร์ ไม่มีแพ็กเกจ ถ้าชอบ สนับสนุนค่าเซิร์ฟเวอร์ผ่าน QR พร้อมเพย์ได้ตามสะดวก

เพื่อความปลอดภัย โปรดดูวิดีโอเฉพาะเมื่อจอดรถ
บริการสตรีมมิ่งแต่ละเจ้าเป็นของเจ้าของบริการนั้น GooDoo ไม่ได้เป็นตัวแทนหรือพันธมิตรของบริการเหล่านั้น

English:

GooDoo brings the streaming services you already use, online TV and Thai radio into one app built for the car screen: big buttons, clear text, easy to tap.

Watch in app
• Open YouTube, Netflix, Disney+, Prime Video and more with your own accounts
• Search the web or type a link from one box
• Arrange the tiles your way: press and hold, then drag

Watch in car
• Online TV from your own IPTV (M3U) playlist
• Movies in the car: play movie files from your phone full screen and resume where you stopped

Listen in car
• 60+ Thai radio stations and international radio
• On Android Auto, pick a station right from the car screen
• Add your own stations and podcasts (RSS)

Made for the road
• Driving mode hides video and plays audio only while you drive
• Scale text and buttons to fit your car screen
• Thai, English and Chinese

Every feature is free. If you like GooDoo, you can chip in for the servers with a PromptPay QR.

For your safety, watch video only when parked.
Streaming services belong to their owners; GooDoo is not affiliated with them.

## Graphics

| Asset | File | Size |
|---|---|---|
| App icon | `brand/goodoo-icon-512.png` | 512 × 512 |
| Feature graphic | `store/feature-graphic.png` | 1024 × 500 |
| Phone screenshots | `store/screen-*.png` | 1080 × 1920 |

## Data safety (answers)

Does the app collect or share user data? **Yes, collects. Does not share** (LINE and the SMS provider act as processors).
Is data encrypted in transit? **Yes** (HTTPS).
Can users request deletion? **Yes**: in the app (Settings → ลบบัญชีและข้อมูลของฉัน) and https://goodoo.tv/delete-account

| Data type | Collected | Purpose | Optional? |
|---|---|---|---|
| Personal info → Name | Yes (LINE display name) | Account management | Required |
| Personal info → Email address | Yes, only if allowed in LINE | Account management | Optional |
| Personal info → User IDs | Yes (LINE user ID) | Account management | Required |
| Personal info → Phone number | Yes (OTP verification) | Account management, fraud prevention | Required |
| Photos → Profile picture? | No (only the LINE picture URL is shown) | — | — |
| App activity → App interactions | Yes (tabs, services opened) | Analytics | Required |
| App activity → Other actions | Yes (TV channels, videos, stations, podcasts played, listening time) | Analytics | Required |
| Device or other IDs | No | — | — |
| Location | No | — | — |
| Financial info | No (PromptPay transfers go straight to the bank) | — | — |

Processed ephemerally? No. Data is not used for advertising.

## App content

- **Ads**: No ads.
- **App access**: sign-in required. Give reviewers a test LINE account, or explain that LINE login + SMS OTP is required (Play may ask for a test account).
- **Content rating**: answer the questionnaire as a media/utility app with no user-generated content shown to others; no violence, gambling or sexual content in the app itself. Note that it opens third-party websites.
- **Target audience**: 18+ (drivers).
- **News app**: No.
- **Government app**: No.

## Android Auto

1. Advanced settings → **Form factors** → Add form factor → **Android Auto**, accept the terms.
2. For **Internal testing** there is no Android Auto review; for production, the web/video screen on the car display does not meet the Android Auto quality guidelines (only media/audio is allowed), so production should ship the radio (media) part only.
