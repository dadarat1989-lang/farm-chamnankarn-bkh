import { useEffect, useState } from 'react'
import { supabase, WAITING_STATUSES, DONE_STATUSES, alertLevel } from '../lib/supabaseClient'

export default function Reviewers() {
  const [reviewers, setReviewers] = useState([])
  const [candidates, setCandidates] = useState([])
  const [editing, setEditing] = useState(null)

  async function load() {
    const [{ data: r }, { data: c }] = await Promise.all([
      supabase.from('reviewers').select('*').order('name'),
      supabase.from('candidates').select('*'),
    ])
    setReviewers(r || [])
    setCandidates(c || [])
  }

  useEffect(() => {
    load()
  }, [])

  function stats(reviewerId) {
    const mine = candidates.filter((c) => c.reviewer_id === reviewerId)
    return {
      total: mine.length,
      waiting: mine.filter((c) => WAITING_STATUSES.has(c.status)).length,
      done: mine.filter((c) => DONE_STATUSES.has(c.status)).length,
      overdue: mine.filter((c) => alertLevel(c) === 'overdue').length,
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>กรรมการผู้อ่าน</h2>
        <button className="primary" onClick={() => setEditing('new')}>
          + เพิ่มกรรมการ
        </button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>ชื่อ</th>
              <th>LINE User ID</th>
              <th>ทั้งหมด</th>
              <th>รอกรรมการอ่าน</th>
              <th>เสร็จสมบูรณ์</th>
              <th>เกินกำหนด</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reviewers.map((r) => {
              const s = stats(r.id)
              return (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td style={{ color: r.line_user_id ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {r.line_user_id || 'ยังไม่ได้ตั้งค่า'}
                  </td>
                  <td>{s.total}</td>
                  <td>{s.waiting}</td>
                  <td>{s.done}</td>
                  <td style={{ color: s.overdue > 0 ? 'var(--danger-text)' : undefined }}>{s.overdue}</td>
                  <td>
                    <button className="ghost" onClick={() => setEditing(r)}>
                      แก้ไข
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <ReviewerFormModal
          reviewer={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function ReviewerFormModal({ reviewer, onClose, onSaved }) {
  const [form, setForm] = useState(
    reviewer || { name: '', pin_code: '', line_user_id: '', active: true }
  )
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    if (reviewer) {
      await supabase.from('reviewers').update(form).eq('id', reviewer.id)
    } else {
      await supabase.from('reviewers').insert(form)
    }
    setSaving(false)
    onSaved()
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(43,42,34,0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <form onSubmit={submit} className="card" style={{ width: 380 }}>
        <p style={{ fontWeight: 600, fontSize: 15, margin: '0 0 14px' }}>
          {reviewer ? 'แก้ไขกรรมการ' : 'เพิ่มกรรมการใหม่'}
        </p>
        <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>ชื่อ</label>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          style={{ marginTop: 4, marginBottom: 12 }}
          required
        />
        <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>รหัส 4 หลัก</label>
        <input
          value={form.pin_code}
          maxLength={4}
          onChange={(e) => setForm({ ...form, pin_code: e.target.value.replace(/\D/g, '') })}
          style={{ marginTop: 4, marginBottom: 12 }}
          required
        />
        <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>LINE User ID (เติมหลังตั้ง OA)</label>
        <input
          value={form.line_user_id || ''}
          onChange={(e) => setForm({ ...form, line_user_id: e.target.value })}
          style={{ marginTop: 4, marginBottom: 16 }}
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="ghost" onClick={onClose}>
            ยกเลิก
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>
        </div>
      </form>
    </div>
  )
}
