-- Student attendance as a record a school can stand behind (Dec 17, 2026).
--
-- The daily register already exists: a teacher marks children present or absent and the mark is
-- stored. That is enough to answer "who is here today" and nothing else. What a school actually
-- needs attendance FOR is the other questions -- which children are slipping toward chronic
-- absence, which absences have a note and which do not, and whether today's numbers are final or
-- still half-collected.
--
-- Saint Peter's website already answers all of that, and this is a port of its model rather than a
-- fresh design, because that model has been through a real school year and this one has not.
-- Three ideas from it are worth stating plainly, because each one is a thing a naive attendance
-- table gets wrong.
--
-- 1. WHAT HAPPENED AND WHETHER IT WAS EXCUSED ARE DIFFERENT FACTS, ARRIVING AT DIFFERENT TIMES.
--    The current table has 'excused' sitting in the same column as 'absent', which forces a
--    teacher to know on Monday morning something they usually learn on Thursday, when the note
--    comes in. So the mark says present/absent/tardy, and a separate documentation status says
--    none/pending/excused/unexcused. An absence starts pending and is classified later by whoever
--    opens the envelope.
--
-- 2. A MARK IS NOT OFFICIAL UNTIL THE DAY IS FINALISED. A register half-taken at 9:05 is not the
--    same as the day's record. Thresholds, letters and anything a parent might be shown count
--    finalised marks only, which is also what makes "which rooms have not submitted yet" a
--    question the office can ask.
--
-- 3. A SCHOOL THAT JOINS IN JANUARY HAS HALF A YEAR OF HISTORY SOMEWHERE ELSE. Without a way to
--    carry it in, AskVic would tell that school every child has perfect attendance, which is worse
--    than useless -- it is confidently wrong about the exact children who need attention most.
--    Baselines are that way in.

-- ---------------------------------------------------------------------------
-- 1. The mark, and the documentation that arrives after it.
-- ---------------------------------------------------------------------------
alter table public.student_attendance add column if not exists documentation_status text not null default 'none';
alter table public.student_attendance add column if not exists documentation_method text not null default '';
alter table public.student_attendance add column if not exists documentation_received_on date;
alter table public.student_attendance add column if not exists finalized_at timestamptz;
alter table public.student_attendance add column if not exists finalized_by bigint references public.users(id) on delete set null;

alter table public.student_attendance drop constraint if exists student_attendance_documentation_status_check;
alter table public.student_attendance add constraint student_attendance_documentation_status_check
  check (documentation_status in ('none', 'pending', 'excused', 'unexcused'));

alter table public.student_attendance drop constraint if exists student_attendance_documentation_method_check;
alter table public.student_attendance add constraint student_attendance_documentation_method_check
  check (documentation_method in ('', 'note', 'call', 'email', 'portal', 'medical', 'other'));

-- 'excused' leaves the mark column, because it was never a kind of attendance -- it is a judgment
-- about an absence. Safe to tighten: the table is empty, which was checked before this ran.
alter table public.student_attendance drop constraint if exists student_attendance_status_check;
alter table public.student_attendance add constraint student_attendance_status_check
  check (status in ('present', 'absent', 'tardy', 'early_out', 'remote'));

-- Only an absence can carry documentation. A present child with a doctor's note is just present.
alter table public.student_attendance drop constraint if exists student_attendance_documentation_fits_mark;
alter table public.student_attendance add constraint student_attendance_documentation_fits_mark
  check (documentation_status = 'none' or status in ('absent', 'tardy', 'early_out'));

create index if not exists student_attendance_day_idx on public.student_attendance (school_id, day);
create index if not exists student_attendance_pending_idx on public.student_attendance (school_id, documentation_status)
  where documentation_status = 'pending';

-- ---------------------------------------------------------------------------
-- 2. Did this room take the register, and is the day closed?
-- ---------------------------------------------------------------------------
-- Without this row there is no difference between "every child present" and "nobody has marked
-- anything yet", and the office cannot tell which rooms to chase. It is the single most useful
-- thing on the school website's attendance dashboard.
create table if not exists public.student_attendance_days (
  school_id    uuid not null references public.ap_schools(id) on delete cascade,
  class_id     bigint not null references public.classes(id) on delete cascade,
  day          date not null,
  submitted_at timestamptz,
  submitted_by bigint references public.users(id) on delete set null,
  finalized_at timestamptz,
  finalized_by bigint references public.users(id) on delete set null,
  primary key (school_id, class_id, day)
);
create index if not exists student_attendance_days_day_idx on public.student_attendance_days (school_id, day);

-- ---------------------------------------------------------------------------
-- 3. Days that are not school days.
-- ---------------------------------------------------------------------------
-- A snow day is not 300 absences. Weekends come from the calendar; everything else -- holidays,
-- teacher days, a hurricane -- is a school's own list, which is why it cannot be hardcoded.
create table if not exists public.school_closures (
  school_id uuid not null references public.ap_schools(id) on delete cascade,
  day       date not null,
  reason    text not null default '',
  primary key (school_id, day)
);

-- ---------------------------------------------------------------------------
-- 4. History from before AskVic.
-- ---------------------------------------------------------------------------
-- prior_absences and prior_unexcused are what the school's previous system said, and
-- coverage_through is the last day that total covers. Marks on or before that date are ignored
-- when counting, so importing history and then also importing marks cannot double-count a child.
--
-- classification_known is the honest flag: plenty of exports give a total absence count and no
-- excused/unexcused split. Saying so beats inventing the split, and the screen can show "17
-- absences, excused/unexcused unknown before 5 Jan" rather than a number that implies more than
-- the school actually knows.
create table if not exists public.student_attendance_baselines (
  school_id            uuid not null references public.ap_schools(id) on delete cascade,
  student_id           bigint not null references public.users(id) on delete cascade,
  prior_absences       integer not null default 0 check (prior_absences >= 0),
  prior_unexcused      integer not null default 0 check (prior_unexcused >= 0),
  coverage_through     date not null,
  classification_known boolean not null default true,
  source               text not null default '',
  created_at           timestamptz not null default now(),
  primary key (school_id, student_id),
  check (prior_unexcused <= prior_absences)
);

-- ---------------------------------------------------------------------------
-- 5. What the thresholds count from.
-- ---------------------------------------------------------------------------
-- Thresholds at 3, 5 and 10 absences are counted from a start date, not from the first day of the
-- year. A school needs to be able to move that line: after an intervention, at the start of a
-- semester, or when a child's plan is agreed and everyone starts again from zero. Without it the
-- 10-day alert fires once in February and is useless for the rest of the year.
create table if not exists public.school_attendance_monitoring (
  school_id  uuid not null references public.ap_schools(id) on delete cascade,
  starts_on  date not null,
  label      text not null default '',
  created_at timestamptz not null default now(),
  primary key (school_id, starts_on)
);

alter table public.student_attendance_days enable row level security;
alter table public.school_closures enable row level security;
alter table public.student_attendance_baselines enable row level security;
alter table public.school_attendance_monitoring enable row level security;
