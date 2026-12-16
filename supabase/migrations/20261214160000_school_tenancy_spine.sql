-- A child belongs to a school (Dec 14, 2026).
--
-- Applied to production on Dec 16 2026 as migration school_tenancy_spine. It attached all 28
-- classes, 80 enrolled children and 13 staff at Saint Peter's; the 15 rows left null are withdrawn
-- children with no class, which is the correct answer for them.
--
-- AskVic has carried two identity systems side by side. The leadership side -- ap_schools,
-- ap_memberships, ap_staff, attendance, hiring, walkthroughs -- is properly multi-tenant on a
-- school UUID and has been since it was built. The teaching side -- users, classes, enrollments,
-- lessons, VIC -- has no school concept at all. They meet at exactly one point:
-- ap_staff.auth_user_id pointing at users.auth_user_id, for staff only.
--
-- That was fine while one school used the teaching side. It stops being fine the moment a second
-- school uploads a roster: both schools' children land in the same pile of users, and every class
-- list, every roster screen and every one of the student tables added on Dec 1 -- which already
-- take a school_id -- has no way to answer "whose child is this".
--
-- This migration adds the missing column and nothing else. No behaviour changes, no screen
-- changes, no constraint that can refuse a write that works today. It is deliberately the dullest
-- possible migration, because everything else is downstream of it and this is the one that must
-- not go wrong.

-- ---------------------------------------------------------------------------
-- 1. The columns.
-- ---------------------------------------------------------------------------
-- Nullable, and they stay nullable. NULL is not a gap waiting to be filled -- it is a real and
-- supported state: the independent teacher who signed up with no school attached, who is a paying
-- customer under the single-teacher tier and must keep working exactly as they do now. A NOT NULL
-- constraint here would lock those people out, so it is not coming later either.
alter table public.classes add column if not exists school_id uuid references public.ap_schools(id) on delete set null;
alter table public.users   add column if not exists school_id uuid references public.ap_schools(id) on delete set null;

-- on delete set null, not cascade: deleting a school must never delete children's records. The
-- rows become unattached and recoverable, which is the behaviour a school would expect if an
-- account were closed in error.

create index if not exists classes_school_idx on public.classes (school_id) where school_id is not null;
create index if not exists users_school_idx   on public.users   (school_id) where school_id is not null;

-- ---------------------------------------------------------------------------
-- 2. Backfill, derived rather than assumed.
-- ---------------------------------------------------------------------------
-- The temptation here is to write Saint Peter's UUID into every existing row, because today it is
-- very nearly true. It is not exactly true -- there are independent teachers, demo accounts, and
-- a second founder school -- and a backfill that is nearly right is worse than one that leaves
-- rows alone, because nothing afterwards can tell which rows were guessed.
--
-- So every statement below derives the school from a fact already in the database, and touches
-- only rows where that fact is unambiguous. Anything it cannot prove is left NULL.

-- 2a. A class belongs to the school its teacher is on staff at.
-- Only where that teacher is active staff at exactly one school: a person on two schools' boards
-- gives no answer, so their classes are left for a human to place.
with teacher_school as (
  select s.auth_user_id, min(s.school_id::text)::uuid as school_id
  from public.ap_staff s
  where s.active and s.auth_user_id is not null
  group by s.auth_user_id
  having count(distinct s.school_id) = 1
)
update public.classes c
set school_id = t.school_id
from public.users u
join teacher_school t on t.auth_user_id = u.auth_user_id
where c.teacher_id = u.id
  and c.school_id is null;

-- 2b. A staff login belongs to the school they are on staff at, same rule.
with teacher_school as (
  select s.auth_user_id, min(s.school_id::text)::uuid as school_id
  from public.ap_staff s
  where s.active and s.auth_user_id is not null
  group by s.auth_user_id
  having count(distinct s.school_id) = 1
)
update public.users u
set school_id = t.school_id
from teacher_school t
where t.auth_user_id = u.auth_user_id
  and u.school_id is null;

-- 2c. A child belongs to the school their classes belong to.
-- Only where every class they are enrolled in agrees. A child enrolled across two schools' classes
-- is either a data error or a genuinely shared student, and both deserve a person looking at them
-- rather than this migration picking one.
with student_school as (
  select e.student_id, min(c.school_id::text)::uuid as school_id
  from public.enrollments e
  join public.classes c on c.id = e.class_id
  where c.school_id is not null
  group by e.student_id
  having count(distinct c.school_id) = 1
)
update public.users u
set school_id = s.school_id
from student_school s
where s.student_id = u.id
  and u.role = 'student'
  and u.school_id is null;

-- ---------------------------------------------------------------------------
-- 3. What this migration deliberately does NOT do.
-- ---------------------------------------------------------------------------
-- class_code stays GLOBALLY unique (classes_class_code_key). Making it unique per school instead
-- was the obvious next line and it would have broken student sign-up.
--
-- /api/validate-class-code and /api/join-class both look a code up with
-- .eq('class_code', code).maybeSingle() and no school filter -- they cannot have one, because a
-- child typing a join code has not told us their school yet; the code is how they tell us. PostgREST's
-- maybeSingle() raises on more than one row, so the first time two schools shared a code, every
-- child at both schools would get a 500 on the join screen.
--
-- A class code is an invite key, and invite keys are global by nature. The right fix for two
-- schools wanting the same code is for the importer to mint codes that do not collide, which is
-- what the roster importer now does, rather than to weaken the constraint that makes joining work.
