-- Database Schema

-- Access Table
create table public.access (
  id uuid not null,
  access_type character varying(255) not null,
  constraint access_pkey primary key (id)
) TABLESPACE pg_default;

-- Gratitude Entry Table
create table public.gratitude_entry (
  id uuid not null default gen_random_uuid (),
  owner_id uuid not null,
  content text not null,
  created timestamp with time zone not null default now(),
  constraint gratitude_entry_pkey primary key (id),
  constraint gratitude_entry_owner_id_fkey foreign KEY (owner_id) references auth.users (id) on update CASCADE on delete CASCADE
) TABLESPACE pg_default;

-- Permission Table
create table public.permission (
  id uuid not null,
  entry_id uuid not null,
  user_id uuid not null,
  access_id uuid not null,
  owner_id uuid not null,
  created date not null,
  constraint permission_pkey primary key (id)
) TABLESPACE pg_default;

-- Reminder Deliveries Table
create table public.reminder_deliveries (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  local_date date not null,
  status text not null default 'pending'::text,
  attempts integer not null default 0,
  resend_email_id text null,
  created_at timestamp with time zone not null default now(),
  lease_until timestamp with time zone null,
  lease_token uuid null,
  last_error text null,
  constraint reminder_deliveries_pkey primary key (id),
  constraint reminder_deliveries_user_id_local_date_key unique (user_id, local_date),
  constraint reminder_deliveries_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint reminder_deliveries_status_check check (
    (
      status = any (
        array['pending'::text, 'sent'::text, 'failed'::text]
      )
    )
  )
) TABLESPACE pg_default;

-- Reminder Preferences Table
create table public.reminder_preferences (
  user_id uuid not null,
  enabled boolean not null default false,
  reminder_time time without time zone not null default '20:00:00'::time without time zone,
  timezone text not null default 'America/Denver'::text,
  constraint reminder_preferences_pkey primary key (user_id),
  constraint reminder_preferences_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE
) TABLESPACE pg_default;

-- Tags Table
create table public.tags (
  id uuid not null default gen_random_uuid (),
  name character varying(255) null,
  constraint tags_pkey primary key (id)
) TABLESPACE pg_default;

-- Tags Entry Table
create table public.tags_entry (
  entry_id uuid not null,
  tag_id uuid not null,
  constraint tags_entry_pkey primary key (entry_id, tag_id)
) TABLESPACE pg_default;

