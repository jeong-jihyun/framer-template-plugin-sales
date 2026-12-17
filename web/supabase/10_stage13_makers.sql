-- 판짜기공방 13단계. 제작자 등록, 관리자 승인, 내 사이트에서 바로 사기. (2026-12-17, migration bench_stage13_makers)
-- 제작자는 이름을 등록한 로그인 사용자다. 상품은 지금까지처럼 bench_items에 두고, 관리자가 승인한 것만 상점에 나온다.
create table public.bench_makers (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 20 and name !~* '판짜기|layout ?bench|관리자|framer|프레이머'),
  intro text not null default '' check (char_length(intro) <= 200),
  email text not null default coalesce(auth.jwt() ->> 'email', ''),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index bench_makers_name_once on public.bench_makers (lower(replace(name, ' ', '')));
alter table public.bench_makers enable row level security;
revoke all on public.bench_makers from anon, authenticated;
grant select, insert (name, intro), update (name, intro), delete on public.bench_makers to authenticated;
create policy "own row" on public.bench_makers for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- copy_url: 산 사람만 보는 Framer 복사 링크. 손님용 함수는 이 값을 내보내지 않는다.
alter table public.bench_items
  add column sell_site boolean not null default false,
  add column price_won integer check (price_won between 100 and 100000000),
  add column copy_url text not null default '' check (copy_url = '' or (char_length(copy_url) <= 500 and copy_url ~ '^https://(www[.])?framer[.](com|link)/[^[:space:]]+$')),
  add column review text not null default '' check (review in ('','심사 중','승인','돌려보냄')),
  add column review_note text not null default '' check (char_length(review_note) <= 500),
  add column submitted_at timestamptz;
alter table public.bench_plugins
  add column copy_url text not null default '' check (copy_url = '' or (char_length(copy_url) <= 500 and copy_url ~ '^https://(www[.])?framer[.](com|link)/[^[:space:]]+$'));
create index on public.bench_items (review) where review <> '';

-- 화면을 거치지 않고 DB에 바로 써도 규칙이 지켜지게 한다. 승인 표시는 아래 함수만 바꿀 수 있고, 승인받은 뒤 손님에게 보이는 것을 고치면 승인이 풀린다.
create function public.bench_items_guard() returns trigger language plpgsql set search_path = '' as $$
declare skip text[] := array['updated_at','contrast','screens','scan','demo_confirm','broken_links','demo_state','review','review_note','submitted_at','published','sample','slug'];
begin
  if current_user <> 'authenticated' then return new; end if;
  new.updated_at := now();
  if tg_op = 'INSERT' then new.review := ''; new.review_note := ''; new.submitted_at := null;
  else
    new.review := old.review; new.review_note := old.review_note; new.submitted_at := old.submitted_at;
    if old.review in ('심사 중','승인') and (to_jsonb(new) - skip) is distinct from (to_jsonb(old) - skip) then new.review := ''; new.submitted_at := null; end if;
  end if;
  if not exists (select 1 from public.bench_store where user_id = (select auth.uid())) then new.published := false; new.sample := false; new.slug := null; end if;
  return new;
end $$;
revoke all on function public.bench_items_guard() from public, anon, authenticated;
create trigger bench_items_guard before insert or update on public.bench_items for each row execute function public.bench_items_guard();

create function public.bench_is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bench_store where user_id = (select auth.uid()))
$$;

