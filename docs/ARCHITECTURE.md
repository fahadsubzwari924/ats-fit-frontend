# Architecture — ats-fit-frontend

## Purpose

Describe what the system does for users and the main runtime boundaries.

## Context diagram

- **Actors**: (users, admins, other services)
- **External systems**: (payments, email, identity)
- **This repo**: (apps, packages, workers)

## Logical structure

| Area | Responsibility | Key modules |
|------|------------------|-------------|
| UI / API edge | Transport, validation at boundary | _TBD_ |
| Application | Use cases, orchestration | _TBD_ |
| Domain | Entities, invariants, policies | _TBD_ |
| Infrastructure | DB, queues, object storage, 3rd-party SDKs | _TBD_ |

## Data flow

1. Request/event enters at: _TBD_
2. Authoritative state lives in: _TBD_
3. Async work is handled by: _TBD_

## Key decisions

| Decision | Why | Tradeoff |
|----------|-----|----------|
| Tairly design system lives in `src/scss/tairly/` (tokens + component CSS copied from `design-system/project`) and `src/app/shared/design-system/` (Angular icon, button, badge, field, password input and strength, alert, divider, context help, spinner, stepper, progress steps, file dropzone); printed-page previews use `_paper.scss` | One source for colours, type and components; matches the React design-system markup class for class | CSS is a copy: change the design system first, then copy it here |
| Signed-in pages render inside `root/layout` (sidebar, top bar, bottom nav on phones); only `<main>` scrolls | Same frame on every page; top-bar title comes from route `data.title` | Pages must not rely on window scroll |
| Sign in, sign up and Google sign-in all finish through `AuthSessionService.start()` (save token and user, then beta invite → `returnUrl` → beta pending → Home) | One place for post-sign-in routing, so email and Google behave the same | Any new sign-in method must call it |
| Onboarding follows the server's `onboardingStep` (upload → reading → review → numbers → ready → done); `onboardingGuard` keeps users on `/onboarding` until it is `done`, even though the server marks onboarding complete from `numbers` | Leaving halfway resumes on the same screen; Ready is not skipped | A failed `done` save is let through locally so nobody is trapped |
| Jobs and applications are one list: `features/jobs` (list `/jobs`, add `/jobs/new`, job page `/jobs/:id`); `/applications` redirects to `/jobs`; Home (`features/home`) pastes a job → `POST /jobs` (saves + free fit check) → `/jobs/:id` | One place per job from paste to offer; the user confirms details before spending a credit | Old dashboard/tailor modals stay until My resume and Settings are rebuilt |
| The job page owns a page-scoped `JobPageStore` (summary from `GET /jobs/:id`, record from `GET /job-applications/:id`, run polling with `exhaustMap`, generation); tabs (Overview, Resume, Cover letter, Application, Notes) read it and sync with `?tab=` | Tabs share one load and one poll; reload keeps the tab | Tabs must go through the store to refresh the summary after changes |
| Tailoring progress shows the backend's real stages (reading_job → rewriting → building_pdf → saving); every change is reviewed as a word-level diff (`utils/word-diff.util.ts`, LCS) with Accept / Edit / Revert saved with `expectedVersion` | Honest progress and nothing silently changed; stale tabs get a 409 and reload | Diff is client-side, so very long lines cost O(n·m) |
| My resume (`features/my-resume`, `/resume`, `?tab=resume|numbers|past`) has a page-scoped `MyResumeStore`; it reuses onboarding's `app-resume-paper` (new `base` mode), questions API and reading stages (`readingSteps`). Downloads ask for a short-lived signed link (`users/resumes/active/download`, `users/past-resumes/:id/download`); the replace quota comes from `users/resume-profile-status` | One base resume, never edited in place; the private bucket is never linked directly | Replace and restore reload the store; a new file's questions only show once it is read |
| Settings (`features/settings`, `/settings?tab=plan|payments|account`, `/settings/upgrade`, `/settings/cancel`) replaces `features/billing`; `/billing` redirects to `/settings` and keeps `?payment=success`, which starts polling `subscriptions/me` until Pro is on. Prices come only from `GET subscriptions/plans`; credits use `QuotaState` (same numbers as the top bar); plan limits live in `settings.constants.ts` and must match the backend rate limits. Card and receipts open the payment partner's page (`POST subscriptions/customer-portal`). Light/dark is `AppearanceService` (`data-theme` on `<html>`, saved on this device) | One place for plan, payments and account; no card form, no hard-coded price | Cancel needs the subscription id, which `subscriptions/me` lacks, so it is read from `subscriptions/user/subscriptions/:id` |

## Non-goals

- _List explicit out-of-scope items to prevent accidental coupling_

## Evolution

- Next likely split: _TBD_
- Deprecations: _TBD_
