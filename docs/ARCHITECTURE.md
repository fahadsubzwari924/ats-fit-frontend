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
| Tairly design system lives in `src/scss/tairly/` (tokens + component CSS copied from `design-system/project`) and `src/app/shared/design-system/` (Angular icon, button, badge) | One source for colours, type and components; matches the React design-system markup class for class | CSS is a copy: change the design system first, then copy it here |
| Signed-in pages render inside `root/layout` (sidebar, top bar, bottom nav on phones); only `<main>` scrolls | Same frame on every page; top-bar title comes from route `data.title` | Pages must not rely on window scroll |

## Non-goals

- _List explicit out-of-scope items to prevent accidental coupling_

## Evolution

- Next likely split: _TBD_
- Deprecations: _TBD_