-- 상점 목록. 주인이 판매를 켠 것과 승인받은 제작자의 것. 권리가 모자라거나 데모에 개인정보가 있으면 누구 것이든 내린다.
drop function public.bench_store_items();
create function public.bench_store_items() returns table (
  id uuid, name text, kind text, paid boolean, price_text text, pages integer, compat text, license_text text,
  summary text, detail text, buy_url text, demo_url text, cover_path text, version text, field text, has text[], note text, maker text, site_price integer
) language sql stable security definer set search_path = '' as $$
  select i.id, i.name, i.kind, i.paid, i.price_text, i.pages, i.compat, i.license_text, i.summary, i.detail, i.buy_url, i.demo_url, i.cover_path,
    (select v.number from public.bench_versions v where v.item_id = i.id order by string_to_array(v.number, '.')::int[] desc limit 1),
    i.field, i.has, i.note, coalesce(m.name, ''),
    case when i.sell_site and i.copy_url <> '' then case when i.paid then i.price_won else 0 end end
  from public.bench_items i cross join public.bench_store s left join public.bench_makers m on m.user_id = i.user_id and i.user_id <> s.user_id
  where ((i.user_id = s.user_id and i.published) or (i.user_id <> s.user_id and i.review = '승인' and not m.blocked))
    and coalesce(jsonb_array_length(i.scan -> 'personal'), 0) = 0
    and exists (select 1 from public.bench_assets a where a.item_id = i.id)
    and not exists (select 1 from public.bench_assets a where a.item_id = i.id and (
      not a.commercial or not a.redistribute or (btrim(a.evidence) = '' and a.file_path is null)
      or a.expires_at < (now() at time zone 'Asia/Seoul')::date))
  order by i.created_at desc
$$;
-- 복사 링크는 내보내지 않고, 있는지만 알려 준다.
create or replace function public.bench_plugin_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plugins', coalesce((select jsonb_agg((to_jsonb(p) - 'id' - 'user_id' - 'basis' - 'shown' - 'sort' - 'created_at' - 'copy_url') || jsonb_build_object('has_copy', p.copy_url <> '') order by p.sort, p.created_at)
      from public.bench_plugins p join public.bench_store s on s.user_id = p.user_id where p.shown), '[]'::jsonb),
    'packages', coalesce((select jsonb_agg(jsonb_build_object('field', k.field, 'plugins', k.plugins, 'price', k.price) order by k.sort, k.field)
      from public.bench_packages k join public.bench_store s on s.user_id = k.user_id), '[]'::jsonb),
    'parts', (select count(*) from public.bench_plugins p join public.bench_store s on s.user_id = p.user_id where p.demo like '/parts/%'))
