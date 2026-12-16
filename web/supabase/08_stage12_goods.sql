-- 판짜기공방 12단계. 템플릿도 관리 화면에서 등록한다. (2026-12-17, migration bench_stage12_goods)
-- 전에는 견본 템플릿이 코드(lib/showcase.ts)에 있어 관리 화면에 보이지 않았다. 첫 자료는 templates.seed.json.
alter table public.bench_items
  add column slug text check (slug ~ '^[a-z0-9-]{3,40}$'),
  add column sample boolean not null default false,
  add column field text not null default '' check (char_length(field) <= 30),
  add column has text[] not null default '{}' check (cardinality(has) <= 12),
  add column note text not null default '' check (char_length(note) <= 300),
  add constraint bench_items_slug_once unique (user_id, slug);
-- 견본: 아직 팔지 않고 구경만 하는 템플릿. 판매를 시작하면(published) 판매 목록으로 옮겨 간다.
-- 데모에서 개인정보가 나오면 견본도 자동으로 내린다.
create function public.bench_sample_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'slug', i.slug, 'name', i.name, 'paid', i.paid, 'price_text', i.price_text, 'field', i.field,
    'summary', i.summary, 'detail', i.detail, 'has', i.has, 'note', i.note, 'demo_url', i.demo_url, 'cover_path', i.cover_path) order by i.created_at, i.name), '[]'::jsonb)
  from public.bench_items i join public.bench_store s on s.user_id = i.user_id
  where i.sample and not i.published and i.kind = '템플릿' and coalesce(jsonb_array_length(i.scan -> 'personal'), 0) = 0
$$;
revoke all on function public.bench_sample_list() from public;
grant execute on function public.bench_sample_list() to anon, authenticated;
