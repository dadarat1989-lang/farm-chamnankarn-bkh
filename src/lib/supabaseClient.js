import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.warn(
    'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — ดูวิธีตั้งค่าใน README.md'
  )
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '')

const SESSION_KEY = 'ftc_session' // { role: 'admin' | 'reviewer', reviewerId?, reviewerName? }

export function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

// สถานะมาตรฐานที่ใช้ทั้งระบบ
export const STATUS_OPTIONS = [
  'ส่งชื่อเรื่องพิจารณา (รอกรรมการอ่าน)',
  'ชื่อเรื่องผ่านแล้ว / กำลังทำเล่ม 1',
  'ส่งเล่ม 1 (รอกรรมการอ่าน)',
  'เล่ม 1 ผ่านแล้ว รอชี้ตัว',
  'ผ่านชี้ตัวแล้ว / กำลังทำเล่ม 2-3',
  'ส่งเล่ม 2,3 (รอกรรมการอ่าน)',
  'ผ่านสมบูรณ์',
  'ย้าย รพ.อื่น/ยุติดำเนินการ',
]

export const WAITING_STATUSES = new Set([
  'ส่งชื่อเรื่องพิจารณา (รอกรรมการอ่าน)',
  'ส่งเล่ม 1 (รอกรรมการอ่าน)',
  'ส่งเล่ม 2,3 (รอกรรมการอ่าน)',
])

export const DONE_STATUSES = new Set(['ผ่านชี้ตัวแล้ว / กำลังทำเล่ม 2-3', 'ผ่านสมบูรณ์'])

export function daysPending(candidate) {
  if (!candidate.last_submitted_date || !WAITING_STATUSES.has(candidate.status)) return null
  const submitted = new Date(candidate.last_submitted_date)
  const diffMs = Date.now() - submitted.getTime()
  return Math.floor(diffMs / (1000 * 60 * 60 * 24))
}

export function alertLevel(candidate) {
  const days = daysPending(candidate)
  if (days === null) return 'none'
  if (days > 14) return 'overdue'
  if (days >= 11) return 'soon'
  return 'ok'
}
