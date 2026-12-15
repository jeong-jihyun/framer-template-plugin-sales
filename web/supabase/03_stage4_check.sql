-- 판짜기공방 4단계. 적용됨(2026-12-15, migration bench_stage4_check)
alter table public.bench_items
  add column scan jsonb check (pg_column_size(scan) < 40000),
  add column demo_confirm jsonb not null default '{}' check (pg_column_size(demo_confirm) < 500);
