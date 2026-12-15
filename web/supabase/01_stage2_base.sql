-- 판짜기공방 2단계. noshow-zero 프로젝트에 적용됨(2026-12-15, migration bench_stage2_base).
-- 모든 표: 로그인한 본인 줄만 읽고 쓴다. 자식 표는 (item_id, user_id)로 묶어 남의 상품에 끼워 넣지 못한다.
create table public.bench_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  sales_goal integer not null default 20 check (sales_goal between 1 and 100000),
  created_at timestamptz not null default now()
);
create table public.bench_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  kind text not null check (kind in ('템플릿','플러그인')),
  paid boolean not null default true,
  license_text text not null default '' check (char_length(license_text) <= 500),
  demo_url text not null default '' check (char_length(demo_url) <= 500),
  screens jsonb not null default '{"desktop":"unchecked","tablet":"unchecked","mobile":"unchecked"}',
  contrast jsonb not null default '[]',
  broken_links integer check (broken_links >= 0),
  demo_state text not null default 'unchecked' check (demo_state in ('passed','failed','unchecked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.bench_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  item_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('글꼴','이미지','아이콘')),
  license text not null default '' check (char_length(license) <= 100),
  evidence text not null default '' check (char_length(evidence) <= 500),
  commercial boolean not null default false,
  redistribute boolean not null default false,
  expires_at date,
  created_at timestamptz not null default now(),
  foreign key (item_id, user_id) references public.bench_items(id, user_id) on delete cascade
);
create table public.bench_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  item_id uuid not null,
  number text not null check (number ~ '^[0-9]+(\.[0-9]+){0,2}$'),
  released_on date not null,
  changes text not null check (char_length(btrim(changes)) between 1 and 500),
  notice text not null default '' check (char_length(notice) <= 500),
  noticed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (item_id, number),
  foreign key (item_id, user_id) references public.bench_items(id, user_id) on delete cascade
);
create table public.bench_sales (
  user_id uuid not null default auth.uid(),
  order_no text not null check (char_length(order_no) between 1 and 100),
  item_id uuid not null,
  sold_on date not null,
  refunded boolean not null default false,
  primary key (user_id, order_no),
  foreign key (item_id, user_id) references public.bench_items(id, user_id) on delete cascade
);
create table public.bench_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  item_id uuid not null,
  summary text not null check (char_length(btrim(summary)) between 1 and 500),
  received_at timestamptz not null default now(),
  status text not null default '대기' check (status in ('대기','답변함')),
  refund boolean not null default false,
  foreign key (item_id, user_id) references public.bench_items(id, user_id) on delete cascade
);
create index on public.bench_items (user_id, created_at);
create index on public.bench_assets (item_id, user_id);
create index on public.bench_versions (item_id, user_id);
create index on public.bench_sales (item_id, user_id);
create index on public.bench_inquiries (item_id, user_id);
create index on public.bench_assets (user_id);
create index on public.bench_versions (user_id);
create index on public.bench_inquiries (user_id);

do $$ declare t text; begin
  foreach t in array array['bench_profiles','bench_items','bench_assets','bench_versions','bench_sales','bench_inquiries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;
