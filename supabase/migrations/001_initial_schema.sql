-- ============================================================
-- Nyumba.ke – Initial Database Schema
-- Kenya Real Estate Platform
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";   -- fuzzy text search

-- ─── Enums ───────────────────────────────────────────────────

create type property_type as enum (
  'apartment', 'house', 'villa', 'maisonette', 'bungalow',
  'bedsitter', 'studio', 'townhouse', 'penthouse',
  'commercial', 'land', 'office', 'warehouse'
);

create type listing_type as enum ('sale', 'rent', 'short_let');

create type property_status as enum ('active', 'pending', 'sold', 'rented', 'inactive');

create type tenure_type as enum ('freehold', 'leasehold', '99_year_lease', '999_year_lease');

create type payment_status as enum ('pending', 'completed', 'failed', 'cancelled', 'refunded');

create type sms_status as enum ('pending', 'sent', 'delivered', 'failed');

create type furnishing_type as enum ('furnished', 'semi-furnished', 'unfurnished');

-- ─── Counties of Kenya (47) ──────────────────────────────────

create table counties (
  id   serial primary key,
  name varchar(100) not null unique,
  code varchar(10)  not null unique,
  region varchar(50) -- e.g. Nairobi, Central, Coast, Rift Valley
);

-- ─── Profiles (extends auth.users) ──────────────────────────

