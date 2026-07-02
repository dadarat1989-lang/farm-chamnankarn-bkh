import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, setSession } from '../lib/supabaseClient'

export default function Login() {
  const [mode, setMode] = useState('reviewer') // 'reviewer' | 'admin'
  const navigate = useNavigate()

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-page)',
      }}
    >
      <div className="card" style={{ width: 340 }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ fontSize: 28, marginBottom: 6 }}>📑</div>
          <p style={{ fontWeight: 600, margin: 0 }}>แฟ้มทะเบียนรายชื่อชำนาญการ</p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
            โรงพยาบาลบึงกาฬ
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          <button
            className={mode === 'reviewer' ? 'primary' : 'ghost'}
            style={{ flex: 1 }}
            onClick={() => setMode('reviewer')}
          >
            กรรมการ
          </button>
          <button
            className={mode === 'admin' ? 'primary' : 'ghost'}
            style={{ flex: 1 }}
            onClick={() => setMode('admin')}
          >
            แอดมิน
          </button>
        </div>

        {mode === 'reviewer' ? <ReviewerPinForm navigate={navigate} /> : <AdminForm navigate={navigate} />}
      </div>
    </div>
  )
}

function ReviewerPinForm({ navigate }) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    // เทียบชื่อ + PIN กับตาราง reviewers (ควรย้ายไปเช็คผ่าน Supabase Edge Function
    // ที่ hash PIN ไว้ ก่อนใช้งานจริง — ในสตาร์ตเตอร์นี้เช็คแบบ plain text ไปก่อน)
    const { data, error: err } = await supabase
      .from('reviewers')
      .select('id, name, pin_code, active')
      .eq('name', name.trim())
      .maybeSingle()

    setLoading(false)
    if (err || !data || !data.active || data.pin_code !== pin) {
      setError('ชื่อหรือรหัสไม่ถูกต้อง')
      return
    }
    setSession({ role: 'reviewer', reviewerId: data.id, name: data.name })
    navigate('/reviewer')
  }

  return (
    <form onSubmit={submit}>
      <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>ชื่อกรรมการ</label>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="เช่น ยุพิน"
        style={{ marginTop: 4, marginBottom: 12 }}
        required
      />
      <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>รหัส 4 หลัก</label>
      <input
        type="password"
        inputMode="numeric"
        maxLength={4}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
        placeholder="••••"
        style={{ marginTop: 4, marginBottom: 12, letterSpacing: 6, textAlign: 'center' }}
        required
      />
      {error && <p style={{ color: 'var(--danger-text)', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
      <button className="primary" type="submit" style={{ width: '100%' }} disabled={loading}>
        {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
      </button>
    </form>
  )
}

function AdminForm({ navigate }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  // สตาร์ตเตอร์นี้เช็ค admin ผ่านตัวแปรแวดล้อมง่าย ๆ ก่อน
  // แนะนำอัปเกรดเป็น Supabase Auth (email/password) ก่อนใช้งานจริงระยะยาว
  function submit(e) {
    e.preventDefault()
    const expectedUser = import.meta.env.VITE_ADMIN_USERNAME
    const expectedPass = import.meta.env.VITE_ADMIN_PASSWORD
    if (username === expectedUser && password === expectedPass) {
      setSession({ role: 'admin', name: username })
      navigate('/dashboard')
    } else {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
    }
  }

  return (
    <form onSubmit={submit}>
      <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>ชื่อผู้ใช้</label>
      <input
        type="text"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        style={{ marginTop: 4, marginBottom: 12 }}
        required
      />
      <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>รหัสผ่าน</label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ marginTop: 4, marginBottom: 12 }}
        required
      />
      {error && <p style={{ color: 'var(--danger-text)', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
      <button className="primary" type="submit" style={{ width: '100%' }}>
        เข้าสู่ระบบ
      </button>
    </form>
  )
}