$$;
-- 제작자 상품의 문의도 관리자가 받는다. 남의 상품 번호는 문의 표에 이어 붙일 수 없어 이름만 남긴다.
create or replace function public.bench_inquire(p_item uuid, p_about text, p_topic text, p_email text, p_body text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare o uuid; it uuid := p_item; nm text := btrim(coalesce(p_about, '')); mail text := lower(btrim(coalesce(p_email, '')));
begin
  select user_id into o from public.bench_store;
  if o is null then return 'gone'; end if;
  if mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(mail) > 200 or char_length(nm) > 40
    or char_length(btrim(coalesce(p_body, ''))) not between 1 and 500
    or coalesce(p_topic, '') not in ('구매 전 질문','사용 방법','환불','제작 요청','기타') then return 'bad'; end if;
  if it is not null then
    select s.name into nm from public.bench_store_items() s where s.id = it;
    if nm is null then return 'gone'; end if;
    if not exists (select 1 from public.bench_items where id = it and user_id = o) then it := null; end if;
  end if;
  perform pg_advisory_xact_lock(328006);
  if (select count(*) from public.bench_inquiries where user_id = o and email = mail and received_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.bench_inquiries where user_id = o and received_at > now() - interval '1 day') >= 100 then return 'busy'; end if;
  insert into public.bench_inquiries (user_id, item_id, about, topic, email, summary, refund, delete_on)
  values (o, it, nm, p_topic, mail, btrim(p_body), p_topic = '환불', (now() at time zone 'Asia/Seoul')::date + public.bench_store_retention());
  return 'ok';
end $$;

-- 제작자: 심사 요청(p_on)과 거두기. 승인받은 것을 거두면 상점에서 내려간다.
create function public.bench_item_submit(p_item uuid, p_on boolean) returns text language plpgsql volatile security definer set search_path = '' as $$
declare i public.bench_items; me uuid := (select auth.uid());
begin
  select * into i from public.bench_items where id = p_item and user_id = me for update;
  if i.id is null or public.bench_is_owner() then return 'gone'; end if;
  if not p_on then update public.bench_items set review = '', review_note = '', submitted_at = null where id = i.id; return 'ok'; end if;
  if not exists (select 1 from public.bench_makers where user_id = me and not blocked) then return 'maker'; end if;
  if i.review in ('심사 중','승인') then return 'ok'; end if;
  if btrim(i.summary) = '' or i.cover_path is null or (i.buy_url = '' and not i.sell_site) or (i.sell_site and (i.copy_url = '' or (i.paid and i.price_won is null)))
    or (i.kind = '템플릿' and i.demo_url = '') or (i.demo_url <> '' and i.demo_url !~ '^https://[a-z0-9-]+([.][a-z0-9-]+)*[.]framer[.](app|website|ai|media|photos|wiki)(/|$)')
    or (i.buy_url <> '' and i.buy_url !~ '^https://([a-z0-9-]+[.])*(framer[.]com|framer[.]link|lemonsqueezy[.]com|gumroad[.]com|polar[.]sh|contra[.]com)(/|$)')
    or not exists (select 1 from public.bench_assets a where a.item_id = i.id) then return 'bad'; end if;
  perform pg_advisory_xact_lock(hashtext('bench_submit' || me::text));
  if (select count(*) from public.bench_items where user_id = me and review = '심사 중') >= 10 then return 'busy'; end if;
  update public.bench_items set review = '심사 중', review_note = '', submitted_at = now() where id = i.id;
  return 'ok';
end $$;
-- 관리자: 심사할 것과 제작자 목록. 관리자가 아니면 null.
create function public.bench_review_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.bench_is_owner() then jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'kind', i.kind, 'paid', i.paid, 'price_text', i.price_text, 'price_won', i.price_won, 'sell_site', i.sell_site,
        'copy_url', i.copy_url, 'buy_url', i.buy_url, 'demo_url', i.demo_url, 'summary', i.summary, 'detail', i.detail, 'has', i.has, 'note', i.note, 'field', i.field, 'license_text', i.license_text,
        'cover_path', i.cover_path, 'review', i.review, 'review_note', i.review_note, 'submitted_at', i.submitted_at, 'maker', m.name, 'email', m.email, 'blocked', m.blocked,
        'on', exists (select 1 from public.bench_store_items() s where s.id = i.id),
        'assets', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind, 'license', a.license, 'evidence', a.evidence, 'file_name', a.file_name, 'commercial', a.commercial, 'redistribute', a.redistribute, 'expires_at', a.expires_at) order by a.created_at)
          from public.bench_assets a where a.item_id = i.id), '[]'::jsonb)) order by i.submitted_at nulls last)
      from public.bench_items i join public.bench_makers m on m.user_id = i.user_id where i.review <> ''), '[]'::jsonb),
    'makers', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name, 'intro', m.intro, 'email', m.email, 'blocked', m.blocked, 'at', m.created_at,
        'on', (select count(*) from public.bench_items i where i.user_id = m.user_id and i.review = '승인')) order by m.created_at desc) from public.bench_makers m), '[]'::jsonb)) end
$$;
-- p_seen: 관리자가 본 심사 요청의 시각. 보는 사이 제작자가 고쳐 다시 냈으면 거절한다.
create function public.bench_review_set(p_item uuid, p_ok boolean, p_note text, p_seen timestamptz) returns text language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.bench_is_owner() then return 'no'; end if;
  update public.bench_items set review = case when p_ok then '승인' else '돌려보냄' end, review_note = case when p_ok then '' else btrim(p_note) end
    where id = p_item and submitted_at = p_seen and (review = '심사 중' or (review = '승인' and not p_ok)) and (p_ok or btrim(coalesce(p_note, '')) <> '');
  return case when found then 'ok' else 'changed' end;
