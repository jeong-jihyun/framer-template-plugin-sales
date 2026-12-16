-- 판짜기공방 11단계. 플러그인과 업종별 추천 묶음 등록. (2026-12-17, migration bench_stage11_plugins)
-- 첫 자료는 plugins.seed.json. 그 뒤로는 /admin/plugins 에서 고친 값이 기준이다.
create table public.bench_plugins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  price integer not null default 0 check (price between 0 and 100000000),
  monthly integer not null default 0 check (monthly between 0 and 10000000),
  state text not null default '주문 제작' check (state in ('바로 개통','견본 있음','주문 제작')),
  demo text not null default '' check (demo = '' or demo ~ '^/demo/[a-z]+$'),
  fields text[] not null default '{}' check (cardinality(fields) <= 20),
  summary text not null check (char_length(btrim(summary)) between 1 and 80),
  detail text not null default '' check (char_length(detail) <= 1000),
  does text[] not null default '{}' check (cardinality(does) <= 12),
  todo text[] not null default '{}' check (cardinality(todo) <= 12),
  vendor_cost text not null default '' check (char_length(vendor_cost) <= 200),
  note text not null default '' check (char_length(note) <= 300),
  src_name text not null default '' check (char_length(src_name) <= 60),
  src_url text not null default '' check (src_url = '' or (src_url like 'https://%' and char_length(src_url) <= 500)),
  basis text not null default '' check (char_length(basis) <= 300),
  shown boolean not null default true,
  sort integer not null default 100,
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);
create table public.bench_packages (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  field text not null check (char_length(btrim(field)) between 1 and 30),
  plugins text[] not null default '{}' check (cardinality(plugins) <= 30),
  price integer not null default 0 check (price between 0 and 100000000),
  sort integer not null default 100,
  primary key (user_id, field)
);
do $$ declare t text; begin
  foreach t in array array['bench_plugins','bench_packages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;
-- 손님이 볼 수 있는 칸만. 가격 근거(basis)와 숨긴 플러그인은 내보내지 않는다.
create function public.bench_plugin_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plugins', coalesce((select jsonb_agg(to_jsonb(p) - 'id' - 'user_id' - 'basis' - 'shown' - 'sort' - 'created_at' order by p.sort, p.created_at)
      from public.bench_plugins p join public.bench_store s on s.user_id = p.user_id where p.shown), '[]'::jsonb),
    'packages', coalesce((select jsonb_agg(jsonb_build_object('field', k.field, 'plugins', k.plugins, 'price', k.price) order by k.sort, k.field)
      from public.bench_packages k join public.bench_store s on s.user_id = k.user_id), '[]'::jsonb))
$$;
revoke all on function public.bench_plugin_list() from public;
grant execute on function public.bench_plugin_list() to anon, authenticated;

-- 가맹점 개통. 가맹점은 로그인하지 않고 token 주소(/shop/<token>)로 들어온다. 열쇠(secrets)는 서버가 암호로 바꿔 넣는다.
create table public.bench_shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  pub text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  allowed text[] not null default '{}' check (cardinality(allowed) <= 30),
  live text[] not null default '{}' check (cardinality(live) <= 30),
  settings jsonb not null default '{}' check (jsonb_typeof(settings) = 'object' and pg_column_size(settings) < 40000),
  secrets jsonb not null default '{}' check (jsonb_typeof(secrets) = 'object' and pg_column_size(secrets) < 8000),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.bench_shops (user_id, created_at);
