-- AorySoft — 0017: project-showcase fields on case_studies.
--
-- Powers the home "Selected work" strip, the /work grid and /work/[slug]:
--   category         short discipline label shown on the card ("AI agent", "Web app")
--   services         what we did, shown as tags
--   year             delivery year
--   client           client or product name, only when cleared for display
--   featured_on_home show in the home strip (falls back to the latest when none)
--   sort_order       manual order (ascending), then newest first
--
-- Images are intentionally not part of this migration (added later).
-- No policy changes: the existing RLS (published read for anon, editor/admin
-- writes) and the table-level grants from 0012/0015 cover the new columns.
-- Idempotent.

alter table public.case_studies
  add column if not exists category text
    check (category is null or char_length(category) <= 60),
  add column if not exists services text[] not null default '{}'
    check (cardinality(services) <= 12),
  add column if not exists year smallint
    check (year is null or year between 2000 and 2100),
  add column if not exists client text
    check (client is null or char_length(client) <= 120),
  add column if not exists featured_on_home boolean not null default false,
  add column if not exists sort_order integer not null default 0;

create index if not exists case_studies_listing_idx
  on public.case_studies (sort_order asc, published_at desc)
  where status = 'published';
