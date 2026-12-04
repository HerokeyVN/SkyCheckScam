# SkyCheckScam v2

Vue 3 + TypeScript + Vite rewrite of SkyCheckScam (https://skycheckscam.com/), a community safety database for Sky: Children of the Light players. Client-only static site: no backend, no secrets in the browser, data served as sanitized static JSON.

The original Sky background (assets/images/bg4.jpg) is preserved and stays visible behind subtle glass surfaces on the sidebar, hero search panel, filter panel, cards and mobile navigation. See docs/design/design-system.md.

## Routes (hash routing, see docs/architecture/decisions/001-routing.md)
- #/ - home with hero search, real stats from the published dataset, quick actions, trusted list preview
- #/database - full database: browse all 482 published profiles, category tabs (All / Scammer / Ki sinh / Hack), accent-insensitive search, status filter, sort, pagination, filters preserved in the URL query
- #/report/:id and #/profile/:id - shareable detail pages using the legacy SCS IDs
- #/report - category-first report form (scam, unauthorized linking, account compromise) posting to the existing Google Forms gateway
- #/check - Facebook link parser with database matching, on-device screenshot OCR (tesseract.js, lazy loaded), deterministic chat risk-pattern checker, account-linking safety notes
- #/guide - trading and account-linking safety guide
- #/appeal - correction and appeal route through the operator Facebook contact recorded on the legacy site

## Develop
Requirements: Node 20 or newer.
- npm install
- npm run migrate - regenerate public/data from the legacy source (default source: ../original relative to this project, or pass a path: node scripts/migrate-data.mjs /path/to/original)
- npm run dev
- npm test - Vitest unit tests for the pure domain logic
- npm run build - typecheck (vue-tsc) plus production build into dist

## Data and moderation pipeline
Vue report form -> existing Google Forms -> private moderation -> manual export -> npm run migrate (validation plus email masking at export time) -> sanitized static JSON in public/data -> GitHub Pages.
No unreviewed submission is ever published automatically. Legacy records carry status legacy_published and category scam only; no verification, dates or evidence were invented for them. Full mapping and counts: docs/migration/data-migration.md and docs/migration/audit-output.json.

## Deployment (GitHub Pages)
Build with npm run build and publish the dist folder. dist contains CNAME (skycheckscam.com), the background and logos, and the sanitized data. Hash routing means no rewrite rules are needed and every route survives refresh and deep links. This repository copy has NOT been deployed; deployment is a separate authorized step.

## Known limitations
- Google Forms receipt cannot be verified from the browser. The form reports "submission attempted, receipt unconfirmed" instead of claiming success.
- OCR runs on-device through tesseract.js. The OCR code ships as a separate lazy chunk; tesseract.js loads its worker and language assets when OCR is first activated, which needs network access at that moment. Images themselves are never uploaded.
- Two long guide passages are English body text with full Vietnamese UI chrome; a full Vietnamese translation of the guide body is remaining work.
- Contrast was verified by design-token pairing, not by screenshot measurement. Visual QA at 360, 390, 768, 1024 and 1440 px widths still needs a human pass with screenshots before production release.
- The appeal route is the operator Facebook contact from the legacy site; there is no dedicated appeal form or receiver yet.
- vue-i18n v9 is used (npm prints a deprecation notice for v9/v10); upgrading to v11 is a planned maintenance step, not a blocker.

## Verification status (2026-12-04, this workspace)
- Unit tests: 18 of 18 passed (Vitest).
- Typecheck and lint: vue-tsc --noEmit passed (lint is aliased to the typecheck; no separate ESLint setup).
- Production build: passed. Main JS chunk 206.01 kB (73.28 kB gzip), lazy OCR chunk 16.39 kB, CSS 7.43 kB.
- Data reconciliation: 482 profiles, 482 unique IDs, 0 duplicate IDs, 33 legit records after one documented JSON repair, 0 unmasked emails in public/data or dist/data.
- Static preview: vite preview served index, manifest, data chunks and bg4.jpg with HTTP 200, then was stopped.
- NOT RUN: screenshot visual QA, real GitHub Pages deployment, live Google Forms submission.
