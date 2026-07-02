import { alertLevel, daysPending, DONE_STATUSES } from '../lib/supabaseClient'

export function AlertBadge({ candidate }) {
  const level = alertLevel(candidate)
  const days = daysPending(candidate)
  if (level === 'overdue') return <span className="badge badge-danger">เกินกำหนด {days} วัน</span>
  if (level === 'soon') return <span className="badge badge-warning">ใกล้ครบกำหนด</span>
  if (level === 'ok') return <span className="badge badge-neutral">ปกติ</span>
  return <span style={{ color: 'var(--text-muted)' }}>-</span>
}

export function StatusBadge({ status }) {
  const cls = DONE_STATUSES.has(status) ? 'badge-success' : 'badge-neutral'
  return <span className={`badge ${cls}`}>{status}</span>
}
