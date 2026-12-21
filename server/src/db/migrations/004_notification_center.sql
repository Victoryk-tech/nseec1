-- Notification centre: per-user "last seen" markers for sidebar badges, and
-- new notification types (content + security + bulk actions).

create table if not exists user_section_views (
  user_id  text not null references users (id) on delete cascade,
  section  text not null check (section in ('subscribers', 'contacts', 'audit', 'mande', 'notifications')),
  seen_at  timestamptz not null default now(),
  primary key (user_id, section)
);
alter table user_section_views enable row level security;

alter table notifications drop constraint if exists notifications_type_check;
alter table notifications add constraint notifications_type_check check (type in (
  'LOGIN', 'FAILED_LOGIN', 'PASSWORD_CHANGED', 'FIRST_LOGIN_PENDING',
  'USER_CREATED', 'USER_UPDATED', 'USER_DELETED', 'USER_ACTIVATED', 'USER_DEACTIVATED',
  'CONTACT_RECEIVED', 'SUBSCRIBER_JOINED', 'MANDE_SUBMITTED', 'MEDIA_UPLOADED', 'SYSTEM',
  'POST_PUBLISHED', 'PUBLICATION_ADDED', 'SECURITY_ALERT', 'BULK_ACTION'));

-- Fast counts for the badges.
create index if not exists contacts_new_idx on contacts (created_at desc) where status = 'new';
create index if not exists audit_logs_failures_idx on audit_logs (created_at desc) where status = 'failure';
create index if not exists mande_pending_idx on mande_submissions (created_at desc) where status = 'pending';
