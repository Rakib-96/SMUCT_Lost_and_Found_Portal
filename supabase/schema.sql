create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  student_id text not null unique,
  full_name text not null,
  email text not null unique
    check (position('@' in email) > 1 and lower(split_part(email, '@', 2)) = 'smuct.ac.bd'),
  department text not null,
  role text not null default 'Student' check (role in ('Student', 'Staff', 'Admin')),
  avatar text,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  owner_id text not null,
  title text not null,
  subtitle text not null default '',
  status text not null check (status in ('lost', 'found', 'resolved')),
  category text not null,
  tag text not null default '',
  location text not null,
  location_group text not null default '',
  date_text text not null default '',
  time_bucket text not null default '24h',
  image text not null,
  description text not null,
  logged_by text not null default '',
  held_at text not null default '',
  verification_level text not null default 'Level 1',
  approval_status text not null default 'Pending'
    check (approval_status in ('Pending', 'Approved', 'Rejected')),
  approval_note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.claims (
  id text primary key,
  item_id text not null references public.items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_title text not null,
  item_image text not null,
  claimant_name text not null,
  claimant_id text not null,
  department text not null,
  location text not null,
  description text not null,
  evidence_name text,
  evidence_image text,
  status text not null default 'Pending'
    check (status in ('Pending', 'Approved', 'Rejected')),
  submitted_at text not null default 'Just now',
  admin_note text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'Admin'
  );
$$;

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

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.claims enable row level security;

drop policy if exists "Profiles are readable by authenticated users" on public.profiles;
create policy "Profiles are readable by authenticated users"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
revoke insert on public.profiles from anon, authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, department, avatar) on public.profiles to authenticated;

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

drop policy if exists "Claimants and admins can read claims" on public.claims;
create policy "Claimants and admins can read claims"
  on public.claims for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "Users can submit claims" on public.claims;
create policy "Users can submit claims"
  on public.claims for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and claimant_id = (
      select student_id from public.profiles where id = (select auth.uid())
    )
    and claimant_name = (
      select full_name from public.profiles where id = (select auth.uid())
    )
    and department = (
      select department from public.profiles where id = (select auth.uid())
    )
  );
drop policy if exists "Admins can update claims" on public.claims;
create policy "Admins can update claims"
  on public.claims for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create index if not exists items_created_at_idx on public.items (created_at desc);
create index if not exists claims_user_id_idx on public.claims (user_id);
create index if not exists claims_item_id_idx on public.claims (item_id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, student_id, full_name, email, department)
  values (
    new.id,
    new.raw_user_meta_data ->> 'student_id',
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    new.raw_user_meta_data ->> 'department'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();
