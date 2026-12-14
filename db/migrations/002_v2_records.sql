-- Version 2: one practical record per learner, curriculum version and module, and the
-- accounts allowed to open the admin views. Version 1 tables are not changed.

-- data holds the learner's private draft, self-check ticks, read lessons and the one
-- submission. submitted_at repeats the submission time; once set it is never changed.
create table if not exists genie_module_records (
  intern_id    text not null references "user"(id) on delete cascade,
  curriculum   text not null,
  module       integer not null check (module >= 1),
  data         jsonb not null,
  submitted_at timestamptz,
  updated_at   timestamptz not null default now(),
  primary key (intern_id, curriculum, module)
);
create index if not exists genie_module_records_curriculum on genie_module_records (curriculum, intern_id);

-- Supervisors who may read learners' progress and submitted answers.
create table if not exists genie_admins (
  user_id    text primary key references "user"(id) on delete cascade,
  created_at timestamptz not null default now()
);
