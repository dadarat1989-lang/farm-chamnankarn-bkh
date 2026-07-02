-- =====================================================================
-- แฟ้มทะเบียนรายชื่อชำนาญการ โรงพยาบาลบึงกาฬ — Supabase schema
-- รันไฟล์นี้ใน Supabase Dashboard > SQL Editor (ครั้งเดียวตอนตั้งโปรเจกต์)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- กรรมการผู้อ่าน ----------
create table if not exists reviewers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  pin_code text not null,              -- รหัส 4 หลัก เก็บแบบ hash ฝั่ง edge function ตอน login จริง
  line_user_id text,                   -- เติมทีหลังหลังตั้ง LINE OA
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- ผู้ส่งผลงาน / รายชื่อที่ติดตาม ----------
create table if not exists candidates (
  id uuid primary key default gen_random_uuid(),
  seq_no integer,                      -- คอลัมน์ "ที่" เดิม เผื่ออ้างอิงย้อนหลัง
  first_name text not null,
  last_name text not null,
  department text,
  reviewer_id uuid references reviewers(id) on delete set null,
  status text not null default 'ส่งชื่อเรื่องพิจารณา (รอกรรมการอ่าน)',
  case_study_title text,
  concept_title text,
  last_submitted_date date,
  book1_date date,
  citation_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_candidates_reviewer on candidates(reviewer_id);
create index if not exists idx_candidates_status on candidates(status);

-- ---------- คอมเมนต์ / บันทึกติดตามงาน ----------
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  reviewer_id uuid references reviewers(id) on delete set null,
  author_name text not null,           -- ชื่อผู้เขียน (กรรมการ หรือ "แอดมิน")
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_candidate on comments(candidate_id);

-- ---------- log การแจ้งเตือนอัตโนมัติทาง LINE ----------
create table if not exists notification_log (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid references candidates(id) on delete set null,
  reviewer_id uuid references reviewers(id) on delete set null,
  message text,
  sent_at timestamptz not null default now()
);

-- ---------- trigger: อัปเดต updated_at อัตโนมัติ ----------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_candidates_updated_at on candidates;
create trigger trg_candidates_updated_at
  before update on candidates
  for each row execute function set_updated_at();

-- =====================================================================
-- Row Level Security
-- แอดมินใช้ service role key (ผ่าน edge function) เข้าถึงได้ทุกตาราง
-- ฝั่งเว็บแอปใช้ anon key + เช็คสิทธิ์เองในโค้ด (เพราะระบบใช้ PIN login
-- แบบกำหนดเอง ไม่ได้ผูกกับ Supabase Auth) จึงเปิด read/write แบบจำกัด
-- เฉพาะผ่าน RPC ที่ปลอดภัยกว่า — ตั้งไว้เป็นจุดเริ่มต้น ปรับเข้มขึ้นได้ภายหลัง
-- =====================================================================
alter table candidates enable row level security;
alter table reviewers enable row level security;
alter table comments enable row level security;
alter table notification_log enable row level security;

create policy "candidates_read_all" on candidates for select using (true);
create policy "candidates_write_all" on candidates for all using (true) with check (true);
create policy "reviewers_read_all" on reviewers for select using (true);
create policy "comments_read_all" on comments for select using (true);
create policy "comments_write_all" on comments for insert with check (true);
create policy "notification_log_read_all" on notification_log for select using (true);

-- หมายเหตุ: นโยบายข้างต้นเปิดกว้างเพื่อให้เริ่มใช้งานได้เร็ว
-- แนะนำให้ปรับเป็น Supabase Auth + RLS ตาม role จริงก่อนใช้งานระยะยาว
