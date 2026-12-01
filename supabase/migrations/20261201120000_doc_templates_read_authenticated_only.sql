-- Red team 2026-12-01 (quantis-audits/full-2026-12-01/09-live-redteam.md, F1, Low):
-- doc_templates_public_read (20260730085727) had no TO clause, so logged-out
-- visitors (anon) could read template_json and the created_by user id.
-- Docs Studio moved to admin-only on 2026-12-01 (#467); nothing public reads
-- these rows. Keep the same filter, but only for signed-in users.
drop policy if exists doc_templates_public_read on public.doc_templates;

create policy doc_templates_authenticated_read on public.doc_templates
  for select to authenticated
  using (is_active = true);
