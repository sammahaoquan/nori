# Personal onboarding and revision update

Run `supabase/005_curriculum_and_learning.sql` in the Supabase SQL Editor after the existing 001 and 002 setup. Do not rerun 001. The new migration is safe to repeat. It preserves existing students, uploads and topic identifiers. Its final query should return 44 topics.

This release adds a two-step profile covering goals, study history, struggles and achievements before suggesting starting topics. Students can upload notes or start without them. Profile answers, confidence and review dates sync through the existing private `student_subjects.preferences.noriV1` checkpoint. No new private table or access policy is required. They are student-reported data, not authoritative assessment records.

Revision plans have agenda, calendar and board views. Recent quiz results determine review intervals. Independent success on at least three questions moves the next review to 3 days, then doubles up to 30 days. A missed answer returns the topic after one day; successful self-rated cards return after two days. Manual completion alone does not establish mastery. Use Suggest changes after a session to review and accept an updated plan. Completed and manually edited sessions are retained.

Text PDFs and pasted notes can suggest multiple matching topics for student confirmation. Selected topics feed the plan. Quizzes and flashcards launched from a source use the matching maths templates. They are not AI-generated from the exact source text. Scanned pages still require typed notes. AI source synthesis, OCR and live AI chat are not enabled by this release.

The catalogue expands from 20 to 44 focused topics, including 8 Higher-only additions. It is not a complete syllabus. The SQL also adds 748 draft summaries, quizzes and flashcards. Teacher review is still needed before approving database materials. The current browser uses matching bundled templates; it does not yet fetch the materials table. Regenerate the SQL after changing curriculum templates with `node scripts/seed-curriculum.cjs`.

No new environment variables are required. Keep the existing Vercel Supabase variables. GitHub pushes to the connected production branch should trigger Vercel automatically.

Verification includes the maths and scheduler unit tests, the full offline browser flow, mobile layouts and simulated Supabase login, upload, profile restore and student isolation. The migration must be run against your Supabase project by the project owner. No production database migration is executed by the code push.
