# Nori · Maths study companion

## Supabase edition

Open [Nori on localhost](http://localhost:3000/) while the local preview is running. This page shows a Supabase badge. Create an account and confirm your email in the same browser. Sign in to save work across devices. Guest work stays in memory. Offline passwords and records are never sent to Supabase.

## Offline edition

Open [public/index.html](public/index.html) in Chrome. No installation, terminal, server, cloud account or API key is needed. Keep the app folder intact. The Forest theme and tall Nori mascot are included.

## First session

1. Choose **Create a local account** or **Try as guest**. Use a unique test password of at least eight characters. Only the Supabase edition has email verification and password recovery.
2. Choose your grade, tier and current topic. Start from the maths library or add schoolwork.
3. Confirm the suggested topic and check the text. Choose **Plan revision from this work**, set your days and minutes, then preview and accept. An exam date is optional.
4. Use **Progress → View plan** to open any session. Edit the date, time, length, activity or topic. Choosing another unedited session's date swaps the two. After practice, review suggested changes before accepting them.

## Offline storage

A local profile stores its learning history and original files in this browser's IndexedDB. Use the same browser profile and file location to return. The email identifies the local profile. The study records and file contents are encrypted with a key derived from the local password. Browser storage can be cleared or evicted. Guest work disappears on reload. Keep original files separately and use test data during development. Local profiles will not automatically become Supabase accounts.

This version accepts JPG, PNG and PDF files up to 8 MB. PDF text extraction covers up to five pages and can misread equations. For images or scans, type the relevant question or notes. Marked work uses student-confirmed corrections. The app suggests one topic per upload using keywords. Lessons and practice use local maths templates for that topic. Both editions currently use local maths exercises and scheduling rules. AI inference, OCR and automatic grading of handwriting remain future work.

The 20 pilot topics cover shared introductory maths skills. Grade and tier set the initial difficulty. This is a starter library, not a reviewed full exam syllabus. The generator has 100 parameter combinations per topic at each of three levels. Flashcards use recall prompts with worked answers. Practice can continue after the pool is exhausted. Retry misses track the same topic and difficulty after a saved mistake. They are a proxy for repeated misconceptions until error classification is available.

## Source layout

- `public/src/app.js` and `ui.js` handle navigation and the shared interface.
- `library.js` defines maths topics, worked methods and numeric question generators. Keep topic IDs stable. The SQL seed uses the same zero-based positions.
- `study.js` manages sets, hints, flashcard ratings, difficulty and scores.
- `schedule.js` ranks learning signals, proposes study dates and keeps edited and completed rows.
- `schoolwork.js` handles local uploads and confirmation. `storage.js` handles encrypted storage.
- `public/vendor` contains the bundled Lucide icons and PDF.js modules with their licences. The PDF bundle is loaded only when needed.
- `tests` contains browser journeys, maths checks and schedule tests. Development tests use Node and Playwright. Neither is needed for students.

## Supabase setup

1. For a **new** project, run `supabase/001_schema.sql` once in the SQL Editor. If the tables already exist, skip it.
2. Run `supabase/002_maths.sql` to seed the course and 20 starter topics. This script can be run again. The app needs these rows to link a profile with its course. `003_checks.sql` is read-only.
3. For removal of uploaded originals, run `004_private_deletion.sql`. It adds a storage policy restricted to the signed-in owner. The app clears source metadata after the object is removed.
4. Copy `.env.example` to `.env.local` at the project root. Use the [project URL and publishable key](https://supabase.com/docs/guides/getting-started/api-keys) from Supabase Connect. Do not put a database password, server secret or service role key in the public variables.
5. In Authentication → URL Configuration, allow [local redirects](https://supabase.com/docs/guides/auth/redirect-urls) to `http://localhost:3000/**`. Add the exact hosted callback URLs when the domain is confirmed. Use the same browser to request and follow email links.
6. Codex can run `node --env-file=.env.local scripts/serve.mjs` with its bundled runtime. The server listens only on 127.0.0.1. The browser SDK is the distributed @supabase/supabase-js 2.121.0 UMD bundle, with its licence in public/vendor. No system installation is needed.

## Data model and pilot boundaries

The SDK uses the signed-in student's access token. It reads the seeded curricula and topics. Grade and display name are in profiles. Course settings and a versioned, resumable checkpoint covering sets, answers, mistake history, plans and file references live in student_subjects.preferences.noriV1. Concurrent checkpoint updates use an optimistic revision check. Reload before continuing when another device has changed the record.

The checkpoint is student-reported progress. It is not an authoritative exam record. Normalised item and attempt writes, independent answer validation, and AI metering remain server work. A future grading service should validate answers before using the restricted tables. Supabase stores source text and file metadata in sources and originals under owner/source/original in the private nori-schoolwork bucket. Storage and database operations are separate requests. Before scaling beyond the pilot, add reconciliation for interrupted uploads, deletions and partial profile saves.

## Verification and release

- `node --env-file=.env.local scripts/check-supabase.mjs` checks the signed-out Auth endpoint and database permissions without reading student data. An anonymous 401 on private tables is expected.
- `tests/library.cjs` and `tests/planner.cjs` use Node. The browser tests use Playwright and Chrome. Run the local preview for `tests/cloud.cjs` (mock requests) and `tests/connection.cjs` (signed-out live settings only). `tests/browser.cjs` exercises the offline app.
- Before inviting students, test the live project with two confirmed accounts, including cross-account file access and removal. Verify that an upload survives a new sign-in.
- Vercel uses `node scripts/build.mjs` to generate `dist/`. Configure both values under Project Settings → Environment Variables before deploying. Only the project URL and publishable key are included in the generated config. Keep the .env files, development server and SQL outside the deployed static directory.
