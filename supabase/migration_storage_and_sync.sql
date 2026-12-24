-- SMUCT Lost & Found Portal — Storage Bucket & Approval Sync Migration
-- Run this script in Supabase SQL Editor if you are upgrading an existing project.
-- It is safe to re-run (idempotent).

-- 1. Ensure approval_status and approval_note columns exist on public.items
alter table public.items
  add column if not exists approval_status text not null default 'Pending';

alter table public.items
  add column if not exists approval_note text not null default '';

-- Normalize any legacy lowercase values before adding/checking constraint
update public.items
  set approval_status = initcap(lower(approval_status))
  where lower(approval_status) in ('pending', 'approved', 'rejected')
    and approval_status not in ('Pending', 'Approved', 'Rejected');

-- Ensure new rows default to 'Pending'
alter table public.items
  alter column approval_status set default 'Pending';

-- 2. Performance indexes for Public Feed, My Posts, and Admin Moderation
create index if not exists items_approval_created_idx
  on public.items (approval_status, created_at desc);

create index if not exists items_user_created_idx
  on public.items (user_id, created_at desc);

-- 3. Protect approval fields so students cannot approve/reject their own posts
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

-- 4. RLS policies for public.items
alter table public.items enable row level security;

drop policy if exists "Items are public to read" on public.items;
create policy "Items are public to read"
  on public.items for select to anon, authenticated
  using (
    approval_status = 'Approved'
    or user_id = (select auth.uid())
    or public.is_admin()
  );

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

drop policy if exists "Owners and admins can update items" on public.items;
create policy "Owners and admins can update items"
  on public.items for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Owners and admins can delete items" on public.items;
create policy "Owners and admins can delete items"
  on public.items for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- 5. Create public Supabase Storage bucket for uploaded item images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- Storage policies for item-images bucket
drop policy if exists "Item images are publicly readable" on storage.objects;
create policy "Item images are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'item-images');

drop policy if exists "Authenticated users can upload item images" on storage.objects;
create policy "Authenticated users can upload item images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners and admins can delete item images" on storage.objects;
create policy "Owners and admins can delete item images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin()
    )
  );
