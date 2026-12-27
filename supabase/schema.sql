-- Run in your project's SQL Editor as database owner. Safe to rerun.
create table if not exists public.wardrobe_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.wardrobe_state enable row level security;
revoke all on public.wardrobe_state from anon;
grant select, insert, update, delete on public.wardrobe_state to authenticated;
drop policy if exists "read own wardrobe" on public.wardrobe_state;
create policy "read own wardrobe" on public.wardrobe_state for select to authenticated using (auth.uid() = user_id);
drop policy if exists "insert own wardrobe" on public.wardrobe_state;
create policy "insert own wardrobe" on public.wardrobe_state for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "update own wardrobe" on public.wardrobe_state;
create policy "update own wardrobe" on public.wardrobe_state for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own wardrobe" on public.wardrobe_state;
create policy "delete own wardrobe" on public.wardrobe_state for delete to authenticated using (auth.uid() = user_id);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe-private','wardrobe-private',false,3145728,array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "read own garment photos" on storage.objects;
create policy "read own garment photos" on storage.objects for select to authenticated
using (bucket_id='wardrobe-private' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "upload own garment photos" on storage.objects;
create policy "upload own garment photos" on storage.objects for insert to authenticated
with check (bucket_id='wardrobe-private' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "update own garment photos" on storage.objects;
create policy "update own garment photos" on storage.objects for update to authenticated
using (bucket_id='wardrobe-private' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='wardrobe-private' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "delete own garment photos" on storage.objects;
create policy "delete own garment photos" on storage.objects for delete to authenticated
using (bucket_id='wardrobe-private' and (storage.foldername(name))[1]=auth.uid()::text);
