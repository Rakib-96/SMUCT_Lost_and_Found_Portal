alter table public.items alter column image drop not null;
alter table public.claims alter column item_image drop not null;

insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can read item photos" on storage.objects;
create policy "Public can read item photos"
  on storage.objects for select to public
  using (bucket_id = 'item-photos');

drop policy if exists "Users can upload their item photos" on storage.objects;
create policy "Users can upload their item photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete their item photos" on storage.objects;
create policy "Users can delete their item photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
