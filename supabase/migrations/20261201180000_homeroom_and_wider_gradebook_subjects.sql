-- Homeroom, and five subjects instead of three (Dec 1, 2026). Applied to production as
-- migration homeroom_and_wider_gradebook_subjects.
--
-- Written for any school, not just Saint Peter's. The two shapes that have to coexist:
--   K-2 here: one teacher takes a child for everything. Homeroom is obvious.
--   3-6 here: three teachers share a child (ELA/social studies, math/science, VIC/IXL).
--     Nobody is the default owner of that child's day.
-- Other schools will have departmentalised middle grades, multi-age rooms, or one teacher per
-- child all the way up. None of that should need a code change.

-- 1. Science and social studies join the gradebook. Saint Peter's classes are already
-- 'Math & Science' and 'ELA & Social Studies', and the Lesson Designer took Florida science
-- and social studies standards in November, so a three-subject gradebook was out of date
-- before anyone typed into it.
alter table public.student_weekly_grades drop constraint if exists student_weekly_grades_subject_check;
alter table public.student_weekly_grades add constraint student_weekly_grades_subject_check
  check (subject in ('math', 'ela', 'vocabulary', 'science', 'social_studies'));

-- 2. Homeroom as a flag on the class -- not a new table, not a column on the student:
--   - A school already groups children into classes; homeroom is a property of one of those
--     groups, so it needs no second roster to keep in step.
--   - In K-2 the one class a child has IS the homeroom, so the model does not change shape
--     between grade bands.
--   - A child who moves class mid-year keeps the right homeroom automatically, because it
--     follows enrollment. A student-level column would have to be found and corrected.
alter table public.classes add column if not exists is_homeroom boolean not null default false;
create index if not exists classes_is_homeroom_idx on public.classes (is_homeroom) where is_homeroom;

-- 3. One place that answers "whose child is this, for attendance?" -- a view, so the
-- attendance screen, the gradebook, the dashboard count and any report all resolve homeroom
-- the same way. A child must not sit in two homerooms; that cannot be a table constraint, so
-- homeroom_count > 1 is surfaced here for the setup screen to refuse rather than silently
-- pick one.
create or replace view public.student_homeroom as
select
  u.id                                   as student_id,
  u.name                                 as student_name,
  u.grade_level,
  u.state_student_id,
  u.enrollment_status,
  count(*) filter (where c.is_homeroom)  as homeroom_count,
  (array_agg(c.id         order by c.id) filter (where c.is_homeroom))[1] as homeroom_class_id,
  (array_agg(c.class_name order by c.id) filter (where c.is_homeroom))[1] as homeroom_class_name,
  (array_agg(c.teacher_id order by c.id) filter (where c.is_homeroom))[1] as homeroom_teacher_id
from public.users u
left join public.enrollments e on e.student_id = u.id
left join public.classes c on c.id = e.class_id
where u.role = 'student'
group by u.id, u.name, u.grade_level, u.state_student_id, u.enrollment_status;

revoke all on public.student_homeroom from public, anon, authenticated;
grant select on public.student_homeroom to service_role;
