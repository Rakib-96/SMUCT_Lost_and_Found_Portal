-- One-time migration for existing Supabase projects:
-- Adds admin approval workflow for submitted lost/found posts.

-- 1. Add columns (existing rows stay 'Approved' so current feed posts remain visible)
alter table public.items
  add column if not exists approval_status text not null default 'Approved'
    check (approval_status in ('Pending', 'Approved', 'Rejected'));

alter table public.items
  add column if not exists approval_note text not null default '';

-- 2. New posts default to 'Pending' until an Admin approves them
alter table public.items
  alter column approval_status set default 'Pending';

-- 3. Block non-admins from changing approval_status or approval_note on UPDATE
create or replace function public.protect_item_approval_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.approval_status is distinct from old.approval_status
       or new.approval_note is distinct from old.approval_note then
      raise exception 'Only administrators can approve or reject posts.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_item_approval_fields on public.items;
create trigger trg_protect_item_approval_fields
  before update on public.items
  for each row execute procedure public.protect_item_approval_fields();

-- 4. Public only sees Approved posts; owners see their own Pending/Rejected posts; Admins see all
create or replace function public.is_approved_claimant_for_item(target_item_id text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.claims c
    where c.item_id = target_item_id
      and c.user_id = (select auth.uid())
      and c.status = 'Approved'
  );
$$;
revoke all on function public.is_approved_claimant_for_item(text) from public;
grant execute on function public.is_approved_claimant_for_item(text) to anon, authenticated;

drop policy if exists "Items are public to read" on public.items;
create policy "Items are public to read"
  on public.items for select to anon, authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      approval_status = 'Approved'
      and (
        status <> 'resolved'
        or public.is_approved_claimant_for_item(items.id)
      )
    )
  );

-- 5. Non-admins can only INSERT new posts with approval_status = 'Pending'
drop policy if exists "Owners can create items" on public.items;
create policy "Owners can create items"
  on public.items for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and owner_id = (
      select student_id from public.profiles where id = (select auth.uid())
    )
    and (
      public.is_admin()
      or (approval_status = 'Pending' and approval_note = '')
    )
  );
