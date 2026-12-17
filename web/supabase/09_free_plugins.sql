-- 무료 부품 60개 등록. 견본 주소로 /parts/view.html?p=<slug> 도 받는다. (2026-12-17, migration bench_free_parts)
-- 자료는 free.seed.json, 부품은 framer/free, 견본은 framer/demo/build.mjs 가 web/public/parts 에 만든다.
alter table public.bench_plugins drop constraint bench_plugins_demo_check;
alter table public.bench_plugins add constraint bench_plugins_demo_check check (demo = '' or demo ~ '^/demo/[a-z]+$' or demo ~ '^/parts/view[.]html[?]p=[a-z-]+$');
-- parts: 무료 부품이 DB에 있는 개수(숨긴 것 포함). 0이면 상점이 free.seed.json 을 대신 보여 준다. (migration bench_plugin_list_parts)
create or replace function public.bench_plugin_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'plugins', coalesce((select jsonb_agg(to_jsonb(p) - 'id' - 'user_id' - 'basis' - 'shown' - 'sort' - 'created_at' order by p.sort, p.created_at)
      from public.bench_plugins p join public.bench_store s on s.user_id = p.user_id where p.shown), '[]'::jsonb),
    'packages', coalesce((select jsonb_agg(jsonb_build_object('field', k.field, 'plugins', k.plugins, 'price', k.price) order by k.sort, k.field)
      from public.bench_packages k join public.bench_store s on s.user_id = k.user_id), '[]'::jsonb),
    'parts', (select count(*) from public.bench_plugins p join public.bench_store s on s.user_id = p.user_id where p.demo like '/parts/%'))
$$;
