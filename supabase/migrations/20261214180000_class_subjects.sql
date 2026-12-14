-- Which subjects a class is graded on (Dec 14, 2026).
--
-- student_weekly_grades has allowed five subjects since Dec 1 and nothing has ever written to it.
-- Before anything can, one question has to be answerable: when a teacher opens their gradebook,
-- which boxes do they see?
--
-- At Saint Peter's the answer differs by room. K-2 has one teacher per child, so that teacher enters
-- everything. Grades 3-6 share three teachers: Green takes math and science, Morgan takes ELA,
-- vocabulary and social studies, Mack takes VIC and IXL and grades none of it. The school website
-- answers this by comparing the signed-in teacher's email address against two hardcoded sets --
-- which works for exactly one school and breaks the first time either of them changes address.
--
-- The fact being encoded there is not "Karen Green is a maths teacher". It is "this class is graded
-- on maths and science". That belongs on the class, where it survives a teacher leaving, a class
-- being handed over, and a school that splits its subjects some entirely different way.
alter table public.classes add column if not exists subjects text[];

-- NULL means every subject, which is the right default for the common case: a single teacher with a
-- single class of children they teach all day. A school only fills this in where it departs from
-- that, so most schools never touch it.
alter table public.classes drop constraint if exists classes_subjects_check;
alter table public.classes add constraint classes_subjects_check check (
  subjects is null or (
    array_length(subjects, 1) between 1 and 5
    and subjects <@ array['math', 'ela', 'vocabulary', 'science', 'social_studies']::text[]
    -- No duplicates: a class graded on maths twice would double its own completion count.
    and array_length(subjects, 1) = (select count(distinct s) from unnest(subjects) as s)
  )
);