create table profiles (
  id               uuid references auth.users on delete cascade primary key,
  full_name        varchar(255),
  phone_number     varchar(20),
  avatar_url       text,
  is_agent         boolean default false,
  is_verified      boolean default false,
  preferred_lang   varchar(5) default 'en',  -- 'en' | 'sw'
  notification_prefs jsonb default '{"sms": true, "email": true}'::jsonb,
  saved_searches   jsonb default '[]'::jsonb,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

-- ─── Agents ──────────────────────────────────────────────────

create table agents (
  id              uuid primary key default uuid_generate_v4(),
  profile_id      uuid references profiles(id) on delete cascade not null,
  agency_name     varchar(255),
  license_number  varchar(100),  -- EARB/EAK license
  bio             text,
  bio_sw          text,          -- Swahili bio
  specializations property_type[],
  counties_served int[],         -- county ids
  rating          decimal(3,2)   default 0 check (rating >= 0 and rating <= 5),
  review_count    int            default 0,
  verified_agent  boolean        default false,
  whatsapp_number varchar(20),
  website_url     text,
  logo_url        text,
  created_at      timestamptz    default now(),
  updated_at      timestamptz    default now()
);

-- ─── Properties ──────────────────────────────────────────────

create table properties (
  id               uuid primary key default uuid_generate_v4(),

  -- Core
  title            varchar(500) not null,
  title_sw         varchar(500),          -- Swahili title
  description      text,
  description_sw   text,                  -- Swahili description
  property_type    property_type not null,
  listing_type     listing_type  not null,
  status           property_status default 'active',

  -- Pricing (stored in KES – no decimals)
  price            bigint not null check (price > 0),
  price_negotiable boolean default false,
  service_charge   bigint,                -- monthly service charge KES
  deposit_months   int    default 2,      -- months deposit for rentals

  -- Location
  county_id        int references counties(id),
  constituency     varchar(255),
  ward             varchar(255),
  neighborhood     varchar(255),
  street_address   varchar(500),
  latitude         decimal(10, 8),
  longitude        decimal(11, 8),
  plus_code        varchar(50),           -- Google Plus Code

  -- Property specs
  bedrooms         smallint check (bedrooms >= 0),
  bathrooms        smallint check (bathrooms >= 0),
  toilets          smallint check (toilets  >= 0),
  size_sqm         decimal(10, 2),
  plot_size_sqm    decimal(10, 2),
  floors           smallint,
  year_built       smallint,
  parking_spaces   smallint default 0,

  -- Features & amenities
  amenities        text[] default '{}',
  nearby_amenities text[] default '{}',
  furnishing       furnishing_type,

  -- Land / legal
  tenure           tenure_type,
  title_deed_type  varchar(100),  -- e.g. 'IR', 'CR', 'LR', 'GR'

  -- Media
  cover_image_url  text,
  images           text[] default '{}',
  video_url        text,
  virtual_tour_url text,

  -- Relations
  agent_id         uuid references agents(id) on delete set null,
  owner_id         uuid references profiles(id) on delete cascade not null,

  -- Meta
  featured         boolean default false,
  verified         boolean default false,
  view_count       int     default 0,
  search_vector    tsvector generated always as (
    to_tsvector('english',
      coalesce(title, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(neighborhood, '') || ' ' ||
      coalesce(constituency, '')
    )
  ) stored,

  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

-- Full-text search index
create index properties_search_idx on properties using gin(search_vector);
-- Geo index
create index properties_geo_idx on properties (latitude, longitude);
-- Status / listing type composite index
create index properties_listing_idx on properties (listing_type, status, featured desc, created_at desc);

-- ─── Property Images ─────────────────────────────────────────

create table property_images (
  id            uuid primary key default uuid_generate_v4(),
  property_id   uuid references properties(id) on delete cascade not null,
  storage_path  text not null,   -- Supabase Storage path
  url           text not null,   -- public URL
  is_cover      boolean default false,
  display_order smallint default 0,
  created_at    timestamptz default now()
);

-- ─── Inquiries ───────────────────────────────────────────────

create table enquiries (
  id               uuid primary key default uuid_generate_v4(),
  property_id      uuid references properties(id) on delete cascade not null,
  sender_id        uuid references profiles(id) on delete set null,
  agent_id         uuid references agents(id)  on delete set null,
  full_name        varchar(255) not null,
  email            varchar(255),
  phone_number     varchar(20) not null,
  message          text,
  preferred_lang   varchar(5) default 'en',
  viewing_date     date,
  status           varchar(50) default 'new',  -- new | replied | closed
  created_at       timestamptz default now()
);

-- ─── Saved Properties ────────────────────────────────────────

create table saved_properties (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references profiles(id)    on delete cascade not null,
  property_id uuid references properties(id)  on delete cascade not null,
  created_at  timestamptz default now(),
  unique (user_id, property_id)
);

-- ─── Property Views (analytics) ──────────────────────────────

create table property_views (
  id          uuid primary key default uuid_generate_v4(),
  property_id uuid references properties(id) on delete cascade not null,
  viewer_id   uuid references profiles(id)   on delete set null,
  ip_address  inet,
  user_agent  text,
  created_at  timestamptz default now()
);

-- ─── M-Pesa Transactions ─────────────────────────────────────

create table mpesa_transactions (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid references profiles(id)   on delete set null,
  property_id           uuid references properties(id) on delete set null,

  -- Daraja STK Push fields
  merchant_request_id   varchar(255),
  checkout_request_id   varchar(255) unique,
  mpesa_receipt_number  varchar(255),

  transaction_type      varchar(100) not null,  -- viewing_fee | listing_fee | reservation | rent
  amount                bigint not null,         -- KES
  phone_number          varchar(20) not null,    -- MSISDN format 254XXXXXXXXX

  status                payment_status default 'pending',
  result_code           int,
  result_desc           text,

  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

-- ─── SMS Alerts ──────────────────────────────────────────────

create table sms_alerts (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid references profiles(id) on delete set null,
  phone_number        varchar(20) not null,  -- 254XXXXXXXXX
  message             text not null,
  alert_type          varchar(100),  -- new_listing | price_drop | enquiry_reply | viewing_reminder
  status              sms_status default 'pending',
  provider_message_id varchar(255),
  cost_kes            decimal(10, 4),
  language            varchar(5) default 'en',
  created_at          timestamptz default now()
);

-- ─── Search History (AI personalisation) ─────────────────────

create table search_history (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid references profiles(id) on delete cascade,
  query        text not null,
  language     varchar(5) default 'en',
  parsed_filters jsonb,   -- structured filters extracted by Claude
  result_count int,
  created_at   timestamptz default now()
);

-- ─── Agent Reviews ───────────────────────────────────────────

create table agent_reviews (
  id          uuid primary key default uuid_generate_v4(),
  agent_id    uuid references agents(id)    on delete cascade not null,
  reviewer_id uuid references profiles(id)  on delete set null,
  rating      smallint not null check (rating >= 1 and rating <= 5),
  comment     text,
  created_at  timestamptz default now()
);

-- ─── Triggers ────────────────────────────────────────────────

-- Auto-update updated_at
create or replace function update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_profiles
  before update on profiles
  for each row execute function update_updated_at_column();

create trigger set_updated_at_properties
  before update on properties
  for each row execute function update_updated_at_column();

create trigger set_updated_at_agents
  before update on agents
  for each row execute function update_updated_at_column();

create trigger set_updated_at_mpesa
  before update on mpesa_transactions
  for each row execute function update_updated_at_column();

-- Auto-create profile on user signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url, preferred_lang)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url',
    'en'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Update agent rating when review is added
create or replace function update_agent_rating()
returns trigger language plpgsql as $$
begin
  update agents
  set
    rating       = (select avg(rating)::decimal(3,2) from agent_reviews where agent_id = new.agent_id),
    review_count = (select count(*)                  from agent_reviews where agent_id = new.agent_id)
  where id = new.agent_id;
  return new;
end;
$$;

create trigger on_review_inserted
  after insert on agent_reviews
  for each row execute function update_agent_rating();
