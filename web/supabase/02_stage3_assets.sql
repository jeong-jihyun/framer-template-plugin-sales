-- 판짜기공방 3단계. 적용됨(2026-12-15, migration bench_stage3_assets). 사본 파일은 비공개 보관함, 본인 폴더만.
alter table public.bench_items
  add column price_text text not null default '' check (char_length(price_text) <= 30),
  add column pages integer check (pages between 1 and 999),
  add column compat text not null default '' check (char_length(compat) <= 60);
alter table public.bench_assets
  add column qty integer not null default 1 check (qty between 1 and 9999),
  add column file_path text check (file_path like user_id::text || '/%'),
  add column file_name text check (char_length(file_name) <= 200);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bench-evidence', 'bench-evidence', false, 5242880, array['application/pdf','image/png','image/jpeg','image/webp']);
create policy "bench evidence read" on storage.objects for select to authenticated
  using (bucket_id = 'bench-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bench evidence add" on storage.objects for insert to authenticated
  with check (bucket_id = 'bench-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bench evidence delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bench-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
