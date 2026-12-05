# GooDoo backend

เซิร์ฟเวอร์ตัวเดียวทำ 3 อย่าง:

- **เสิร์ฟแอป GooDoo** (ไฟล์เว็บจาก root ของ repo) แบบต้อง login
- **API**: LINE Login → JWT cookie, ยืนยันเบอร์ด้วย SMS OTP, เก็บการใช้งานรายคน, ประกาศจาก admin
- **แดชบอร์ด `/admin`** (บัญชีผู้ดูแลแยกจาก LINE: username/password + บทบาท/สิทธิ์ RBAC): ภาพรวม, ผู้ใช้รายคน, ส่งประกาศ, จัดการผู้ดูแล/บทบาท, บันทึกการทำงาน

Node ≥ 22 · Express · SQLite (`node:sqlite` ในตัว ไม่ต้องลงฐานข้อมูลแยก)

## รันในเครื่อง

```bash
cd server
cp .env.example .env      # DEV_LOGIN=1, SMS_PROVIDER=console อยู่แล้ว
npm install
npm start                 # http://localhost:8080
```

- เปิด `http://localhost:8080` → หน้า login → กด **Dev login** (ไม่ต้องใช้ LINE)
- หน้ายืนยันเบอร์: กรอกเบอร์ใดก็ได้ → โหมดทดสอบจะโชว์รหัส OTP บนจอ (และใน log)
- แอดมิน: เปิด `/admin` เข้าด้วย `admin` / `admin` (สร้างอัตโนมัติครั้งแรก) ระบบจะบังคับตั้งรหัสผ่านใหม่ทันที

## Deploy บน Render

1. Render → **New → Blueprint** → เลือก repo นี้ (อ่าน `render.yaml` ให้อัตโนมัติ — มี disk 1 GB เก็บฐานข้อมูล ต้องใช้ instance แบบเสียเงิน ~$7/เดือน; แบบฟรีข้อมูลจะหายเมื่อรีสตาร์ท)
2. ใส่ Environment ในหน้า Render:
   | key | ค่า |
   |---|---|
   | `LINE_CHANNEL_ID` | Channel ID จาก LINE Developers |
   | `LINE_CHANNEL_SECRET` | Channel secret (**ออกใหม่ก่อน** ถ้าเคยเผยแพร่) |
   | `LINE_CALLBACK_URL` | `https://<ชื่อ>.onrender.com/auth/line/callback` (หรือ `https://goodoo.tv/auth/line/callback`) |
   | `SMS_PROVIDER` | `thaibulksms` หรือ `twilio` |
   | `THAIBULKSMS_API_KEY` / `_SECRET` | จาก ThaiBulkSMS |
   | `SMS_SENDER` | ชื่อผู้ส่งที่ลงทะเบียนกับผู้ให้บริการ SMS |
3. LINE Developers Console → LINE Login channel → **Callback URL** ใส่ค่าเดียวกับ `LINE_CALLBACK_URL` และเปิดใช้ Web app
4. เปิด `/admin` ทันทีหลัง deploy ครั้งแรก → เข้าด้วย `admin` / `admin` → ตั้งรหัสผ่านใหม่ (บังคับ) → เพิ่มผู้ดูแลคนอื่น/กำหนดบทบาทในแท็บ "ผู้ดูแล" และ "บทบาทและสิทธิ์"
5. โดเมน `goodoo.tv`: Render → Settings → Custom Domains → ทำตาม DNS ที่บอก แล้วอัปเดต `LINE_CALLBACK_URL` + Callback URL ใน LINE

> **ห้ามตั้ง `DEV_LOGIN` บน production** — มันเปิดทางเข้าแบบไม่ต้อง login

## Email / ข้อมูลเพิ่มเติมจาก LINE

- ชื่อ + รูปโปรไฟล์: ได้เลย
- Email: ขอ **Email address permission** ใน LINE Console ก่อน แล้วตั้ง `LINE_REQUEST_EMAIL=1`
- เพศ / เบอร์ / วันเกิด: LINE Login ทั่วไปไม่ให้ → ระบบจึงให้ผู้ใช้ยืนยันเบอร์เองด้วย OTP

## หมายเหตุ ThaiBulkSMS

`src/sms.js` ส่งผ่าน `POST https://api-v2.thaibulksms.com/sms` (`msisdn`, `message`, `sender`, Basic auth) — ตรวจกับเอกสารล่าสุดของ ThaiBulkSMS ก่อนเปิดจริง และทดสอบส่งเข้าเบอร์ตัวเองหนึ่งครั้ง

## ข้อมูลที่เก็บ (PDPA)

ชื่อ/รูป LINE, LINE userId, เบอร์มือถือที่ยืนยันแล้ว, email (ถ้าเปิด), และเหตุการณ์ใช้งาน (เปิดแอป, สลับแท็บ, เปิดบริการ, ดูช่อง/ฟังสถานี) — ควรมี Privacy Policy แจ้งผู้ใช้ก่อนเปิดให้บริการ
