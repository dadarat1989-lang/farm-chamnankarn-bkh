// Supabase Edge Function: daily-notify
// รันทุกวันผ่าน Supabase Scheduled Trigger (Cron) — เช็กเคสที่ "รอกรรมการอ่าน" เกิน 14 วัน
// แล้วส่งข้อความแจ้งกรรมการผ่าน LINE Messaging API (LINE Notify ปิดให้บริการไปแล้ว
// ตั้งแต่ 31 มี.ค. 2568 จึงต้องใช้ Messaging API ของ LINE Official Account แทน)
//
// ตั้งค่า secret ก่อน deploy:
//   supabase secrets set LINE_CHANNEL_ACCESS_TOKEN=xxxxx
//
// Deploy:
//   supabase functions deploy daily-notify
// ตั้งเวลา (Dashboard > Edge Functions > daily-notify > Cron) เช่น "0 1 * * *" (01:00 ทุกวัน)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const WAITING_STATUSES = [
  'ส่งชื่อเรื่องพิจารณา (รอกรรมการอ่าน)',
  'ส่งเล่ม 1 (รอกรรมการอ่าน)',
  'ส่งเล่ม 2,3 (รอกรรมการอ่าน)',
]
const OVERDUE_DAYS = 14

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const lineToken = Deno.env.get('LINE_CHANNEL_ACCESS_TOKEN')!

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const { data: candidates, error } = await supabase
    .from('candidates')
    .select('id, first_name, last_name, department, status, last_submitted_date, reviewer_id')
    .in('status', WAITING_STATUSES)

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const today = new Date()
  const todayStart = new Date(today.toDateString())
  let sentCount = 0

  for (const c of candidates ?? []) {
    if (!c.last_submitted_date || !c.reviewer_id) continue
    const submitted = new Date(c.last_submitted_date)
    const daysPending = Math.floor((today.getTime() - submitted.getTime()) / (1000 * 60 * 60 * 24))
    if (daysPending < OVERDUE_DAYS) continue

    // กันแจ้งซ้ำวันเดียวกัน
    const { data: already } = await supabase
      .from('notification_log')
      .select('id')
      .eq('candidate_id', c.id)
      .gte('sent_at', todayStart.toISOString())
      .limit(1)
    if (already && already.length > 0) continue

    const { data: reviewer } = await supabase
      .from('reviewers')
      .select('name, line_user_id')
      .eq('id', c.reviewer_id)
      .maybeSingle()
    if (!reviewer?.line_user_id) continue

    const message =
      `แจ้งเตือนติดตามผลงาน\n` +
      `${c.first_name} ${c.last_name} (${c.department ?? '-'})\n` +
      `สถานะ: ${c.status}\n` +
      `ค้างมาแล้ว ${daysPending} วัน กรุณาตรวจสอบและดำเนินการ`

    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${lineToken}`,
      },
      body: JSON.stringify({
        to: reviewer.line_user_id,
        messages: [{ type: 'text', text: message }],
      }),
    })

    if (res.ok) {
      sentCount += 1
      await supabase.from('notification_log').insert({
        candidate_id: c.id,
        reviewer_id: c.reviewer_id,
        message,
      })
    }
  }

  return new Response(JSON.stringify({ sent: sentCount }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
