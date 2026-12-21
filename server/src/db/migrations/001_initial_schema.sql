-- NSSEC — initial Supabase/Postgres schema (replaces the MongoDB collections).
--
-- Conventions
--   * ids are 24-char hex strings (same shape as Mongo ObjectIds) so migrated
--     rows keep their ids and existing links / validators keep working.
--   * snake_case columns; the API layer maps them back to the camelCase JSON
--     the dashboard already consumes.
--   * Files live in Cloudinary; tables store the secure URL + public_id.
--   * Row Level Security is ON for every table with no policies: Supabase's
--     public REST API (anon/authenticated keys) can read nothing. The Express
--     server connects as the database owner and is unaffected.

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function nssec_object_id() returns text
language sql volatile as $$
  select substr(replace(gen_random_uuid()::text, '-', ''), 1, 24)
$$;

create or replace function nssec_touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ── Users & sessions ───────────────────────────────────────────────────────
create table users (
  id                        text primary key default nssec_object_id(),
  name                      text not null,
  email                     text not null,
  password_hash             text not null,
  role                      text not null default 'viewer'
                              check (role in ('superAdmin', 'admin', 'editor', 'viewer')),
  avatar                    text,
  is_active                 boolean not null default true,
  last_login                timestamptz,
  login_count               integer not null default 0,
  password_changed_at       timestamptz,
  password_reset_token      text,
  password_reset_expires    timestamptz,
  department                text,
  phone                     text,
  requires_password_change  boolean not null default false,
  mfa_code                  text,
  mfa_code_expires          timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create unique index users_email_key on users (lower(email));
create index users_role_idx on users (role) where is_active;

-- Refresh tokens are stored as SHA-256 hashes, never in plain text.
create table refresh_tokens (
  id          text primary key default nssec_object_id(),
  user_id     text not null references users (id) on delete cascade,
  token_hash  text not null unique,
  device      text,
  created_at  timestamptz not null default now()
);
create index refresh_tokens_user_idx on refresh_tokens (user_id, created_at);

-- ── Contacts ───────────────────────────────────────────────────────────────
create table contacts (
  id           text primary key default nssec_object_id(),
  name         text not null,
  email        text not null,
  subject      text not null,
  message      text not null,
  status       text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  ip_address   text,
  user_agent   text,
  notes        text,
  assigned_to  text references users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index contacts_status_idx on contacts (status);
create index contacts_email_idx on contacts (lower(email));
create index contacts_created_idx on contacts (created_at desc);

create table contact_replies (
  id          text primary key default nssec_object_id(),
  contact_id  text not null references contacts (id) on delete cascade,
  message     text not null,
  sent_by     text references users (id) on delete set null,
  sent_at     timestamptz not null default now()
);
create index contact_replies_contact_idx on contact_replies (contact_id, sent_at);

-- ── Newsletter subscribers ─────────────────────────────────────────────────
create table subscribers (
  id                 text primary key default nssec_object_id(),
  name               text,
  email              text not null,
  status             text not null default 'active'
                       check (status in ('active', 'unsubscribed', 'bounced', 'pending')),
  source             text default 'website',
  tags               text[] not null default '{}',
  unsubscribe_token  text not null default gen_random_uuid()::text,
  unsubscribed_at    timestamptz,
  notes              text,
  ip_address         text,
  email_count        integer not null default 0,
  last_email_sent    timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index subscribers_email_key on subscribers (lower(email));
create unique index subscribers_unsubscribe_token_key on subscribers (unsubscribe_token);
create index subscribers_status_idx on subscribers (status);
create index subscribers_created_idx on subscribers (created_at desc);

-- ── Media library (files in Cloudinary) ────────────────────────────────────
create table media (
  id             text primary key default nssec_object_id(),
  title          text not null,
  description    text,
  type           text not null check (type in ('image', 'video', 'document', 'audio')),
  cloudinary_id  text not null,
  url            text not null,
  secure_url     text,
  format         text,
  size           bigint,
  width          integer,
  height         integer,
  duration       double precision,
  folder         text default 'nssec',
  tags           text[] not null default '{}',
  alt            text,
  uploaded_by    text references users (id) on delete set null,
  is_public      boolean not null default true,
  usage_count    integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index media_type_idx on media (type);
create index media_uploaded_by_idx on media (uploaded_by);
create index media_tags_idx on media using gin (tags);
create index media_created_idx on media (created_at desc);

-- ── Photo gallery ──────────────────────────────────────────────────────────
-- images: [{ imageUrl, cloudinaryId, caption, altText, order }]
-- videos: [{ videoUrl, cloudinaryId, caption }]
create table gallery_albums (
  id                       text primary key default nssec_object_id(),
  title                    text not null,
  slug                     text not null unique,
  description              text not null default '' check (char_length(description) <= 1000),
  images                   jsonb not null default '[]' check (jsonb_typeof(images) = 'array'),
  videos                   jsonb not null default '[]' check (jsonb_typeof(videos) = 'array'),
  thumbnail_url            text not null default '',
  thumbnail_cloudinary_id  text not null default '',
  hashtags                 text[] not null default '{}',
  views                    integer not null default 0,
  featured                 boolean not null default false,
  published_at             timestamptz not null default now(),
  uploaded_by              text references users (id) on delete set null,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index gallery_albums_published_idx on gallery_albums (published_at desc, created_at desc);
create index gallery_albums_featured_idx on gallery_albums (featured) where featured;

-- Cover = first image, else first video (previously a Mongoose pre-save hook).
create or replace function nssec_gallery_thumbnail() returns trigger
language plpgsql as $$
begin
  if jsonb_array_length(new.images) > 0 then
    new.thumbnail_url := coalesce(new.images -> 0 ->> 'imageUrl', '');
    new.thumbnail_cloudinary_id := coalesce(new.images -> 0 ->> 'cloudinaryId', '');
  elsif jsonb_array_length(new.videos) > 0 then
    new.thumbnail_url := coalesce(new.videos -> 0 ->> 'videoUrl', '');
    new.thumbnail_cloudinary_id := coalesce(new.videos -> 0 ->> 'cloudinaryId', '');
  end if;
  return new;
end $$;

-- ── Publications (files in Cloudinary) ─────────────────────────────────────
create table publications (
  id                         text primary key default nssec_object_id(),
  title                      text not null,
  slug                       text not null unique,
  description                text not null check (char_length(description) <= 500),
  category                   text not null check (category in (
                               'reports', 'digest', 'research-journals', 'nssec-establishment-act',
                               'national-policy-sse', 'minimum-standards', 'implementation-guidelines')),
  author                     text,
  year_of_publication        integer,
  month_of_publication       integer check (month_of_publication between 1 and 12),
  published_at               timestamptz not null default now(),
  file_url                   text not null,
  file_cloudinary_id         text not null,
  file_size                  text,
  file_size_bytes            bigint,
  original_file_size_bytes   bigint,
  was_compressed             boolean not null default false,
  file_format                text,
  page_count                 integer,
  cover_image_url            text,
  cover_image_cloudinary_id  text,
  views                      integer not null default 0,
  download_count             integer not null default 0,
  featured                   boolean not null default false,
  tags                       text[] not null default '{}',
  uploaded_by                text references users (id) on delete set null,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);
create index publications_category_idx on publications (category);
create index publications_created_idx on publications (created_at desc);
create index publications_featured_idx on publications (featured) where featured;

-- ── Monitoring & Evaluation submissions ────────────────────────────────────
create table mande_submissions (
  id                    text primary key default nssec_object_id(),
  submission_type       text not null default 'web' check (submission_type in ('web', 'pdf')),
  status                text not null default 'pending' check (status in ('pending', 'reviewed', 'archived')),
  pdf_url               text,
  pdf_cloudinary_id     text,
  submitted_at          timestamptz not null default now(),
  reviewed_by           text references users (id) on delete set null,
  reviewed_at           timestamptz,
  admin_notes           text,

  -- Section 0: General information
  school_name           text not null,
  school_email          text,
  state                 text,
  lga                   text,
  gps                   text,
  school_address        text,
  location              text,
  session               text,
  year_established      integer,
  school_telephone      text,
  school_type           text check (school_type in ('public', 'private', '')),
  category_of_school    text check (category_of_school in ('day', 'boarding', 'day_boarding', '')),
  school_class          text check (school_class in ('boys', 'girls', 'co_education', '')),
  attendance_teaching   integer,
  attendance_non_teaching integer,

  -- Staff strength
  teaching_staff_male       integer,
  teaching_staff_female     integer,
  non_teaching_staff_male   integer,
  non_teaching_staff_female integer,
  permanent_staff           integer,
  temporary_staff           integer,

  -- Learners population
  total_boys                  integer,
  total_girls                 integer,
  learners_with_special_needs integer,
  dropout_count               integer,
  dropout_reasons             text[] not null default '{}',

  -- Section 1: Achievements & standards
  internal_exam_results   text,
  waec_results            text,
  neco_results            text,
  nbais_results           text,
  nabteb_results          text,
  waec_performance        text,
  neco_performance        text,
  nbais_performance       text,
  nabteb_performance      text,
  school_prefects         text,
  learners_rep_council    text,
  community_contribution  text,
  co_curricular_activities text,
  breaktime               text,
  orderly_movement        text,
  self_esteem_display     text,
  gender_equality         text,

  -- Section 2: Learning & environment
  classrooms_rating               integer check (classrooms_rating between 1 and 4),
  classroom_furniture             text,
  admin_block                     text,
  staff_offices                   text,
  laboratories                    text,
  sporting_facilities             text,
  clinic                          text,
  hostels                         text,
  dining_hall                     text,
  guidance_counselling_unit       text,
  guidance_counselling_personnel  text,
  library                         text,
  ict                             text,
  water_facility                  text,
  electricity_supply              text,
  alternative_power               text,
  incinerator                     text,
  school_farm                     text,
  other_revenue                   text,

  -- Section 3: Quality of care, guidance & safety
  cases_of_indiscipline       text,
  types_of_indiscipline       text[] not null default '{}',
  open_days                   text,
  extra_support               text,
  special_needs_provision     text,
  documented_school_rules     text,
  learners_safe_to_report     text,
  gender_incentives           text,
  mentor_patron               text,
  mentoring_by_teachers       text,
  security_fenced             text,
  fire_extinguishers          text,
  security_emergency_number   text,
  safe_schools_initiative     text,
  others_quality_care         text,
  school_environment          text,

  -- Section 4: Quality of teaching & learning
  lesson_plan                 text,
  learning_objectives_plan    text,
  learning_objectives_board   text,
  knowledge_of_topic          text,
  classroom_management        text,
  learning_resource           text,
  teaching_methodology        text,
  learners_participation      text,
  lesson_evaluation           text,

  -- Section 5: Curriculum & other activities
  national_curriculum               text,
  examination_syllabus              text[] not null default '{}',
  internal_exam_results_curriculum  text,
  external_exam_results             text,
  external_exam_performance         text,
  clubs_and_societies               text,
  scheme_of_work                    text,
  continuous_assessment_records     text,

  -- Section 6: Leadership & management
  vision_mission_statement  text,
  attendance_register       text,
  logbook                   text,
  reward_book               text,
  punishment_book           text,
  visitors_book             text,
  school_self_evaluation    text,
  laurels_won               text,
  recent_monitoring         text,
  recent_monitoring_year    text,
  recent_monitoring_agency  text[] not null default '{}',
  record_keeping            text,
  committee_system          text,
  monitoring_supervision    text,
  empowering_vp             text,
  teachers_motivation       text,
  principal_name            text,
  principal_phone           text,
  visit_date                timestamptz,

  -- Evaluator section
  school_does_well          text[] not null default '{}',
  areas_for_improvement     text[] not null default '{}',
  recommendations           text[] not null default '{}',
  evaluator_name            text,
  lead_evaluator_name       text,

  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  search      tsvector generated always as (
                to_tsvector('simple',
                  coalesce(school_name, '') || ' ' || coalesce(state, '') || ' ' || coalesce(evaluator_name, ''))
              ) stored
);
create index mande_created_idx on mande_submissions (created_at desc);
create index mande_state_status_idx on mande_submissions (state, status);
create index mande_status_idx on mande_submissions (status);
create index mande_search_idx on mande_submissions using gin (search);

-- ── Dashboard notifications ────────────────────────────────────────────────
create table notifications (
  id            text primary key default nssec_object_id(),
  recipient_id  text not null references users (id) on delete cascade,
  type          text not null check (type in (
                  'LOGIN', 'FAILED_LOGIN', 'PASSWORD_CHANGED', 'FIRST_LOGIN_PENDING',
                  'USER_CREATED', 'USER_UPDATED', 'USER_DELETED', 'USER_ACTIVATED', 'USER_DEACTIVATED',
                  'CONTACT_RECEIVED', 'SUBSCRIBER_JOINED', 'MANDE_SUBMITTED', 'MEDIA_UPLOADED', 'SYSTEM')),
  title         text not null,
  message       text not null,
  link          text,
  actor_id      text references users (id) on delete set null,
  actor_name    text,
  actor_role    text,
  resource      text,
  resource_id   text,
  is_read       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index notifications_recipient_idx on notifications (recipient_id, created_at desc);
create index notifications_unread_idx on notifications (recipient_id) where not is_read;

-- ── Audit log ──────────────────────────────────────────────────────────────
create table audit_logs (
  id             text primary key default nssec_object_id(),
  user_id        text references users (id) on delete set null,
  user_name      text,
  user_email     text,
  user_role      text,
  action         text not null check (action in (
                   'LOGIN', 'LOGOUT', 'FAILED_LOGIN', 'PASSWORD_RESET_REQUEST', 'PASSWORD_CHANGED',
                   'CREATE', 'READ', 'UPDATE', 'DELETE', 'UPLOAD', 'DOWNLOAD', 'EXPORT',
                   'STATUS_CHANGE', 'BULK_ACTION', 'SETTINGS_CHANGE', 'USER_ACTIVATED',
                   'USER_DEACTIVATED', 'TOKEN_REFRESH')),
  resource       text not null,
  resource_id    text,
  details        jsonb,
  ip_address     text,
  user_agent     text,
  status         text not null default 'success' check (status in ('success', 'failure')),
  error_message  text,
  duration       integer,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index audit_logs_user_idx on audit_logs (user_id, created_at desc);
create index audit_logs_action_idx on audit_logs (action);
create index audit_logs_resource_idx on audit_logs (resource);
create index audit_logs_created_idx on audit_logs (created_at desc);
create index audit_logs_status_idx on audit_logs (status);

-- ── Triggers ───────────────────────────────────────────────────────────────
create trigger gallery_albums_thumbnail before insert or update of images, videos on gallery_albums
  for each row execute function nssec_gallery_thumbnail();

do $$
declare t text;
begin
  foreach t in array array['users', 'contacts', 'subscribers', 'media', 'gallery_albums',
                           'publications', 'mande_submissions', 'notifications', 'audit_logs']
  loop
    execute format(
      'create trigger %1$s_touch_updated_at before update on %1$I for each row execute function nssec_touch_updated_at()', t);
  end loop;
end $$;

-- ── Lock down Supabase's public REST API ───────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['users', 'refresh_tokens', 'contacts', 'contact_replies', 'subscribers', 'media',
                           'gallery_albums', 'publications', 'mande_submissions', 'notifications', 'audit_logs']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
