create table public.reminder_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  reminder_time time not null default '20:00',
  timezone text not null default 'MST'
);

alter table public.reminder_preferences enable row level security;

create policy "Users can view their own reminder preferences"
  on public.reminder_preferences for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own reminder preferences"
  on public.reminder_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own reminder preferences"
  on public.reminder_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.reminder_preferences to authenticated;

create table public.reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  resend_email_id text,
  created_at timestamptz not null default now(),
  lease_until timestamptz,
  lease_token uuid,
  last_error text,
  unique (user_id, local_date)
);

alter table public.reminder_deliveries enable row level security;

create or replace function public.claim_reminder_deliveries(
  batch_size integer default 30
)
returns table (
  delivery_id uuid,
  claim_token uuid,
  recipient text,
  reminder_date date
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.reminder_deliveries (user_id, local_date)
  select preferences.user_id, candidate.reminder_date
  from public.reminder_preferences as preferences
  join auth.users as users on users.id = preferences.user_id
  join pg_catalog.pg_timezone_names as zones on zones.name = preferences.timezone
  cross join lateral (
    select now() at time zone zones.name as local_now
  ) as clock
  cross join lateral (
    values (clock.local_now::date), (clock.local_now::date - 1)
  ) as candidate(reminder_date)
  where preferences.enabled = true
    and users.email is not null
    and users.email_confirmed_at is not null
    and clock.local_now >= candidate.reminder_date + preferences.reminder_time
    and clock.local_now < candidate.reminder_date + preferences.reminder_time + interval '2 hours'
  on conflict on constraint reminder_deliveries_user_id_local_date_key do nothing;

  return query
  with selected as (
    select deliveries.id
    from public.reminder_deliveries as deliveries
    join public.reminder_preferences as preferences on preferences.user_id = deliveries.user_id
    join auth.users as users on users.id = deliveries.user_id
    join pg_catalog.pg_timezone_names as zones on zones.name = preferences.timezone
    where deliveries.status = 'pending'
      and preferences.enabled = true
      and users.email is not null
      and users.email_confirmed_at is not null
      and deliveries.created_at > now() - interval '2 hours'
      and (deliveries.lease_until is null or deliveries.lease_until < now())
      and (now() at time zone zones.name) >= deliveries.local_date + preferences.reminder_time
      and (now() at time zone zones.name) < deliveries.local_date + preferences.reminder_time + interval '2 hours'
    order by deliveries.created_at, deliveries.id
    for update of deliveries skip locked
    limit greatest(1, least(batch_size, 30))
  ),
  claimed as (
    update public.reminder_deliveries as deliveries
    set lease_token = gen_random_uuid(),
        lease_until = now() + interval '5 minutes',
        attempts = deliveries.attempts + 1
    from selected
    where deliveries.id = selected.id
    returning deliveries.id, deliveries.lease_token, deliveries.user_id, deliveries.local_date
  )
  select claimed.id, claimed.lease_token, users.email::text, claimed.local_date
  from claimed
  join auth.users as users on users.id = claimed.user_id;
end;
$$;

revoke all on function public.claim_reminder_deliveries(integer)
  from public, anon, authenticated;
grant execute on function public.claim_reminder_deliveries(integer) to service_role;

create or replace function public.finish_reminder_delivery(
  delivery_id uuid,
  claim_token uuid,
  outcome text,
  email_id text default null,
  failure_message text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  if outcome is null or outcome not in ('sent', 'pending', 'failed') then
    raise exception 'Invalid reminder delivery outcome';
  end if;

  if outcome = 'sent' and (email_id is null or email_id = '') then
    raise exception 'A Resend email ID is required for a sent reminder';
  end if;

  update public.reminder_deliveries as deliveries
  set status = outcome,
      resend_email_id = email_id,
      last_error = left(failure_message, 500),
      lease_until = case
        when outcome = 'pending' then now() + interval '5 minutes'
        else null
      end,
      lease_token = null
  where deliveries.id = delivery_id
    and deliveries.lease_token = claim_token
    and deliveries.status = 'pending';

  get diagnostics updated_count = row_count;
  return updated_count = 1;
end;
$$;

revoke all on function public.finish_reminder_delivery(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.finish_reminder_delivery(uuid, uuid, text, text, text)
  to service_role;

create or replace function public.is_supported_reminder_timezone(zone_name text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from pg_catalog.pg_timezone_names where name = zone_name
  );
$$;

revoke all on function public.is_supported_reminder_timezone(text) from public, anon;
grant execute on function public.is_supported_reminder_timezone(text)
  to authenticated, service_role;

create or replace function public.validate_reminder_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_supported_reminder_timezone(new.timezone) then
    raise exception 'Invalid reminder time zone';
  end if;
  return new;
end;
$$;

create trigger validate_reminder_timezone
before insert or update of timezone on public.reminder_preferences
for each row execute function public.validate_reminder_timezone();
