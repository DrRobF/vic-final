-- Who may see a child (Dec 18, 2026).
--
-- A family portal rests on one question that has to be answered exactly: which grown-up may look
-- at which child. Get it slightly wrong and a parent sees another family's attendance, which is
-- the kind of mistake a school does not get a second chance at.
--
-- Two decisions are worth stating because both could have gone the other way.
--
-- GUARDIANS ARE NOT IN public.users. A guardian has a Supabase auth account and no profile row.
-- Every query in AskVic that looks for people reaches for public.users -- class lists, staff
-- boards, the roster importer, the gradebook -- and each one filters by role. Adding a 'guardian'
-- role means every one of those queries is now one forgotten filter away from showing a parent
-- where a staff list should be. Keeping guardians out of that table entirely means the mistake
-- cannot be made, at the cost of resolving them by their verified email instead of by an id.
--
-- THE LINK IS BY EMAIL, AND THE EMAIL MUST BE VERIFIED AT READ TIME. A school types a guardian's
-- address; the guardian proves it with a sign-in link. Until Supabase says the address is
-- confirmed, the link grants nothing -- otherwise typing a neighbour's address into the roster
-- would be enough to read their child's record.

create table if not exists public.student_guardians (
  school_id    uuid not null references public.ap_schools(id) on delete cascade,
  student_id   bigint not null references public.users(id) on delete cascade,
  email        text not null,
  name         text not null default '',
  relationship text not null default '',
  can_view     boolean not null default true,
  invited_at   timestamptz not null default now(),
  linked_at    timestamptz,
  created_by   bigint references public.users(id) on delete set null,
  primary key (school_id, student_id, email),
  check (email = lower(email)),
  check (position('@' in email) > 1)
);

-- The read path is "given this signed-in email, which children?", so that is the index.
create index if not exists student_guardians_email_idx on public.student_guardians (email) where can_view;
create index if not exists student_guardians_student_idx on public.student_guardians (school_id, student_id);

-- can_view rather than deleting the row: a separated parent whose access is withdrawn is a thing
-- schools handle carefully and sometimes reverse, and a deleted row loses who was linked and when.
comment on column public.student_guardians.can_view is
  'False withdraws access without losing the record that this person was linked.';

alter table public.student_guardians enable row level security;
