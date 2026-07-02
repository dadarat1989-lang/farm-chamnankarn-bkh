# แฟ้มทะเบียนรายชื่อชำนาญการ โรงพยาบาลบึงกาฬ

เว็บแอปติดตามการส่งผลงานวิชาการเพื่อเลื่อนระดับชำนาญการ กลุ่มการพยาบาล
โครงสร้าง: React (Vite) + Supabase (ฐานข้อมูล) + Netlify (โฮสติ้ง) + LINE Messaging API (แจ้งเตือน)

## สิ่งที่ทำสำเร็จไว้แล้วในสตาร์ตเตอร์นี้

- หน้าแอดมิน: แดชบอร์ดสถิติ, รายชื่อทั้งหมด (ค้นหา/กรอง/เพิ่ม/แก้ไข), ตรวจชื่อเรื่องซ้ำแบบ real-time,
  จัดการกรรมการผู้อ่าน, ดู log การแจ้งเตือน
- หน้ากรรมการ: ล็อกอินด้วยรหัส 4 หลัก เห็นเฉพาะรายชื่อที่ตนดูแล ครบทุกคอลัมน์ อัปเดตสถานะได้เอง
  พร้อมช่องบันทึกติดตามงาน (คอมเมนต์) ต่อรายชื่อ
- ข้อมูลเดิมจากไฟล์ Excel ถูกทำความสะอาดสถานะ/วันที่แล้ว พร้อมใส่เข้าฐานข้อมูล (`supabase/seed_data.sql`)
- Edge Function แจ้งเตือนอัตโนมัติทาง LINE เมื่อเคสค้างเกิน 14 วัน (`supabase/functions/daily-notify`)

## ขั้นตอน Deploy (ทำตามลำดับ)

### 1) ตั้ง Supabase
1. สร้างโปรเจกต์ใหม่ที่ https://supabase.com
2. ไปที่ SQL Editor → รันไฟล์ `supabase/schema.sql` ทั้งหมด
3. รันไฟล์ `supabase/seed_data.sql` ต่อ (ย้ายข้อมูลเดิมเข้าไป — กรรมการทุกคนได้ PIN เริ่มต้น `0000`
   ให้เข้าไปเปลี่ยนทีหลังในหน้า "กรรมการผู้อ่าน")
4. ไปที่ Project Settings → API → คัดลอก `Project URL` และ `anon public key`

### 2) รันในเครื่องตัวเองก่อน (ทดสอบ)
```
cp .env.example .env
# แก้ .env ใส่ VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY,
# VITE_ADMIN_USERNAME, VITE_ADMIN_PASSWORD ตามจริง
npm install
npm run dev
```
เปิด http://localhost:5173 ทดสอบทั้งฝั่งแอดมินและฝั่งกรรมการ (รหัส `0000`)

### 3) Deploy ขึ้น Netlify
1. Push โค้ดทั้งโฟลเดอร์นี้ขึ้น GitHub repo ใหม่
2. เข้า https://app.netlify.com → Add new site → Import from GitHub → เลือก repo นี้
3. Build command: `npm run build` / Publish directory: `dist`
4. ไปที่ Site settings → Environment variables → ใส่ตัวแปรเดียวกับใน `.env` (4 ตัว)
5. Deploy — จะได้ลิงก์ใช้งานจริงทันที

### 4) ตั้ง LINE Official Account (สำหรับแจ้งเตือนอัตโนมัติ)
LINE Notify ปิดให้บริการไปแล้วตั้งแต่ 31 มี.ค. 2568 ต้องใช้ Messaging API แทน:
1. สร้าง LINE Official Account ที่ https://www.linebiz.com/th/services/line-official-account/
2. เปิดใช้งาน Messaging API ใน LINE Official Account Manager
3. ไปที่ https://developers.line.biz → เข้า Channel ที่ผูกกับ OA → คัดลอก Channel Access Token
4. ให้กรรมการทุกคนเพิ่มเพื่อน OA นี้ 1 ครั้ง
5. หา LINE User ID ของกรรมการแต่ละคน (ตั้ง Webhook ชั่วคราวรับ event แรกที่กรรมการทัก แล้ว log
   userId ออกมา — บอกได้เลยถ้าอยากให้ช่วยเขียนสคริปต์รับตรงนี้)
6. กรอก LINE User ID ของแต่ละคนในหน้า "กรรมการผู้อ่าน" ของเว็บแอป

### 5) Deploy Edge Function แจ้งเตือนอัตโนมัติ
```
npm install -g supabase
supabase login
supabase link --project-ref <project-ref-จาก-supabase-dashboard>
supabase secrets set LINE_CHANNEL_ACCESS_TOKEN=<token-จากขั้นตอนที่-4>
supabase functions deploy daily-notify
```
จากนั้นไปที่ Supabase Dashboard → Edge Functions → daily-notify → ตั้ง Cron เช่น `0 1 * * *`
(รันทุกวันตี 1) เพื่อให้เช็กและส่งแจ้งเตือนอัตโนมัติทุกวัน

## ข้อควรทราบ / จุดที่ควรอัปเกรดก่อนใช้งานระยะยาว

- **ความปลอดภัย**: สตาร์ตเตอร์นี้ตั้ง Row Level Security แบบเปิดกว้าง (อ่าน/เขียนได้จาก anon key)
  เพื่อให้เริ่มใช้งานได้เร็ว ก่อนใช้งานจริงระยะยาวควรอัปเกรดเป็น Supabase Auth + RLS ตาม role
  และเปลี่ยนรหัสผ่านแอดมินกับ PIN กรรมการทุกคนจากค่าเริ่มต้น
- **ระบบตรวจชื่อซ้ำ** ตอนนี้ค้นแบบ "คำที่พิมพ์ตรงกัน" เท่านั้น (เช่น "stroke" จะไม่เจอ
  "โรคหลอดเลือดสมอง") — ถ้าต้องการจับคำพ้องความหมายอัตโนมัติ ทำเพิ่มเป็นตารางคำพ้องได้ภายหลัง
- ข้อมูล **4 รายการที่สถานะ "ไม่ระบุ"** และ **3 รายการ "ต้องตรวจสอบ"** จากไฟล์ Excel เดิม ควรเข้าไป
  ตรวจสอบและแก้ไขให้ถูกต้องในหน้า "รายชื่อทั้งหมด" หลัง deploy เสร็จ
