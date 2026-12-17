-- A school owns modules (Dec 17, 2026).
--
-- AskVic is sold piece by piece: a school may want attendance and the gradebook and not discipline,
-- and a school that already has a website just wants to add a link to the one part it bought.
-- Nothing in the database can express that today.
--
-- ap_entitlements is the closest thing and it is not it: it is keyed on auth_user_id with a
-- school_limit, so it says "this PERSON may run the leadership tools for up to N schools". It is a
-- seat licence for a principal, not a statement about what a school has bought. There is no row
-- anywhere that means "Hope Charter has attendance but not discipline".
--
-- This is that row. It is deliberately the same shape as the tenancy spine: small, additive, and
-- the thing every module built from here plugs into, so the gate does not have to be retrofitted
-- across eight modules later.

create table if not exists public.school_modules (
  school_id   uuid not null references public.ap_schools(id) on delete cascade,
  module      text not null,
  status      text not null default 'active' check (status in ('active', 'trial', 'suspended')),
  expires_at  timestamptz,
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (school_id, module)
);

-- on delete cascade here, unlike the tenancy spine: this row is a licence, not a record about a
-- child. If the school is gone the licence is meaningless, and there is nothing to recover.

create index if not exists school_modules_school_idx on public.school_modules (school_id);

-- The default has to be "everything on", and this is the column that makes that safe.
--
-- If an absent row meant "not bought", then deploying this would switch off the gradebook for
-- Saint Peter's and for the founder schools the moment it landed -- the exact kind of silent
-- breakage that is not allowed here. If an absent row always meant "bought", the gate would never
-- do anything.
--
-- So enforcement is explicit and per school. Every school that exists today keeps everything,
-- because false is the default. A school that buys two modules gets rows for those two and this
-- flag set to true, and only then does the absence of a row mean anything.
alter table public.ap_schools add column if not exists modules_enforced boolean not null default false;

comment on table public.school_modules is
  'What a school has bought. Only consulted when ap_schools.modules_enforced is true.';
