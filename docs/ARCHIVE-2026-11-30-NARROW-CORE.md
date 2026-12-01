# Archive: Quantis narrowed to the core (2026-11-30)

Founder decision, 2026-11-30. Branch `product/narrow-core-2026-11-30`.

## 8-month context

- **Finding:** F4 (scope too large for one person: about 80% of the code serves features with no users). Also F2 (the free analysis answers the wrong question) for the idea-test flow.
- **Stage:** Answer. The public product now answers a hire, a price change or a second location, not "any business idea".
- **Metric and baseline:** features ever used by an outside person, 4 of 32 (section 2 of `docs/QUANTIS-8-MONTH-CONTEXT.md`). Activated users since July: 0. Outside revenue: $0.
- **Precedent:** the 2026-10-09 technical freeze and the 2026-11-08 freeze list named every item below. They were frozen but still public. This change removes them from the product instead.
- **Stop criterion:** if a paying customer asks for one of these features, restore it from the tag (commands below). No other reason reopens it.
- **Proof after shipping:** the old URLs redirect (see the route table). `?health=1` on `api-analyze` and `api-analyze-main` returns version `2.0.0-retired`, and a POST returns 410.

## Save point

| What | Value |
|---|---|
| Tag | `archive/pre-narrow-2026-11-30` (annotated, local only until the founder pushes it) |
| Commit | `a090df74e3b8ead920fdca1f8fd49d9d7f8c5813` (origin/main on 2026-11-30) |
| Restore one path | `git checkout archive/pre-narrow-2026-11-30 -- <path>` |
| Restore everything | `git checkout archive/pre-narrow-2026-11-30 -- src supabase/functions/api-analyze supabase/functions/api-analyze-main scripts public index.html vercel.json` |
| Push the tag | `git push origin archive/pre-narrow-2026-11-30` |

**Nothing was deleted from the database or from Supabase.** No table was dropped or altered, no migration was added, no deployed edge function was deleted, no secret, cron job or Supabase dashboard setting was touched. Every row stays where it was.

## Decision record: what "test any business idea" means

The general flow was the **anonymous, any-text business-idea analysis**:

1. The homepage hero box. Any text that was not a hire or a price change went to `submitHeroIdea` and then to `ReportFirstHero`, which ran a full analysis of the idea and opened `/r/:id`.
2. `ReportFirstHero` itself: the "Your business idea" form further down the homepage.
3. `/app` for **signed-out** visitors: the open analysis wizard ("Business Idea Analysis").
4. `/app/start` (First Decision Experience) and `/app/new-decision` (intent capture). Both were onboarding funnels that fed new sign-ups into the same idea wizard.

**Kept on purpose, because the KEEP list depends on it:**

- **`/app` for signed-in users.** Login lands there (`Auth.tsx`, `LoginForm.tsx`), `ProtectedRoute` falls back to it, and Stripe checkout returns to `/app?checkout=success`. Plus and Pro (sold on `/pricing`; prices fixed in `src/config/tiers.ts`) are delivered there. Removing it would break auth, checkout and the paid tiers.
- **`/app/pre-mortem`, `/app/scenarios`, `/app/documents`, `/app/stats`, `/app/clients/:id`.** These are signed-in tools that open existing analyses and exports.
- **`/r/:id` and `/share/:token`.** These are read-only views of results people already have links to. No new `/r/` results are created from the homepage now.
- **`/examples`, `/risk-gallery`, `/leaderboard`, `/trial`.** These are content or checkout pages, not a flow that runs an analysis. Their "run your own" links now reach the hire calculator through the `/app` gate. Removing them is a separate SEO decision (52 indexed example URLs).

**Founder decision needed:** Plus ("should you actually start this business?") and Pro still sell the signed-in idea wizard. Prices and checkout were left exactly as they are. If the wizard should go for signed-in users too, decide first what Plus and Pro deliver.

## Inventory and actions

### 1. QOC (Quantis Orchestration Core)

