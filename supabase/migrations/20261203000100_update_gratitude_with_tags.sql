-- Edit a memory and its tag assignments atomically. Uses the caller's
-- verified Supabase identity, never a client-supplied owner ID.
-- Run this migration on the same Supabase project used by the Next.js app.
create or replace function public.update_gratitude_with_tags(
  entry_id uuid,
  entry_content text,
  selected_tag_ids uuid[] default '{}'::uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  updated_id uuid;
begin
  if current_user_id is null then
    raise exception 'Not authorized';
  end if;

  if entry_content is null or length(btrim(entry_content)) = 0 then
    raise exception 'Content required';
  end if;

  -- Do not allow callers to assign IDs that are missing from the tag catalog.
  if exists (
    select 1
    from unnest(coalesce(selected_tag_ids, '{}'::uuid[])) as selected(tag_id)
    left join public.tags as tag on tag.id = selected.tag_id
    where tag.id is null
  ) then
    raise exception 'Unknown tag';
  end if;

  update public.gratitude_entry as entry
  set content = btrim(entry_content)
  where entry.id = entry_id
    and entry.owner_id = current_user_id
  returning entry.id into updated_id;

  if updated_id is null then
    raise exception 'Entry not found or not authorized';
  end if;

  delete from public.tags_entry as link
  where link.entry_id = updated_id;

  insert into public.tags_entry (entry_id, tag_id)
  select updated_id, chosen.tag_id
  from (
    select distinct tag_id
    from unnest(coalesce(selected_tag_ids, '{}'::uuid[])) as tag_ids(tag_id)
  ) as chosen;
end;
$$;

-- SECURITY DEFINER bypasses table RLS, so this function explicitly checks
-- ownership above and is callable only by authenticated users.
revoke all on function public.update_gratitude_with_tags(uuid, text, uuid[])
  from public, anon;
grant execute on function public.update_gratitude_with_tags(uuid, text, uuid[])
  to authenticated;

-- The Edit dialog reads existing tag assignments. Ensure users can read
-- their own links without exposing links for another user's memories.
alter table public.tags_entry enable row level security;

drop policy if exists "Read tag assignments for own entries"
  on public.tags_entry;
create policy "Read tag assignments for own entries"
  on public.tags_entry for select to authenticated
  using (
    exists (
      select 1 from public.gratitude_entry as entry
      where entry.id = tags_entry.entry_id
        and entry.owner_id = (select auth.uid())
    )
  );

grant select on public.tags_entry to authenticated;

-- Refresh PostgREST's function signature cache after deploying this RPC.
NOTIFY pgrst, 'reload schema';
