-- 판짜기공방 6단계. 손님용 상점과 문의. (2026-12-16, migration bench_stage6_store)
-- 상점 주인은 한 명. 화면에서는 바꿀 수 없고, 이 표를 SQL로만 고친다.
create table public.bench_store (
  only_one boolean primary key default true check (only_one),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table public.bench_store enable row level security;
revoke all on public.bench_store from anon, authenticated;
grant select on public.bench_store to authenticated;
create policy "own row" on public.bench_store for select to authenticated using (user_id = (select auth.uid()));
insert into public.bench_store (user_id) select distinct user_id from public.bench_items;

alter table public.bench_items
  add column published boolean not null default false,
  add column summary text not null default '' check (char_length(summary) <= 80),
  add column detail text not null default '' check (char_length(detail) <= 1000),
  add column buy_url text not null default '' check (char_length(buy_url) <= 500 and (buy_url = '' or buy_url like 'https://%')),
  add column cover_path text check (cover_path like user_id::text || '/%');
alter table public.bench_profiles
  add column retention_days integer not null default 180 check (retention_days in (30, 90, 180, 365));

-- 견본이나 '만들어 주세요' 문의는 상품 없이도 받는다.
alter table public.bench_inquiries
  alter column item_id drop not null,
  add column about text not null default '' check (char_length(about) <= 40),
  add column topic text not null default '기타' check (topic in ('구매 전 질문','사용 방법','환불','제작 요청','기타')),
  add column email text not null default '' check (char_length(email) <= 200),
  add column delete_on date not null default ((now() at time zone 'Asia/Seoul')::date + 180),
  add constraint bench_inquiries_user_fk foreign key (user_id) references auth.users(id) on delete cascade;

-- 손님이 볼 수 있는 칸만 돌려준다. 권리가 모자라거나 기한이 지났거나 데모에 개인정보가 있으면 자동으로 내린다.
create function public.bench_store_items() returns table (
  id uuid, name text, kind text, paid boolean, price_text text, pages integer, compat text, license_text text,
  summary text, detail text, buy_url text, demo_url text, cover_path text, version text
) language sql stable security definer set search_path = '' as $$
  select i.id, i.name, i.kind, i.paid, i.price_text, i.pages, i.compat, i.license_text, i.summary, i.detail, i.buy_url, i.demo_url, i.cover_path,
    (select v.number from public.bench_versions v where v.item_id = i.id order by string_to_array(v.number, '.')::int[] desc limit 1)
  from public.bench_items i join public.bench_store s on s.user_id = i.user_id
  where i.published
    and coalesce(jsonb_array_length(i.scan -> 'personal'), 0) = 0
    and exists (select 1 from public.bench_assets a where a.item_id = i.id)
    and not exists (select 1 from public.bench_assets a where a.item_id = i.id and (
      not a.commercial or not a.redistribute or (btrim(a.evidence) = '' and a.file_path is null)
      or a.expires_at < (now() at time zone 'Asia/Seoul')::date))
  order by i.created_at desc
$$;

create function public.bench_store_retention() returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.retention_days from public.bench_profiles p join public.bench_store s on s.user_id = p.user_id), 180)
$$;

-- 손님 문의 받기. 돌려주는 값: ok, bad(형식), gone(내려간 상품), busy(너무 잦음)
create function public.bench_inquire(p_item uuid, p_about text, p_topic text, p_email text, p_body text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare o uuid; nm text := btrim(coalesce(p_about, '')); mail text := lower(btrim(coalesce(p_email, '')));
begin
  select user_id into o from public.bench_store;
  if o is null then return 'gone'; end if;
  if mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(mail) > 200 or char_length(nm) > 40
    or char_length(btrim(coalesce(p_body, ''))) not between 1 and 500
    or coalesce(p_topic, '') not in ('구매 전 질문','사용 방법','환불','제작 요청','기타') then return 'bad'; end if;
  if p_item is not null then
    select s.name into nm from public.bench_store_items() s where s.id = p_item;
    if nm is null then return 'gone'; end if;
  end if;
  perform pg_advisory_xact_lock(328006);
  if (select count(*) from public.bench_inquiries where user_id = o and email = mail and received_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.bench_inquiries where user_id = o and received_at > now() - interval '1 day') >= 100 then return 'busy'; end if;
  insert into public.bench_inquiries (user_id, item_id, about, topic, email, summary, refund, delete_on)
  values (o, p_item, nm, p_topic, mail, btrim(p_body), p_topic = '환불', (now() at time zone 'Asia/Seoul')::date + public.bench_store_retention());
  return 'ok';
end $$;

-- 보관 기한이 지난 문의만 지운다. 매일 새벽 /api/purge 가 부른다. 누가 불러도 기한 지난 것만 지워진다.
create function public.bench_purge() returns integer
language sql volatile security definer set search_path = '' as $$
  with d as (delete from public.bench_inquiries where delete_on <= (now() at time zone 'Asia/Seoul')::date returning 1) select count(*)::int from d
$$;
revoke all on function public.bench_store_items(), public.bench_store_retention(), public.bench_inquire(uuid,text,text,text,text), public.bench_purge() from public;
grant execute on function public.bench_store_items(), public.bench_store_retention(), public.bench_inquire(uuid,text,text,text,text), public.bench_purge() to anon, authenticated;

-- 상품 대표 그림. 누구나 볼 수 있고, 올리고 지우는 것은 상점 주인만.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bench-covers', 'bench-covers', true, 3145728, array['image/png','image/jpeg','image/webp']);
create policy "bench covers read" on storage.objects for select to authenticated
  using (bucket_id = 'bench-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bench covers add" on storage.objects for insert to authenticated
  with check (bucket_id = 'bench-covers' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.bench_store));
create policy "bench covers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bench-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
