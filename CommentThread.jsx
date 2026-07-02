import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function CommentThread({ candidateId, authorName, reviewerId = null }) {
  const [comments, setComments] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('candidate_id', candidateId)
      .order('created_at', { ascending: false })
    setComments(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateId])

  async function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    await supabase.from('comments').insert({
      candidate_id: candidateId,
      reviewer_id: reviewerId,
      author_name: authorName,
      body: text.trim(),
    })
    setText('')
    load()
  }

  return (
    <div>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 10px' }}>บันทึกติดตามงาน</p>
      {loading ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>กำลังโหลด...</p>
      ) : comments.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>ยังไม่มีบันทึก</p>
      ) : (
        comments.map((c) => (
          <div key={c.id} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'var(--accent-bg)',
                color: 'var(--accent-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {c.author_name?.[0] ?? '?'}
            </div>
            <div>
              <p style={{ fontSize: 13, margin: 0 }}>{c.body}</p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>
                {c.author_name} ·{' '}
                {new Date(c.created_at).toLocaleDateString('th-TH', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
        ))
      )}
      <form onSubmit={submit} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input
          type="text"
          placeholder="พิมพ์บันทึกติดตามงาน..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="primary" type="submit">
          ส่ง
        </button>
      </form>
    </div>
  )
}
