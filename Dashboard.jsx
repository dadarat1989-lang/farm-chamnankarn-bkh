import { useEffect, useState } from 'react'
import { supabase, WAITING_STATUSES, DONE_STATUSES } from '../lib/supabaseClient'
import { alertLevel } from '../lib/supabaseClient'

export default function Dashboard() {
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('candidates').select('*')
      setCandidates(data || [])
      setLoading(false)
    })()
  }, [])

  const total = candidates.length
  const waiting = candidates.filter((c) => WAITING_STATUSES.has(c.status)).length
  const overdue = candidates.filter((c) => alertLevel(c) === 'overdue').length
  const done = candidates.filter((c) => DONE_STATUSES.has(c.status)).length

  const cards = [
    { label: 'ทั้งหมด', value: total },
    { label: 'รอกรรมการอ่าน', value: waiting },
    { label: 'เกินกำหนด', value: overdue, danger: true },
    { label: 'เสร็จสมบูรณ์', value: done },
  ]

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 16px' }}>แดชบอร์ด</h2>
      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>กำลังโหลดข้อมูล...</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
            {cards.map((c) => (
              <div key={c.label} className="card">
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 4px' }}>{c.label}</p>
                <p
                  style={{
                    fontSize: 26,
                    fontWeight: 600,
                    margin: 0,
                    color: c.danger ? 'var(--danger-text)' : 'var(--text-primary)',
                  }}
                >
                  {c.value}
                </p>
              </div>
            ))}
          </div>

          <ByGroup title="สรุปตามสถานะ" items={groupBy(candidates, (c) => c.status)} />
          <div style={{ height: 16 }} />
          <ByGroup title="สรุปตามหน่วยงาน" items={groupBy(candidates, (c) => c.department || 'ไม่ระบุ')} />
        </>
      )}
    </div>
  )
}

function groupBy(list, keyFn) {
  const map = new Map()
  for (const item of list) {
    const key = keyFn(item)
    map.set(key, (map.get(key) || 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1])
}

function ByGroup({ title, items }) {
  return (
    <div className="card">
      <p style={{ fontWeight: 600, margin: '0 0 10px', fontSize: 14 }}>{title}</p>
      <table>
        <tbody>
          {items.map(([label, count]) => (
            <tr key={label}>
              <td>{label}</td>
              <td style={{ textAlign: 'right', fontWeight: 500 }}>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
