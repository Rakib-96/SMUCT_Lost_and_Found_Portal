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
drop policy if exists "Items are public to read" on public.items;
create policy "Items are public to read"
  on public.items for select to anon, authenticated
  using (
    approval_status = 'Approved'
    or user_id = (select auth.uid())
    or public.is_admin()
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
