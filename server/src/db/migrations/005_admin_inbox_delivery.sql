-- Track delivery of contact messages / M&E submissions to the NSSEC inbox so
-- nothing is lost: anything not yet delivered is (re)sent automatically.
alter table contacts
  add column if not exists admin_notified_at timestamptz,
  add column if not exists admin_notify_attempts integer not null default 0;
alter table mande_submissions
  add column if not exists admin_notified_at timestamptz,
  add column if not exists admin_notify_attempts integer not null default 0;

create index if not exists contacts_admin_pending_idx on contacts (created_at) where admin_notified_at is null;
create index if not exists mande_admin_pending_idx on mande_submissions (created_at) where admin_notified_at is null;
