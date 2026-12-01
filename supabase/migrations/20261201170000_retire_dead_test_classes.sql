-- Retiring dead test and superseded classes (Dec 1, 2026). Applied to production as
-- migration retire_dead_test_classes_20261201.
--
-- KEPT, despite looking like test data: classes 45, 49, 50 (8FDMCQH, DLZ8VLV, W39BVXM) and
-- their four demo children. They are wired into vic_rooms 'VIC Tutorial Room (practice)',
-- code TUTOR2, which /help/tutorial tells teachers to use before touching a real class.
-- Deleting them would have broken a live onboarding feature.
--
-- ALSO KEPT, and worth a human decision rather than a guess: ESE26 (ESE Support),
-- VPKE26/VPKM26 (VPK) and the two grade 4/5 'Science' classes are all empty, but they are
-- real classes somebody created on purpose, not tests.

create table if not exists public.classes_backup_20261201 as
  select * from public.classes where id in (1, 13, 18, 23, 24, 25, 30, 31);
create table if not exists public.enrollments_backup_20261201 as
  select * from public.enrollments where class_id in (1, 13, 18, 23, 24, 25, 30, 31);

-- Two April experiments, occupied only by Jake Student, Sally Test and george testman --
-- all already enrollment_status 'test' with no state_student_id.
delete from public.enrollments where class_id in (1, 13);
delete from public.classes where id in (1, 13);

-- The six '(old)' classes, superseded on Oct 22 by the combined 3/4, 4/5 and 5 classes.
delete from public.enrollments where class_id in (18, 23, 24, 25, 30, 31);
delete from public.classes where id in (18, 23, 24, 25, 30, 31);

-- Archived, not deleted: a hard delete leaves an orphaned auth.users account that cannot be
-- cleaned up from SQL, and role 'archived' is the pattern this database already uses.
update public.users set role = 'archived'
 where id in (2, 84, 182) and enrollment_status = 'test';
