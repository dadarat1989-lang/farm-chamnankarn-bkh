export default function Settings() {
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 16px' }}>ตั้งค่า</h2>
      <div className="card">
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
          การตั้งค่า LINE Official Account, จำนวนวันก่อนแจ้งเตือน (ค่าเริ่มต้น 14 วัน), และบัญชีแอดมิน
          จะจัดการผ่านตัวแปรแวดล้อม (Environment variables) บน Netlify และ Supabase ตามที่อธิบายไว้ใน
          README.md — เวอร์ชันถัดไปจะย้ายมาปรับได้จากหน้านี้โดยตรง
        </p>
      </div>
    </div>
  )
}
