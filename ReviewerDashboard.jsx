import { useEffect, useState, Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearSession, getSession, supabase, STATUS_OPTIONS, alertLevel } from '../lib/supabaseClient'
import { AlertBadge, StatusBadge } from '../components/StatusBadge.jsx'
import CommentThread from '../components/CommentThread.jsx'

export default function ReviewerDashboard() {
  const session = getSession()
  const navigate = useNavigate()
  const [candidates, setCandidates] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('candidates')
      .select('*')
      .eq('reviewer_id', session.reviewerId)
      .order('seq_no', { ascending: true })
    setCandidates(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function updateStatus(id, status) {
    await supabase.from('candidates').update({ status }).eq('id', id)
    load()
  }

  function logout() {
    clearSession()
    navigate('/login')
  }

  const overdueCount = candidates.filter((c) => alertLevel(c) === 'overdue').length

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>
      <header
        style={{
          height: 56,
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-surface-2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600 }}>แฟ้มทะเบียนรายชื่อชำนาญการ — รพ.บึงกาฬ</span>
        <button className="ghost" onClick={logout}>
          ออกจากระบบ
        </button>
      </header>

      <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontWeight: 600, margin: 0 }}>สวัสดี {session.name}</p>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                รายชื่อที่รับผิดชอบทั้งหมด
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="badge badge-neutral">ดูแล {candidates.length} เรื่อง</span>
              {overdueCount > 0 && <span className="badge badge-danger">เกินกำหนด {overdueCount} เรื่อง</span>}
            </div>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>กำลังโหลดข้อมูล...</p>
          ) : candidates.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>ยังไม่มีรายชื่อที่ได้รับมอบหมาย</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>ที่</th>
                  <th>ชื่อ-สกุล</th>
                  <th>หน่วยงาน</th>
                  <th>ชื่อเรื่องกรณีศึกษา</th>
                  <th>สถานะ</th>
                  <th>แจ้งเตือน</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => (
                  <Fragment key={c.id}>
                    <tr
                      style={{ cursor: 'pointer' }}
                      onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}
                    >
                      <td>{c.seq_no ?? '-'}</td>
                      <td>
                        {c.first_name} {c.last_name}
                      </td>
                      <td>{c.department}</td>
                      <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.case_study_title || '-'}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select value={c.status} onChange={(e) => updateStatus(c.id, e.target.value)}>
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <AlertBadge candidate={c} />
                      </td>
                    </tr>
                    {expandedId === c.id && (
                      <tr>
                        <td colSpan={6} style={{ background: 'var(--bg-page)' }}>
                          <div style={{ padding: '10px 6px' }}>
                            <p style={{ fontSize: 13, margin: '0 0 12px' }}>
                              <strong>ชื่อเรื่องข้อเสนอแนวคิด:</strong> {c.concept_title || '-'}
                            </p>
                            <CommentThread
                              candidateId={c.id}
                              authorName={session.name}
                              reviewerId={session.reviewerId}
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
