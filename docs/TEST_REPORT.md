# Genie Lab test report

**Date:** 12 December 2026
**Result:** no errors found. Every check that could run passed. One area could not be tested (database mode) and five lower-priority findings are listed below.

## What was tested

- **Code:** the local working tree on `main` (base commit `5cfac62`), including the uncommitted Version 2 course and module images.
- **Build:** a production build (`next build`, Next.js 16.5.1, Node 24.15.0), served with `next start`.
- **Storage and sign-in:** local file storage and the development sign-in, which is how the test suites run.
- **Not tested:** the live deployed site, and anything that needs Postgres. See finding 1.

## Results

| Check | Result | Detail |
|---|---|---|
| Content build (`npm run generate`) | Pass | Version 1: 10 days, 40 of 40 lessons. Version 2: 11 modules, 44 of 44 lessons, 22 image files for 11 of 11 modules |
| Typecheck (`npm run typecheck`) | Pass | 0 errors |
| Unit tests (`npx vitest run`) | Pass | 235 passed, 0 failed, 15 skipped (13 files) |
| Production build (`npx next build`) | Pass, with warnings | 229 static pages generated; 2 Turbopack warnings and 1 workspace warning (findings 2 and 4) |
| Browser tests (`npx playwright test`) | Pass | 383 passed, 0 failed, 6 skipped (389 tests, 11 files, 1.9 minutes) |
| Page crawl for errors | Pass | 196 page visits as three kinds of user, 0 problems |
| Error paths and access control | Pass | 22 direct requests, all answered as expected |
| Server log | Clean | No errors or unhandled exceptions during the crawl or the probes |

There is no lint script in this repository, so no lint check was run.

### Unit tests by file

| File | Passed | Skipped |
|---|---|---|
| `parser.test.ts` | 114 | |
| `v2-rules.test.ts` | 26 | |
| `v2-curriculum.test.ts` | 14 | |
| `schedule.test.ts` | 13 | |
| `work.test.ts` | 13 | |
| `design-system.test.ts` | 10 | |
| `v2-images.test.ts` | 10 | |
| `home.test.ts` | 9 | |
| `progress.test.ts` | 9 | |
| `curriculum.test.ts` | 6 | |
| `nav.test.ts` | 6 | |
| `programme.test.ts` | 5 | |
| `pg-stores.test.ts` | | 15 (needs `TEST_DATABASE_URL`) |

### Browser tests by file

| File | Tests | Covers |
|---|---|---|
| `foundation.spec.ts` | 132 | Layout, navigation, sign-in, accessibility across routes and widths |
| `home.spec.ts` | 101 | Home page states, Help drawer, responsive layout |
| `lesson.spec.ts` | 66 | Lesson pages, lesson bar, reading and practical lessons |
| `work.spec.ts` | 38 | My work, drafts, submissions, uploads |
| `flows.spec.ts` | 19 | End-to-end user flows from the IA document |
| `syllabus-and-day.spec.ts` | 13 | Version 1 archive pages |
| `v2-platform.spec.ts` | 8 | Resume, role separation, concurrent submits, validation, keyboard use, Version 1 records untouched |
| `v2-images.spec.ts` | 3 | Module thumbnails and overview images, reserved space, navigation |
| `v2-slice.spec.ts` | 2 | Module 1 start to submit |
| `v2-course.spec.ts` | 1 | Whole course, Modules 1 to 11 |
| `accounts.spec.ts` | 6 skipped | Database accounts (needs `E2E_DATABASE_URL`) |

### Page crawl

The crawl started from the main pages and followed every same-site link. On each page it recorded console errors and warnings, uncaught page errors, failed requests, HTTP 4xx and 5xx responses, broken images, images without an `alt` attribute, sideways scrolling, pages without exactly one `h1`, and error text.

| User | Width | Pages visited | HTTP status | Problems |
|---|---|---|---|---|
| Learner who has finished the course | 1280px | 77 (all 44 lessons, 11 module pages, 11 record pages) | 77 × 200 | 0 |
| Learner on a first visit | 390px | 29 | 29 × 200 | 0 |
| Admin | 1280px | 90 (17 intern pages, 44 intern record pages, 1 attachment) | 90 × 200 | 0 |

### Error paths and access control