| Kind | Items | Action |
|---|---|---|
| Routes | `/admin/qoc` | Redirects to `/admin` (nested `<Navigate>`) |
| Nav | Admin nav item "QOC monitor" | Removed |
| Files removed | `src/pages/admin/QocMonitor.tsx` | Deleted (restore from tag) |
| Copy | `src/pages/Methodology.tsx` panel "In development: a unified orchestration layer" | Removed: it said QOC is being built, which is no longer true |
| Edge functions | `qoc-orchestrate` (deployed, not on the live analysis path), `_shared/qoc-tracer.ts` | **Left in place.** `ai-narrator` (the engine) shares the QOC tier firewall and writes `qoc_audit`, and `production-freeze.test.ts` plus the Deno suites in `tests/qoc*.test.ts` read these files |
| CI | `.github/workflows/qoc-gate.yml` (runs only on QOC paths) | Left |
| Cron | `cleanup_qoc_audit` (retention cleanup of `qoc_audit`) | Left untouched (live DB) |
| Tables | `qoc_audit`, `qoc_audit_envelopes` | Untouched |

### 2. QuoteGen (service job quotes)

| Kind | Items | Action |
|---|---|---|
| Routes | `/quote`, `/quote/new`, `/quote/:id`, `/quote/:id/result` | Redirect to `/` (`src/config/removed-routes.ts`) |
| Links | App sidebar "Service Quotes"; "Get a job quote for this business" on `/app` results and `FreeTierResultCard`; "Client Proposal" card in `AccuracyTransparentResults` step 6 | Removed |
| Files removed | `src/pages/quote/QuoteIndex.tsx`, `QuoteNew.tsx`, `QuoteEdit.tsx`, `QuoteResult.tsx`, and `src/pages/quote/_components/*` (11 files) | Deleted |
| Dormant code kept | `src/services/serviceJob.ts`, `src/lib/service-job/*` (has its own tests), `src/hooks/useQuoteGenUsage.ts`, `src/lib/quotegen-eligibility.ts`, `src/components/pdf/ServiceQuoteReport.tsx`, flag `service_job` in `src/lib/flags.ts` | No UI caller; safe to delete in a follow-up |
| Edge functions | none (client-side RPC) | n/a |
| Tables | `service_jobs`, `service_job_outcomes`, `service_job_trades`, `service_job_assemblies`, `quote_gen_usage` | Untouched |

### 3. Invoices

| Kind | Items | Action |
|---|---|---|
| Routes | `/app/invoices` (InvoiceManager) | Redirects to `/` |
| Links | App sidebar "Capacity Check" (pointed at the invoice manager); Docs Studio "Invoices" tab; "Invoice & Capacity" card in `AccuracyTransparentResults` step 6 | Removed |
| Files removed | `src/pages/InvoiceManager.tsx`, `src/components/invoices/InvoiceCreatorPanel.tsx` | Deleted |
| Dormant code kept | `src/hooks/useInvoices.ts`; the Invoice template inside Docs Studio (`src/components/docs/InvoiceCreator.tsx`, `src/services/docs-engine.ts`) is now admin-only with Docs Studio | Left |
| Kept feature | The **Capacity Check** card in signed-in analysis results (`CapacityCheckCard.tsx`, edge function `invoice-capacity-check`) answers "should I take this client?". It is a decision tool, not invoicing. It was renamed from "Invoice & Capacity Check" to "Capacity Check" in pricing and How It Works copy | Kept |
| Tables | `invoices`, `benchmark_master_invoice` | Untouched |

### 4. Teams

| Kind | Items | Action |
|---|---|---|
| Routes | none (Teams never had a page) | n/a |
| Copy | Pricing "Team Access — 3 seats" and the "Team seats" table row; How It Works Pro list and FAQ; `ProTrialBanner`; Plus settings subtitle "team workspace"; `tier-spec.ts` upsell `plus_share_team`; static `/pricing` body | Removed or reworded |
| Edge functions | `team-invite` | **Left deployed**, no UI caller. Candidate for a 410 stub with founder approval |
| Config kept | `TIERS.*.limits.teamSeats` in `src/config/tiers.ts` (prices file, not touched) | Left |
| Tables / DB | `teams`, `team_members`, `team_invitations`, `is_team_admin`, `is_team_member`, trigger `enforce_team_seat_cap` | Untouched |
| Not Teams | `/invite/:token` is the founder's personal "one month of Pro" invite (admin Invites panel). It is kept; its "Run your first decision" button now opens `/app` | Kept |