end $$;
create function public.bench_maker_block(p_user uuid, p_on boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.bench_is_owner() then return false; end if;
  update public.bench_makers set blocked = p_on where user_id = p_user;
  return found;
end $$;
-- 심사에 낸 상품의 권리 사본만 관리자가 볼 수 있다.
create function public.bench_review_file(p_asset uuid) returns text language sql stable security definer set search_path = '' as $$
  select a.file_path from public.bench_assets a join public.bench_items i on i.id = a.item_id where a.id = p_asset and i.review in ('심사 중','승인') and public.bench_is_owner()
$$;
create function public.bench_review_path(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.bench_is_owner() and exists (select 1 from public.bench_assets a join public.bench_items i on i.id = a.item_id where a.file_path = p_path and i.review in ('심사 중','승인'))
$$;
revoke all on function public.bench_is_owner(), public.bench_store_items(), public.bench_item_submit(uuid, boolean), public.bench_review_list(), public.bench_review_set(uuid, boolean, text, timestamptz), public.bench_maker_block(uuid, boolean), public.bench_review_file(uuid), public.bench_review_path(text) from public, anon, authenticated;
grant execute on function public.bench_store_items() to anon, authenticated;
grant execute on function public.bench_is_owner(), public.bench_item_submit(uuid, boolean), public.bench_review_list(), public.bench_review_set(uuid, boolean, text, timestamptz), public.bench_maker_block(uuid, boolean), public.bench_review_file(uuid), public.bench_review_path(text) to authenticated;
create policy "bench evidence review" on storage.objects for select to authenticated using (bucket_id = 'bench-evidence' and public.bench_review_path(name));
drop policy "bench covers add" on storage.objects;
create policy "bench covers add" on storage.objects for insert to authenticated with check (bucket_id = 'bench-covers' and (storage.foldername(name))[1] = (select auth.uid())::text
  and (exists (select 1 from public.bench_store) or exists (select 1 from public.bench_makers m where not m.blocked)));

-- 내 사이트에서 산 기록. 화면에서 직접 읽지 못하고, 서버 열쇠를 아는 함수로만 다룬다. test는 시험 결제(돈이 나가지 않음).
create table public.bench_buys (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  email text not null check (char_length(email) <= 200), shop_name text not null default '' check (char_length(shop_name) <= 40),
  amount integer not null check (amount between 0 and 1000000000), monthly integer not null default 0, pack text not null default '',
  test boolean not null, status text not null default '결제 중' check (status in ('결제 중','완료')),
  payment_key text not null default '', receipt text not null default '', shop_token text not null default '',
  created_at timestamptz not null default now(), paid_at timestamptz,
  delete_on date not null default ((now() at time zone 'Asia/Seoul')::date + 30)
);
-- 산 때의 이름·값·복사 링크를 남긴다. 나중에 상품이 바뀌거나 사라져도 산 사람은 그대로 받는다.
create table public.bench_buy_lines (
  id bigint generated always as identity primary key,
  code text not null references public.bench_buys(code) on delete cascade,
  maker uuid, maker_name text not null default '', item_id uuid, slug text not null default '',
  name text not null, price integer not null check (price >= 0), copy_url text not null default ''
);
create index on public.bench_buys (created_at);
create index on public.bench_buy_lines (code);
create index on public.bench_buy_lines (maker);
alter table public.bench_buys enable row level security;
alter table public.bench_buy_lines enable row level security;
revoke all on public.bench_buys, public.bench_buy_lines from anon, authenticated;

-- p_buy: {email, shop, amount, monthly, pack, test, lines:[{item|slug, price}]}. 값은 DB에서 다시 맞춰 본다.
create function public.bench_buy_new(p_key text, p_buy jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c text; l jsonb; s record; total bigint := 0; mail text := lower(btrim(p_buy ->> 'email'));
begin
  if not public.bench_is_server(p_key) then return null; end if;
  if jsonb_array_length(p_buy -> 'lines') not between 1 and 30 then return '{"say":"changed"}'; end if;
  perform pg_advisory_xact_lock(328013);
  if (select count(*) from public.bench_buys where email = mail and created_at > now() - interval '1 hour') >= 10
    or (select count(*) from public.bench_buys where created_at > now() - interval '1 day') >= 300 then return '{"say":"busy"}'; end if;
  insert into public.bench_buys (email, shop_name, amount, monthly, pack, test) values (mail, p_buy ->> 'shop', (p_buy ->> 'amount')::integer, (p_buy ->> 'monthly')::integer, p_buy ->> 'pack', (p_buy ->> 'test')::boolean) returning code into c;
  for l in select * from jsonb_array_elements(p_buy -> 'lines') loop
    if l ? 'item' then
      select i.user_id as maker, x.maker as maker_name, i.id as item_id, '' as slug, x.name, x.site_price as price, i.copy_url into s
        from public.bench_store_items() x join public.bench_items i on i.id = x.id where x.id = (l ->> 'item')::uuid and x.site_price is not null;
    else
      select p.user_id as maker, '' as maker_name, null::uuid as item_id, p.slug, p.name, p.price, p.copy_url into s
        from public.bench_plugins p join public.bench_store o on o.user_id = p.user_id where p.slug = l ->> 'slug' and p.shown;
    end if;
    if not found or s.price <> (l ->> 'price')::integer then delete from public.bench_buys where code = c; return '{"say":"changed"}'; end if;
    insert into public.bench_buy_lines (code, maker, maker_name, item_id, slug, name, price, copy_url) values (c, s.maker, s.maker_name, s.item_id, s.slug, s.name, s.price, s.copy_url);
    total := total + s.price;
  end loop;
  if (p_buy ->> 'amount')::integer > total then delete from public.bench_buys where code = c; return '{"say":"changed"}'; end if;
  return jsonb_build_object('say', 'ok', 'code', c);
end $$;
create function public.bench_buy_read(p_key text, p_code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(b) || jsonb_build_object('lines', (select jsonb_agg(jsonb_build_object('item_id', l.item_id, 'slug', l.slug, 'name', l.name, 'maker_name', l.maker_name, 'price', l.price, 'copy_url', l.copy_url) order by l.id) from public.bench_buy_lines l where l.code = b.code))
  from public.bench_buys b where public.bench_is_server(p_key) and b.code = p_code
$$;
-- 결제를 마친 것으로 바꾼다. 두 번 불려도 한 번만 바뀐다. 실제로 산 설정형 플러그인이 있으면 가게 설정 주소를 만든다.
create function public.bench_buy_paid(p_key text, p_code text, p_payment text, p_receipt text, p_modules text[]) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare b public.bench_buys; t text := '';
begin
  if not public.bench_is_server(p_key) then return false; end if;
  select * into b from public.bench_buys where code = p_code for update;
  if b.code is null then return false; end if;
  if b.status = '완료' then return true; end if;
  if not b.test and cardinality(coalesce(p_modules, '{}')) > 0 then
    insert into public.bench_shops (user_id, name, allowed) select user_id, coalesce(nullif(btrim(b.shop_name), ''), '새 가게'), p_modules from public.bench_store returning token into t;
  end if;
  update public.bench_buys set status = '완료', paid_at = now(), payment_key = p_payment, receipt = p_receipt, shop_token = coalesce(t, ''),
    delete_on = case when b.test then delete_on else ((now() at time zone 'Asia/Seoul')::date + interval '5 years')::date end where code = b.code;
  return true;
end $$;
-- 로그인한 사람의 판매. 관리자는 모두, 제작자는 자기 것만. 산 사람의 이메일은 제작자에게 보이지 않는다.
create function public.bench_site_sales(p_from date, p_to date) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.sum desc, x.name), '[]'::jsonb) from (
    select l.maker_name as maker, l.name, b.test, count(*)::int as n, sum(l.price)::bigint as sum
    from public.bench_buy_lines l join public.bench_buys b on b.code = l.code
    where b.status = '완료' and (b.paid_at at time zone 'Asia/Seoul')::date >= p_from and (b.paid_at at time zone 'Asia/Seoul')::date < p_to
      and (l.maker = (select auth.uid()) or public.bench_is_owner())
    group by l.maker_name, l.name, b.test) x
$$;
create or replace function public.bench_shop_purge() returns integer language sql volatile security definer set search_path = '' as $$
  with d as (delete from public.bench_shop_orders where delete_on <= (now() at time zone 'Asia/Seoul')::date or (status = '결제 중' and created_at < now() - interval '1 day') returning 1),
    e as (delete from public.bench_buys where delete_on <= (now() at time zone 'Asia/Seoul')::date or (status = '결제 중' and created_at < now() - interval '1 day') returning 1)
  select ((select count(*) from d) + (select count(*) from e))::int
$$;
revoke all on function public.bench_buy_new(text, jsonb), public.bench_buy_read(text, text), public.bench_buy_paid(text, text, text, text, text[]), public.bench_site_sales(date, date) from public, anon, authenticated;
grant execute on function public.bench_buy_new(text, jsonb), public.bench_buy_read(text, text), public.bench_buy_paid(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.bench_site_sales(date, date) to authenticated;