create table public.bench_shop_orders (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  shop_id uuid not null references public.bench_shops(id) on delete cascade,
  no text not null, status text not null check (status in ('결제 중','접수','준비','완료','취소')),
  amount integer not null check (amount between 0 and 100000000),
  paid boolean not null default false, payment_key text not null default '', receipt text not null default '',
  phone text not null, detail jsonb not null check (pg_column_size(detail) < 12000),
  carrier text not null default '', invoice text not null default '', log jsonb not null default '[]',
  created_at timestamptz not null default now(),
  delete_on date not null default ((now() at time zone 'Asia/Seoul')::date + 30)
);
create index on public.bench_shop_orders (shop_id, created_at);
create index on public.bench_shop_orders (delete_on);
-- 서버만 아는 열쇠의 지문. 아래 함수는 이 열쇠를 아는 우리 서버에서만 동작한다.
create table public.bench_server (only_one boolean primary key default true check (only_one), key_hash text not null);
alter table public.bench_server enable row level security;
alter table public.bench_shops enable row level security;
alter table public.bench_shop_orders enable row level security;
revoke all on public.bench_server, public.bench_shops, public.bench_shop_orders from anon, authenticated;
grant select (id, user_id, token, pub, name, allowed, live, open, created_at), insert (name, allowed), update (name, allowed, open), delete on public.bench_shops to authenticated;
create policy "own rows" on public.bench_shops for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create function public.bench_is_server(p_key text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bench_server where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'))
$$;
create function public.bench_shop_read(p_key text, p_token text, p_pub text) returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(s) - 'user_id' from public.bench_shops s where public.bench_is_server(p_key) and (s.token = p_token or s.pub = p_pub)
$$;
create function public.bench_shop_write(p_key text, p_token text, p_settings jsonb, p_secrets jsonb, p_live text[]) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.bench_is_server(p_key) then return false; end if;
  update public.bench_shops set settings = settings || coalesce(p_settings, '{}'), secrets = secrets || coalesce(p_secrets, '{}'),
    live = coalesce((select array_agg(x) from unnest(coalesce(p_live, live)) x where x = any(allowed)), '{}') where token = p_token;
  return found;
end $$;
-- 주문 넣기. 같은 전화번호 하루 10건, 가게마다 하루 300건.
create function public.bench_shop_order_new(p_key text, p_pub text, p_order jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare s uuid; c text; n integer;
begin
  if not public.bench_is_server(p_key) then return null; end if;
  select id into s from public.bench_shops where pub = p_pub and open;
  if s is null then return '{"say":"gone"}'; end if;
  perform pg_advisory_xact_lock(hashtext(s::text));
  if (select count(*) from public.bench_shop_orders where shop_id = s and phone = p_order ->> 'phone' and created_at > now() - interval '1 day') >= 10
    or (select count(*) from public.bench_shop_orders where shop_id = s and created_at > now() - interval '1 day') >= 300 then return '{"say":"busy"}'; end if;
  select count(*) + 1 into n from public.bench_shop_orders where shop_id = s and (created_at at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date;
  insert into public.bench_shop_orders (shop_id, no, status, amount, phone, detail)
  values (s, to_char(now() at time zone 'Asia/Seoul', 'MMDD') || '-' || n, p_order ->> 'status', (p_order ->> 'amount')::integer, p_order ->> 'phone', p_order -> 'detail') returning code into c;
  return jsonb_build_object('say', 'ok', 'code', c);
end $$;
create function public.bench_shop_order_read(p_key text, p_code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(o) || jsonb_build_object('pub', s.pub, 'token', s.token) from public.bench_shop_orders o join public.bench_shops s on s.id = o.shop_id where public.bench_is_server(p_key) and o.code = p_code
$$;
create function public.bench_shop_order_list(p_key text, p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.o), '[]') from (select to_jsonb(o) o from public.bench_shop_orders o join public.bench_shops s on s.id = o.shop_id
    where public.bench_is_server(p_key) and s.token = p_token and o.status <> '결제 중' order by o.created_at desc limit 200) x
$$;
-- 상태 바꾸기. 그 사이 다른 곳에서 바뀌었으면 거절한다. log는 뒤에 덧붙인다.
create function public.bench_shop_order_set(p_key text, p_code text, p_from text, p_set jsonb) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.bench_is_server(p_key) then return false; end if;
  update public.bench_shop_orders set status = coalesce(p_set ->> 'status', status), paid = coalesce((p_set ->> 'paid')::boolean, paid), payment_key = coalesce(p_set ->> 'payment_key', payment_key),
    receipt = coalesce(p_set ->> 'receipt', receipt), carrier = coalesce(p_set ->> 'carrier', carrier), invoice = coalesce(p_set ->> 'invoice', invoice), log = log || coalesce(p_set -> 'log', '[]')
  where code = p_code and status = p_from;
  return found;
end $$;
revoke all on function public.bench_is_server(text), public.bench_shop_read(text,text,text), public.bench_shop_write(text,text,jsonb,jsonb,text[]), public.bench_shop_order_new(text,text,jsonb), public.bench_shop_order_read(text,text), public.bench_shop_order_list(text,text), public.bench_shop_order_set(text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.bench_shop_read(text,text,text), public.bench_shop_write(text,text,jsonb,jsonb,text[]), public.bench_shop_order_new(text,text,jsonb), public.bench_shop_order_read(text,text), public.bench_shop_order_list(text,text), public.bench_shop_order_set(text,text,text,jsonb) to anon, authenticated;

-- 기한이 지난 주문과, 하루가 지나도록 결제가 끝나지 않은 주문을 지운다.
create function public.bench_shop_purge() returns integer language sql volatile security definer set search_path = '' as $$
  with d as (delete from public.bench_shop_orders where delete_on <= (now() at time zone 'Asia/Seoul')::date or (status = '결제 중' and created_at < now() - interval '1 day') returning 1) select count(*)::int from d
$$;
revoke all on function public.bench_shop_purge() from public;
grant execute on function public.bench_shop_purge() to anon, authenticated;

-- 서버 열쇠 등록. 상점 주인이 로그인해 관리 화면을 열 때 서버가 자기 지문을 한 번 적는다. 이미 다른 지문이 있으면 바꾸지 않는다.
create function public.bench_server_claim(p_key text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex'); k text;
begin
  if not exists (select 1 from public.bench_store where user_id = (select auth.uid())) or char_length(coalesce(p_key, '')) <> 64 then return 'no'; end if;
  insert into public.bench_server (key_hash) values (h) on conflict (only_one) do nothing;
  select key_hash into k from public.bench_server;
  return case when k = h then 'ok' else 'changed' end;
end $$;
revoke all on function public.bench_server_claim(text) from public, anon;
grant execute on function public.bench_server_claim(text) to authenticated;
