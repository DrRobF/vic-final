-- One student, three jobs (Dec 1, 2026).
--
-- Attendance, the weekly gradebook and family phone calls arrived as three separate asks, and
-- they are one thing: a child on a roster with facts attached. Saint Peter's already runs all
-- three on the school's own site, each with its own upload. Bringing them into AskVic as three
-- features with three uploads would import that mistake. One roster upload feeds all of them.
--
-- A student is already a row in public.users (role 'student') with grade_level, enrolled into
-- classes through public.enrollments. Nothing here replaces that. This migration adds the facts
-- that hang off it.
--
-- Why family phones get their own table rather than a users column: public.users is read by
-- teachers, students and the lesson tools. A phone number for a child's family should be read
-- by the office and the people sending announcements, and nobody else. A column on users would
-- inherit whatever users already exposes; a server-only table decides for itself. Same reasoning
-- the codebase already applies to cover_grants, student_levels and vic_goal_results.

-- ---------------------------------------------------------------------------
-- 1. The district's own student number.
-- ---------------------------------------------------------------------------
-- 'Student ID' has been a REQUIRED column in the roster CSV since the importer was written,
-- and validateRosterRows() has never read it: every school has been typing it in and watching
-- it be discarded. It is how a roster gets checked against the school's attendance records
-- instead of drifting, which is the whole reason attendance belongs here.
--
-- Administrative, not sensitive, and it sits beside grade_level for the same reason: it is what
-- the roster and the state say about the child.
alter table public.users add column if not exists district_student_id text
  check (district_student_id is null or char_length(btrim(district_student_id)) between 1 and 40);

-- A school's own numbering is unique inside that school, so this is deliberately NOT a global
-- unique constraint -- two schools may both have a student 1041. Uniqueness per school is
-- enforced at import time, where the school is known.
create index if not exists users_district_student_id_idx
  on public.users (district_student_id) where district_student_id is not null;

-- ---------------------------------------------------------------------------
-- 2. Who to call about this child.
-- ---------------------------------------------------------------------------
-- Several rows per student, because children have more than one adult and the second one is
-- exactly who you need when the first does not answer.
--
-- voice_ok and sms_ok are separate and both default false. A phone number on a roster is not
-- consent to be robocalled, and an announcement system that assumes otherwise is how a school
-- ends up in a complaint. The office turns these on per family.
create table if not exists public.student_family_contacts (
  id uuid primary key default gen_random_uuid(),
  student_id bigint not null references public.users(id) on delete cascade,
  school_id uuid not null references public.ap_schools(id) on delete cascade,
  -- E.164, so a number is storable once and dialable by anything. The importer normalises
  -- 10- and 11-digit US numbers into this shape and rejects what it cannot read, rather than
  -- storing '(772) 562-1963' and hoping the dialer copes.
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  contact_name text not null default '' check (char_length(contact_name) <= 120),
  -- 'Mother', 'Grandfather', 'Guardian' -- as the family said it, not a fixed list.
  relationship text not null default '' check (char_length(relationship) <= 60),
  -- Which family member to try first.
  priority smallint not null default 1 check (priority between 1 and 9),
  voice_ok boolean not null default false,
  sms_ok boolean not null default false,
  preferred_language text not null default '' check (char_length(preferred_language) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, phone)
);
create index if not exists student_family_contacts_school_idx
  on public.student_family_contacts (school_id, student_id, priority);

alter table public.student_family_contacts enable row level security;
revoke all on public.student_family_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.student_family_contacts to service_role;

-- ---------------------------------------------------------------------------
-- 3. Student attendance.
-- ---------------------------------------------------------------------------
-- One row per child per school day, and only once somebody has said something about that day.
-- No row means attendance has not been taken, which is a different fact from 'present' and the
-- dashboard needs to tell them apart -- the same choice the staff board already makes between
-- 'no check-in' and 'told us'.
--
-- Deliberately NOT mirroring the staff model, where a missing check-in defaults to absent.
-- A child is marked by an adult who looked at the room. Nothing here infers a child's absence.
create table if not exists public.student_attendance (
  school_id uuid not null references public.ap_schools(id) on delete cascade,
  student_id bigint not null references public.users(id) on delete cascade,
  day date not null,
  status text not null check (status in ('present', 'absent', 'tardy', 'excused', 'early_out', 'remote')),
  -- Why, when the status alone misleads: 'absent' covers a holiday trip and a hospital stay.
  note text not null default '' check (char_length(note) <= 300),
  -- The adult who marked it, so a correction has somebody to ask about it.
  recorded_by bigint references public.users(id) on delete set null,
  recorded_at timestamptz not null default now(),
  primary key (school_id, student_id, day)
);
create index if not exists student_attendance_day_idx
  on public.student_attendance (school_id, day desc);

alter table public.student_attendance enable row level security;
revoke all on public.student_attendance from public, anon, authenticated;
grant select, insert, update, delete on public.student_attendance to service_role;

-- ---------------------------------------------------------------------------
-- 4. The weekly gradebook.
-- ---------------------------------------------------------------------------
-- Math, ELA and vocabulary, uploaded once a week. This is deliberately not a full gradebook
-- with assignments, categories and weightings: what was asked for is the weekly number a
-- principal looks at to find children who are slipping, and a smaller table that answers that
-- can grow an assignments table later without being rewritten.
--
-- week_of is the Monday of the week, so a week has one key whatever day it is entered.
create table if not exists public.student_weekly_grades (
  school_id uuid not null references public.ap_schools(id) on delete cascade,
  student_id bigint not null references public.users(id) on delete cascade,
  week_of date not null,
  subject text not null check (subject in ('math', 'ela', 'vocabulary')),
  -- Percent, because that is what the teachers already send. A letter grade can be derived
  -- from it; a percent cannot be recovered from a letter.
  score numeric(5,2) check (score >= 0 and score <= 100),
  -- For a week a child could not be graded (absent all week, newly enrolled) -- recorded as a
  -- fact rather than left as a gap that looks like a missing upload.
  not_graded boolean not null default false,
  note text not null default '' check (char_length(note) <= 300),
  recorded_by bigint references public.users(id) on delete set null,
  recorded_at timestamptz not null default now(),
  primary key (school_id, student_id, week_of, subject),
  -- A row says a number or says why there is not one. Never both, never neither.
  check ((score is not null) <> not_graded)
);
create index if not exists student_weekly_grades_week_idx
  on public.student_weekly_grades (school_id, week_of desc, subject);

alter table public.student_weekly_grades enable row level security;
revoke all on public.student_weekly_grades from public, anon, authenticated;
grant select, insert, update, delete on public.student_weekly_grades to service_role;
