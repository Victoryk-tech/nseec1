-- Content management (replaces Sanity): news articles, press releases,
-- categories, tags, authors, news sources and the schools directory.
--
-- One `posts` table serves every post type (like WordPress post types):
--   type = 'news'          full articles written in the dashboard (rich text body)
--   type = 'press-release' NSSEC coverage on external outlets (source link + summary)
-- Bodies are stored as sanitized HTML (body_html) with a pre-built table of
-- contents (toc) and reading time, so public pages render server-side.

-- ── Taxonomy & people ──────────────────────────────────────────────────────
create table authors (
  id                   text primary key default nssec_object_id(),
  name                 text not null,
  slug                 text not null unique,
  role                 text,
  bio                  text,
  image_url            text,
  image_cloudinary_id  text,
  legacy_id            text unique,          -- Sanity _id, for idempotent imports
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table categories (
  id           text primary key default nssec_object_id(),
  title        text not null,
  slug         text not null unique,
  description  text,
  legacy_id    text unique,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table tags (
  id           text primary key default nssec_object_id(),
  title        text not null,
  slug         text not null unique,
  description  text,
  scope        text,                          -- optional grouping (e.g. "news")
  legacy_id    text unique,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table news_sources (
  id           text primary key default nssec_object_id(),
  name         text not null,
  domain       text,
  website      text,
  legacy_id    text unique,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index news_sources_domain_key on news_sources (lower(domain)) where domain is not null;

-- ── Posts ──────────────────────────────────────────────────────────────────
create table posts (
  id                            text primary key default nssec_object_id(),
  type                          text not null check (type in ('news', 'press-release')),
  status                        text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  title                         text not null check (char_length(title) between 1 and 300),
  slug                          text not null,
  excerpt                       text,                 -- card / list teaser
  summary                       text,                 -- lead paragraph under the headline
  body_html                     text not null default '',
  toc                           jsonb not null default '[]' check (jsonb_typeof(toc) = 'array'),
  reading_time                  integer not null default 1,

  featured_media_type           text not null default 'image' check (featured_media_type in ('image', 'video', 'none')),
  featured_image_url            text,
  featured_image_cloudinary_id  text,
  featured_image_alt            text,
  featured_video                jsonb,                -- { url, provider, thumbnail, caption }
  gallery                       jsonb not null default '[]' check (jsonb_typeof(gallery) = 'array'),

  author_id                     text references authors (id) on delete set null,
  hashtags                      text[] not null default '{}',
  featured                      boolean not null default false,
  breaking                      boolean not null default false,
  trending                      boolean not null default false,

  -- Press releases: where the coverage was published
  source_id                     text references news_sources (id) on delete set null,
  source_name                   text,
  source_domain                 text,
  source_url                    text,
  url_metadata                  jsonb,                -- { title, description, image, siteName, favicon }
  sub_category                  text,

  -- Engagement
  views                         integer not null default 0,
  likes                         integer not null default 0,
  shares                        integer not null default 0,

  -- SEO overrides (fall back to title / excerpt / featured image)
  seo_title                     text,
  seo_description               text,
  seo_keywords                  text[] not null default '{}',
  og_image_url                  text,

  published_at                  timestamptz,
  created_by                    text references users (id) on delete set null,
  updated_by                    text references users (id) on delete set null,
  legacy_id                     text unique,
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now(),
  search                        tsvector generated always as (
                                  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                                  setweight(to_tsvector('english', coalesce(excerpt, '') || ' ' || coalesce(summary, '')), 'B')
                                ) stored,
  constraint posts_type_slug_key unique (type, slug)
);
create index posts_public_idx on posts (type, published_at desc) where status = 'published';
create index posts_status_idx on posts (status, updated_at desc);
create index posts_author_idx on posts (author_id);
create index posts_search_idx on posts using gin (search);

create table post_categories (
  post_id      text not null references posts (id) on delete cascade,
  category_id  text not null references categories (id) on delete cascade,
  position     integer not null default 0,
  primary key (post_id, category_id)
);
create index post_categories_category_idx on post_categories (category_id);

create table post_tags (
  post_id   text not null references posts (id) on delete cascade,
  tag_id    text not null references tags (id) on delete cascade,
  position  integer not null default 0,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on post_tags (tag_id);

-- ── Schools directory ──────────────────────────────────────────────────────
create table schools (
  id          text primary key default nssec_object_id(),
  name        text not null,
  slug        text not null unique,
  state       text not null,
  lga         text,
  type        text,          -- e.g. Senior Secondary, Technical, Model
  ownership   text check (ownership in ('Federal', 'State', 'Private', 'Community', 'Mission', '') or ownership is null),
  status      text not null default 'active' check (status in ('active', 'inactive')),
  address     text,
  phone       text,
  email       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index schools_state_idx on schools (state, name);
create index schools_name_trgm_idx on schools (lower(name));

-- ── Triggers & security ────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['authors', 'categories', 'tags', 'news_sources', 'posts', 'schools']
  loop
    execute format(
      'create trigger %1$s_touch_updated_at before update on %1$I for each row execute function nssec_touch_updated_at()', t);
  end loop;
  foreach t in array array['authors', 'categories', 'tags', 'news_sources', 'posts', 'post_categories', 'post_tags', 'schools']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
