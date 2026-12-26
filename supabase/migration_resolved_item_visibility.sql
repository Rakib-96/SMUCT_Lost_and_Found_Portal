-- Public users can read active approved posts; resolved posts are limited to their owner,
-- administrators, and users with an approved claim for that item.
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
