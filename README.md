# Nori · Local edition

Open [public/index.html](public/index.html) in Chrome. No installation, terminal, server, cloud account or API key is needed. Keep the app folder intact. The Forest theme and tall Nori mascot are included.

## First session

1. Choose **Create a local account** or **Try as guest**. Use a unique test password of at least eight characters. There is no email verification or password recovery yet.
2. Choose your grade, tier and current topic. Start from the maths library or add schoolwork.
3. Confirm the suggested topic and check the text. Choose **Plan revision from this work**, set your days and minutes, then preview and accept. An exam date is optional.
4. Use **Progress → View plan** to open any session. Edit the date, time, length, activity or topic. Choosing another unedited session's date swaps the two. After practice, review suggested changes before accepting them.

## What stays local

A local profile stores its learning history and original files in this browser's IndexedDB. Use the same browser profile and file location to return. The email identifies the local profile. The study records and file contents are encrypted with a key derived from the local password. Browser storage can be cleared or evicted. Guest work disappears on reload. Keep original files separately and use test data during development. Local profiles will not automatically become Supabase accounts.

This version accepts JPG, PNG and PDF files up to 8 MB. PDF text extraction covers up to five pages and can misread equations. For images or scans, type the relevant question or notes. Marked work uses student-confirmed corrections. The app suggests one topic per upload using keywords. Lessons and practice use local maths templates for that topic. There is no AI inference, OCR, automatic grading of handwritten work, outbound API traffic or paid usage.

The 20 pilot topics cover shared introductory maths skills. Grade and tier set the initial difficulty. This is a starter library, not a reviewed full exam syllabus. The generator has 100 parameter combinations per topic at each of three levels. Flashcards use recall prompts with worked answers. Practice can continue after the pool is exhausted. Retry misses track the same topic and difficulty after a saved mistake. They are a proxy for repeated misconceptions until error classification is available.

## Source layout

- `public/src/app.js` and `ui.js` handle navigation and the shared interface.
- `library.js` defines maths topics, worked methods and numeric question generators. Keep topic IDs stable. The SQL seed uses the same zero-based positions.
- `study.js` manages sets, hints, flashcard ratings, difficulty and scores.
- `schedule.js` ranks learning signals, proposes study dates and keeps edited and completed rows.
- `schoolwork.js` handles local uploads and confirmation. `storage.js` handles encrypted storage.
- `public/vendor` contains the bundled Lucide icons and PDF.js modules with their licences. The PDF bundle is loaded only when needed.
- `tests` contains browser journeys, maths checks and schedule tests. Development tests use Node and Playwright. Neither is needed for students.

## Cloud phase · pending

This is a standalone browser client. Only `public` is web content. The Vercel configuration points there for an eventual static preview. The planned Next.js server, Supabase Auth, cross-device sync, private storage integration and AI gateway remain to be built. No credentials belong in public files. Do not use this local release as the hosted student service.

For a new Supabase test project, the future SQL Editor order is:

1. `supabase/001_schema.sql` creates the 16 tables, foreign keys, indexes, grants, row policies and private bucket. It assumes Supabase Auth, Storage and PostgreSQL 15 or newer. Run once on a new project.
2. `supabase/002_maths.sql` seeds the course, chapter groups, 20 topics, one shared skill per topic and draft summaries. Review materials before approval.
3. `supabase/003_checks.sql` reports policies, table security, topic counts and bucket configuration.

These scripts have not been applied. Before a pilot, validate them in a disposable Supabase project. Test two real accounts for isolation across every private table, cross-owner foreign keys and file operations. Insert each source row before uploading the original to its matching path. Use a trusted backend for deletion, scoring, attempt writes and usage accounting. Signed links should be short-lived. Configure email confirmation and recovery. Implement request deduplication, the 2/4/1 daily limits, the pilot time zone and the monthly cap before enabling paid features.

## Supabase configuration for the cloud phase

The current static build saves data locally and makes no API calls. Adding environment variables alone does not switch it to Supabase.

- Use the **Connect** dialog in the Supabase project for the project URL and publishable key. For local development use the two entries in `.env.example` in a private `.env.local` beside this README. Keep the real settings outside `public/`.
- When the Next.js integration is ready, add the same names in the Vercel project's **Settings → Environment Variables**. Set production and preview values separately, then deploy again. Prefer a separate test project for previews.
- Never include a database password, secret key or service role key in these public variables. See the [Supabase key guide](https://supabase.com/docs/guides/getting-started/api-keys).
- If the database tables already exist, skip the first SQL file. Check the existing schema and policies before seeding.
