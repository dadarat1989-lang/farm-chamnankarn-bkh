import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Notifications() {
  const [log, setLog] = useState([])
  const [reviewers, setReviewers] = useState([])
  const [candidates, setCandidates] = useState([])

  useEffect(() => {
    ;(async () => {
      const [{ data: l }, { data: r }, { data: c }] = await Promise.all([
        supabase.from('notification_log').select('*').order('sent_at', { ascending: false }).limit(200),
        supabase.from('reviewers').select('*'),
        supabase.from('candidates').select('*'),
      ])
      setLog(l || [])
      setReviewers(r || [])
      setCandidates(c || [])
    })()
  }, [])

  const reviewerName = (id) => reviewers.find((r) => r.id === id)?.name || '-'
  const candidateName = (id) => {
    const c = candidates.find((x) => x.id === id)
    return c ? `${c.first_name} ${c.last_name}` : '-'
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 16px' }}>การแจ้งเตือน</h2>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
        ระบบจะแจ้งกรรมการทาง LINE โดยอัตโนมัติทุกวัน เมื่อมีเคสที่สถานะ &quot;รอกรรมการอ่าน&quot; ค้างเกิน 14
        วัน (ดูการตั้งค่า Edge Function ใน README)
      </p>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>วันที่ส่ง</th>
              <th>กรรมการ</th>
              <th>เจ้าของผลงาน</th>
              <th>ข้อความ</th>
            </tr>
          </thead>
          <tbody>
            {log.map((n) => (
              <tr key={n.id}>
                <td>{new Date(n.sent_at).toLocaleString('th-TH')}</td>
                <td>{reviewerName(n.reviewer_id)}</td>
                <td>{candidateName(n.candidate_id)}</td>
                <td>{n.message}</td>
              </tr>
            ))}
            {log.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  ยังไม่มีประวัติการแจ้งเตือน
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