### 5. Public API

| Kind | Items | Action |
|---|---|---|
| Routes | `/settings/api-keys` | Redirects to `/pricing` |
| Links | Plus settings "API Access / Manage API keys" card; usage meter "API calls" row | Removed |
| Copy | Pricing "API Access" item and table row; How It Works; `ProTrialBanner`; `vsData.ts` (LivePlan FAQ); `tier-spec.ts` upsell `plus_embed_api`; static `/pricing` body | Removed or reworded |
| Files removed | `src/pages/settings/ApiKeys.tsx`, `src/__tests__/api-hourly-rate-limit-enforced.test.ts` (tested the retired limiter) | Deleted |
| Edge functions | `api-analyze`, `api-analyze-main` | **Now return 410 Gone** with `{"error":"Gone","code":"API_RETIRED",...}`. `?health=1` and CORS preflight still answer. `FUNCTION_VERSION` 1.0.0 to `2.0.0-retired`. They stay in the deploy list so the stub replaces the live code on the next deploy |
| Edge functions left | `create-api-key` (no UI caller now; keys it issues are useless because both API functions are 410) | Left deployed |
| Config kept | `TIERS.pro.features.apiAccess` (prices file) | Left |
| Tables | `api_keys`, `api_request_logs`, RPC `increment_api_key_usage` | Untouched |

### 6. General "test any business idea" flow

| Kind | Items | Action |
|---|---|---|
| Homepage | `ReportFirstHero` section on `/`; the hero's fallback that ran any text as an idea | Removed. The hero box now routes a hire to `/demo/hiring-decision`, a price change to `/demo/price-change` and a second location to `/demo/second-location` (`src/lib/hero-routing.ts`). Any other text gets a hint, never an analysis. The examples are now one per model |
| Routes | `/app` for signed-out visitors | `SignedInAppGate` redirects to `/can-i-afford-to-hire` |
| Routes | `/app/start`, `/app/new-decision` | Redirect to `/app` |
| Links | App sidebar "New Decision" and the dashboard "New Decision" button (now open or scroll to the `/app` form); `ContinueDecisionActions`, `ClientDetail`, `Invite` buttons (now `/app`); homepage header "Start free", Final CTA, sticky mobile CTA, Founder Story (now `/can-i-afford-to-hire`) | Repointed |
| Files removed | `src/components/landing/ReportFirstHero.tsx`, `src/pages/FirstDecisionExperience.tsx`, `src/pages/NewDecision.tsx`; tests `hero-first-click.test.tsx`, `run-progress-checklist.test.ts` (both tested `ReportFirstHero`) | Deleted |
| Dormant code kept | `src/lib/hero-idea.ts`, `src/lib/firstExperienceResolver.ts` (still used by `Auth.tsx` behind a flag; its destinations now redirect), `src/hooks/useFirstExperienceDemo.ts`, `src/components/first-experience/*` | Left |
| SEO | `/app` removed from `scripts/seo.routes.mjs`, `scripts/generate-sitemap.ts`, `public/sitemap.xml`, `public/prerender-urls.txt`; `RouteSEO` `/app` now `noIndex`; `vercel.json` adds `X-Robots-Tag: noindex` for `/app`; `public/llms.txt` drops the "Start a free Decision Run (/app)" link and "a new business"; static home hero links to `/can-i-afford-to-hire` | Done |
| Edge functions | `analyze-business`, `analyze-plus`, `analyze-preview`, `ai-narrator` (the engine) | **Kept**: the engine is on the KEEP list and serves signed-in `/app`, the demos and the hire calculator |
| Tables | `analyses` and related | Untouched |

### 7. Docs Studio: admin only

