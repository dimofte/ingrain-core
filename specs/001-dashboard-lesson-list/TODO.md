# TODO: Finalize 001-dashboard-lesson-list

Complete the steps below in order. Check off each step as you finish.

1) Run Supabase locally and apply local seed (`supabase/seed.sql`)
- `pnpm supabase start`
- `pnpm supabase db reset`
- Confirm the local seed ran: `supabase/seed.sql`

2) Verify seed data directly in the DB (User Story 4 manual checks)
- Courses: `SELECT id, name, description FROM public.courses;`
- Sections: `SELECT id, course_id, name FROM public.sections;`
- Lessons: `SELECT id, name, lesson_order FROM public.lessons ORDER BY lesson_order;`
- Course progress: `SELECT user_id, course_id, current_lesson_id FROM public.user_course_progress;`
- User progress: `SELECT user_id, lesson_id, is_completed, completed_at FROM public.user_lesson_progress;`
- Practice: `SELECT user_id, practice_id, today_practice, is_active FROM public.user_practice;`
- Streak: `SELECT user_id, current_streak, last_activity_date FROM public.user_streaks;`

3) Verify dashboard UI (US1)
- Open `/` while authenticated (use `.auth/storageState.json` or log in).
- Confirm:
  - Hero card shows “Continue Learning” and a lesson title.
  - “Today’s Practice” shows practice card with “Practiced 3x today” or shows “+ Add Practice” if no practice.
  - Footer shows completion % and hides streak when current_streak = 0.
- Files to check: `app/(tabs)/index.tsx`, `components/domain/DashboardHero.tsx`, `components/domain/PracticeCard.tsx`, `components/domain/ProgressFooter.tsx`.

4) Verify lesson list UI + navigation (US2)
- From dashboard hero card, navigate to `/lessons`.
- Confirm:
  - Header shows back button + “Active Listening”.
  - Lesson cards render with correct status and border colors.
  - Back button returns to dashboard.
- Files to check: `app/(tabs)/lessons/index.tsx`, `components/domain/LessonListHeader.tsx`, `components/domain/LessonCard.tsx`.

5) Verify lesson card expansion + CTA navigation (US3)
- On `/lessons`, click a completed lesson → REVIEW button appears.
- Click “Up Next” lesson → START button appears.
- Click locked lesson → no expansion.
- Click REVIEW/START → navigates to `/lessons/[id]`.
- Confirm back button returns to lesson list.
- File to check: `components/domain/LessonCard.tsx`, `app/(tabs)/lessons/[id].tsx`.

6) Validate timing requirements (SC-002/003/005/006)
- Dashboard load <2s and lesson list load <2s (use browser devtools performance or simple stopwatch).
- Card expansion animation completes <300ms.
- Back navigation completes <500ms.
- Files: `tamagui.config.ts` (quick = 250ms), `components/domain/LessonCard.tsx`.

7) Responsive QA (SC-009)
- Check dashboard + lesson list at mobile, tablet, desktop widths.
- Ensure cards, header, and footer are readable and not clipped.

8) Run E2E tests (US1–US3)
- `pnpm test` (Chromium)
- If needed, `pnpm test:e2e`
- Confirm `e2e/tests/dashboard-lesson-list.spec.ts` passes.

9) Code cleanup + accessibility audit
- Ensure no console logs remain in feature code.
- Verify all interactive elements have `data-testid` and `accessibilityLabel`.
- Key files: `app/(tabs)/index.tsx`, `app/(tabs)/lessons/index.tsx`, `components/domain/*.tsx`.

10) Update tasks checklist
- Mark complete: T005, T056, T072–T087 in `specs/001-dashboard-lesson-list/tasks.md` once steps above are done.



=========
My prompt after my own code review:
```
there are 2 changes I want to make: 
  1. the database changes shouldnt be a migration,
  instead they should be a seed.sql (any reasons not to? this seeding should be for local only; if the current
  migration contains structural changes they should be kept in the migration)
  2. for the dashboard data fetching: we should use a shortcut to get the latest lesson - table
  user_course_progress, column current_lesson_id. We dont have to fetch from user_lesson_progress, that table is too
  big. You can ask as many questions as needed in order to clarify the 2 topics. Make sure the new changes are
  clearly marked as the only remaining coding tasks in the documentation (all the rest has been implemented, these
  are changes after the code review)
  ```