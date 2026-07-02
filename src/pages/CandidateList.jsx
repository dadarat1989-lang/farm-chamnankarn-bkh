import { useEffect, useMemo, useState, Fragment } from 'react'
import { supabase, STATUS_OPTIONS } from '../lib/supabaseClient'
import { AlertBadge, StatusBadge } from '../components/StatusBadge.jsx'
import CommentThread from '../components/CommentThread.jsx'

export default function CandidateList() {
  const [candidates, setCandidates] = useState([])
  const [reviewers, setReviewers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState(null) // candidate object or 'new'
  const [expandedId, setExpandedId] = useState(null)

  async function load() {
    const [{ data: c }, { data: r }] = await Promise.all([
      supabase.from('candidates').select('*').order('seq_no', { ascending: true }),
      supabase.from('reviewers').select('*').order('name'),
    ])
    setCandidates(c || [])
    setReviewers(r || [])
  }

  useEffect(() => {
    load()
  }, [])

  const reviewerName = (id) => reviewers.find((r) => r.id === id)?.name || '-'

  const filtered = useMemo(() => {
    return candidates.filter((c) => {
      const matchesSearch =
        !search ||
        `${c.first_name} ${c.last_name} ${c.department || ''} ${c.case_study_title || ''} ${c.concept_title || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      const matchesStatus = !statusFilter || c.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [candidates, search, statusFilter])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>รายชื่อทั้งหมด</h2>
        <button className="primary" onClick={() => setEditing('new')}>
          + เพิ่มรายชื่อ
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            type="text"
            placeholder="ค้นหาชื่อ หน่วยงาน หรือชื่อเรื่อง"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1 }}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 220 }}>
            <option value="">ทุกสถานะ</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th style={{ width: 40 }}>ที่</th>
              <th>ชื่อ-สกุล</th>
              <th>หน่วยงาน</th>
              <th>กรรมการ</th>
              <th>สถานะ</th>
              <th>แจ้งเตือน</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <Fragment key={c.id}>
                <tr style={{ cursor: 'pointer' }} onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}>
                  <td>{c.seq_no ?? '-'}</td>
                  <td>
                    {c.first_name} {c.last_name}
                  </td>
                  <td>{c.department}</td>
                  <td>{reviewerName(c.reviewer_id)}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    <AlertBadge candidate={c} />
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className="ghost" onClick={() => setEditing(c)}>
                      แก้ไข
                    </button>
                  </td>
                </tr>
                {expandedId === c.id && (
                  <tr>
                    <td colSpan={7} style={{ background: 'var(--bg-page)' }}>
                      <div style={{ padding: '10px 6px' }}>
                        <p style={{ fontSize: 13, margin: '0 0 4px' }}>
                          <strong>ชื่อเรื่องกรณีศึกษา:</strong> {c.case_study_title || '-'}
                        </p>
                        <p style={{ fontSize: 13, margin: '0 0 12px' }}>
                          <strong>ชื่อเรื่องข้อเสนอแนวคิด:</strong> {c.concept_title || '-'}
                        </p>
                        <CommentThread candidateId={c.id} authorName="แอดมิน" />
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  ไม่พบข้อมูล
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <CandidateFormModal
          candidate={editing === 'new' ? null : editing}
          reviewers={reviewers}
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

function CandidateFormModal({ candidate, reviewers, onClose, onSaved }) {
  const [form, setForm] = useState(
    candidate || {
      first_name: '',
      last_name: '',
      department: '',
      reviewer_id: '',
      status: STATUS_OPTIONS[0],
      case_study_title: '',
      concept_title: '',
      last_submitted_date: '',
      notes: '',
    }
  )
  const [dupCase, setDupCase] = useState([])
  const [dupConcept, setDupConcept] = useState([])
  const [saving, setSaving] = useState(false)

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  // ค้นหาชื่อเรื่องซ้าย/คล้ายกันแบบ real-time ทุกครั้งที่พิมพ์
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (form.case_study_title && form.case_study_title.length >= 3) {
        const { data } = await supabase
          .from('candidates')
          .select('id, first_name, last_name, case_study_title')
          .ilike('case_study_title', `%${form.case_study_title}%`)
          .neq('id', candidate?.id ?? '00000000-0000-0000-0000-000000000000')
          .limit(5)
        setDupCase(data || [])
      } else {
        setDupCase([])
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [form.case_study_title, candidate])

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (form.concept_title && form.concept_title.length >= 3) {
        const { data } = await supabase
          .from('candidates')
          .select('id, first_name, last_name, concept_title')
          .ilike('concept_title', `%${form.concept_title}%`)
          .neq('id', candidate?.id ?? '00000000-0000-0000-0000-000000000000')
          .limit(5)
        setDupConcept(data || [])
      } else {
        setDupConcept([])
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [form.concept_title, candidate])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      first_name: form.first_name,
      last_name: form.last_name,
      department: form.department,
      reviewer_id: form.reviewer_id || null,
      status: form.status,
      case_study_title: form.case_study_title,
      concept_title: form.concept_title,
      last_submitted_date: form.last_submitted_date || null,
      notes: form.notes,
    }
    if (candidate) {
      await supabase.from('candidates').update(payload).eq('id', candidate.id)
    } else {
      await supabase.from('candidates').insert(payload)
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
      <form onSubmit={submit} className="card" style={{ width: 520, maxHeight: '85vh', overflowY: 'auto' }}>
        <p style={{ fontWeight: 600, fontSize: 15, margin: '0 0 14px' }}>
          {candidate ? 'แก้ไขรายชื่อ' : 'เพิ่มรายชื่อใหม่'}
        </p>

        <Row>
          <Field label="ชื่อ">
            <input value={form.first_name} onChange={(e) => update('first_name', e.target.value)} required />
          </Field>
          <Field label="สกุล">
            <input value={form.last_name} onChange={(e) => update('last_name', e.target.value)} required />
          </Field>
        </Row>

        <Row>
          <Field label="หน่วยงาน">
            <input value={form.department} onChange={(e) => update('department', e.target.value)} />
          </Field>
          <Field label="กรรมการผู้อ่าน">
            <select value={form.reviewer_id || ''} onChange={(e) => update('reviewer_id', e.target.value)}>
              <option value="">-- เลือกกรรมการ --</option>
              {reviewers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
        </Row>

        <Field label="สถานะ">
          <select value={form.status} onChange={(e) => update('status', e.target.value)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field label="วันที่ส่งเอกสารล่าสุด">
          <input
            type="date"
            value={form.last_submitted_date || ''}
            onChange={(e) => update('last_submitted_date', e.target.value)}
          />
        </Field>

        <Field label="ชื่อเรื่องกรณีศึกษา">
          <textarea
            rows={2}
            value={form.case_study_title}
            onChange={(e) => update('case_study_title', e.target.value)}
          />
        </Field>
        <DuplicateWarning items={dupCase} labelKey="case_study_title" />

        <Field label="ชื่อเรื่องข้อเสนอแนวคิด/นวัตกรรม">
          <textarea rows={2} value={form.concept_title} onChange={(e) => update('concept_title', e.target.value)} />
        </Field>
        <DuplicateWarning items={dupConcept} labelKey="concept_title" />

        <Field label="หมายเหตุ">
          <textarea rows={2} value={form.notes} onChange={(e) => update('notes', e.target.value)} />
        </Field>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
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

function Row({ children }) {
  return <div style={{ display: 'flex', gap: 12 }}>{children}</div>
}

function Field({ label, children }) {
  return (
    <div style={{ flex: 1, marginBottom: 12 }}>
      <label style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function DuplicateWarning({ items, labelKey }) {
  if (!items || items.length === 0) return null
  return (
    <div
      style={{
        background: 'var(--warning-bg)',
        color: 'var(--warning-text)',
        borderRadius: 'var(--radius)',
        padding: '8px 12px',
        fontSize: 12,
        marginBottom: 12,
      }}
    >
      พบชื่อเรื่องที่อาจใกล้เคียงกัน {items.length} รายการ:
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
        {items.map((it) => (
          <li key={it.id}>
            {it.first_name} {it.last_name} — {it[labelKey]}
          </li>
        ))}
      </ul>
    </div>
  )
}