| Request | As | Response | Expected |
|---|---|---|---|
| `/no-such-page`, `/modules/0`, `/modules/12`, `/modules/abc`, `/modules/1/9-9` | Learner | 404 | Yes |
| `/modules/5/5-1`, `/modules/5/record` (locked module) | New learner | 200 with a "This lesson is locked" notice; no lesson content, no answer fields, no Submit answers button | Yes |
| `/admin`, `/admin/interns/walk-a`, `/admin/interns/walk-a/modules/1`, another intern's attachment | Learner | 404 | Yes |
| Unknown intern, module 12, unknown attachment, path-traversal intern ID | Admin | 404 | Yes |
| `/v2/images/module-01-thumb.webp` | Learner | 200, `image/webp` | Yes |
| `/v2/images/module-12-thumb.webp` | Learner | 404 | Yes |
| `/share/not-a-token` | Learner | 404 | Yes |
| `/sign-in` while signed in | Learner | 307 to `/` | Yes |
| `/favicon.ico`, `/robots.txt` | Learner | 404 | See findings 5 and 6 |

## Findings

Ordered by how much they matter before a deployment. None is a failing test.

### 1. Database mode is untested (gap, high)

Production stores accounts and records in Postgres. Nothing that depends on it ran here, because there is no local Postgres database:

- 15 unit tests in `tests/unit/pg-stores.test.ts` were skipped, including the 6 for the Version 2 record store and admin roles.
- 6 browser tests in `tests/e2e/accounts.spec.ts` were skipped.
- Migration `db/migrations/002_v2_records.sql` has never been applied to a real database.
- `scripts/create-intern.ts --admin` has not been run against a database.

**To close it:** run the suites with `TEST_DATABASE_URL` and `E2E_DATABASE_URL` pointing at a throwaway Postgres database.

### 2. Build warning: admin directory lookup traces the whole project (medium)

`src/lib/platform/directory.ts:48` reads a folder whose path is built at runtime:

```ts
names = await readdir(join(this.root, folder));
```

Turbopack cannot tell which files this touches, so it includes the whole project, source and `public/` included, in the server bundle for the admin routes. The build still succeeds. On a host with function size limits this slows deployments and can eventually fail them.

**Fix:** mark the call as intentionally dynamic, as the warning suggests: `readdir(/* turbopackIgnore: true */ join(this.root, folder))`. This code path is only used with local file storage.

### 3. Module images are revalidated on every view (low)

The 22 module images are served with `Cache-Control: public, max-age=0`. Their addresses already carry a content fingerprint (`?v=<hash>`), so they could be cached for a long time, but at present the browser re-checks each one on every page view.

**Fix:** add a `headers()` rule in `next.config.ts` for `/v2/images/:path*` with `public, max-age=31536000, immutable`.

### 4. Workspace warning on every build and start (low)

```
Next.js ignored package-lock.json in /Users/joystyle because it is outside the current Git repository
```

A stray `package-lock.json` in the home folder makes Next.js print this each time. It affects this machine only and does not change the build.

**Fix:** set `turbopack.root` in `next.config.ts`, or remove the stray file if nothing uses it.

### 5. No favicon (low)

`/favicon.ico` returns 404 and the root layout declares no icon, so browser tabs show a blank icon.

**Fixed after this report:** `src/app/icon.svg`, `src/app/favicon.ico` and `src/app/apple-icon.png` now provide the platform icon.

### 6. No `robots.txt` and no security headers from the app (observation)

- `/robots.txt` returns 404. Only `/share/*` sends `X-Robots-Tag: noindex`. Signed-in pages are not reachable by crawlers, but the sign-in page can be indexed.
- The app sets no `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` or `Referrer-Policy` header. Page responses do send `Cache-Control: private, no-store`, and the `X-Powered-By` header is turned off.

These were measured on the local production server; a hosting platform may add headers of its own.

## Not covered

- The live deployed site.
- Postgres storage, real accounts and the real sign-in provider (finding 1).
- Browsers other than Chromium, and physical phones.
- Load and performance testing.
- Dependency vulnerability audit (`npm audit`).

## How to run it again

```sh
npm run generate          # content build
npm run typecheck
npx vitest run            # unit tests
npx next build            # production build
npx playwright test       # browser tests; uses the build above
```

Use `npx next build` rather than `npm run build` for a test run: `npm run build` first applies database migrations when a database is configured.