| Kind | Items | Action |
|---|---|---|
| Routes | `/docs` (was `ProtectedRoute`, any signed-in user) | Now `/admin/docs-studio` inside `AdminLayout` (admin guard). Old `/docs` sends admins to `/admin/docs-studio` (query kept) and everyone else to `/` (`LegacyDocsRedirect`) |
| Admin nav | "Docs Studio" added under Growth | Added |
| Public or user entry points removed | App sidebar "Reports"; mobile nav "Reports"; keyboard shortcut Alt+S; `/app` toolbar "Docs" button; results accordion "Documents / Open Decision Report"; `AccuracyTransparentResults` step 6 "Decision Report" and "Document Templates" cards (step 6 now links to the Founder Decision Review); `ScenarioWorkspace` promote now opens Docs Studio only for admins (others get a confirmation toast) | Removed |
| Copy | Pricing "Document Studio" (free and Plus items, table row); How It Works tool and Plus list; `site-schema.ts` and `index.html` JSON-LD `featureList`; static `/pricing` body; `tier-spec.ts` `locked_document_studio` upsell (reworded to the action plan) | Removed or reworded |
| Edge functions | `generate-document`, `generate-document-content`, `export-document`, `pdf-generator`, `parse-document`, `queue-export`, `doc-queue-worker` (`process-doc-job` is on `.deploy-ignore`) | Untouched (`pdf-generator` and the export path also serve analysis PDFs) |
| Kept | `/app/documents` (`MyDocuments`) lists `export_jobs`, which includes analysis PDF exports | Kept |
| Tables | `documents`, `document_versions`, `document_exports`, `document_downloads`, `doc_templates`, `doc_performance_signals`, `doc_generation_jobs`, `user_brand_profiles`, `branding_settings` | Untouched |

### 8. Content Studio: frozen, admin only

| Kind | Items | Action |
|---|---|---|
| Route | `/admin/content-studio` (already admin-only) | Kept |
| UI | "Frozen 2026-11-30" banner, title "Content Studio (frozen)", Generate button disabled, `generate()` returns before calling the edge function (`CONTENT_STUDIO_FROZEN` in `src/pages/admin/ContentStudio.tsx`). History stays readable | Done |
| Admin nav | Label "Content Studio (frozen)" | Done |
| Scheduled jobs | None calls `content-studio-generate` (checked every `cron.schedule` in `supabase/migrations`: `autoposter-publish-due`, `business-mail-tick`, `check-lifecycle-emails-hourly`, `cleanup_qoc_audit`, `growth-sync-daily`, `lead-intake-form-d`, `li-engagement-excerpt-purge`, `process-subscription-downgrades-hourly`, `reconcile-stripe-subscriptions-daily`, `send-weekly-insights-mondays`) | Nothing to disable |
| Edge functions | `content-studio-generate` (admin JWT only), `content-plan-import` (also used by the Autoposter) | Left deployed |
| Tables | `content_studio_generations` | Untouched |

### Not touched (KEEP list)

The engine; `/can-i-afford-to-hire`; `/demo/hiring-decision`, `/demo/price-change`, `/demo/second-location`, `/demo/founder-decision-review`, `/demo/consultant-founding-pilot`, `/demo/sample-decision-memo`; `/decision-review`; `/consultant-pilot`; `/pricing` (only feature lines for removed features changed, prices untouched); checkout (`create-checkout-session`, `engagement-checkout`) and `stripe-webhook`; auth and login; legal pages (`/privacy`, `/terms`, `/ai-policy`, `/dmca`, `/refund-policy`; the refund policy still names team seats and API usage as non-refundable, which is harmless and was left for legal review); blog; `/admin/growth`; `/admin/linkedin-growth`; `/admin/inbox`; `/admin/instagram-harvest` (unchanged).

## Tests

- New: `src/__tests__/narrow-core-2026-11-30.test.tsx` checks that every removed route redirects to a kept page, that signed-out `/app` goes to the hire calculator, that nothing removed is advertised, that Docs Studio is admin-only and in no public nav, that Content Studio is frozen and that both API functions return 410.
- Rewritten for the new hero: `hero-inline-input.test.ts`, `hero-example-decisions.test.tsx`.
- Updated: `homepage-shorter.test.ts`, `static-home-hero.test.ts`, `truth-claims-2026-10-24.test.ts`, `continue-decision-actions.test.tsx`.
