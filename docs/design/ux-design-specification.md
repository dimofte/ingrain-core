# eql UX Design Specification

The design intent behind the app: what the experience must feel like, and the UX rules that hold across screens. It does **not** repeat what the code already defines:

- **Tokens** (colors light/dark, fonts, spacing, radii, shadows): [`client/tamagui.config.ts`](../../client/tamagui.config.ts) is the source of truth.
- **Screen layouts and components:** the code in `client/src/app/` and `client/src/components/`, plus the mockups in this folder ([design.html](design.html), [design-lesson.html](design-lesson.html), [pacing-design.html](pacing-design.html)).
- **Feature behavior:** the specs and plans in [`docs/specs/`](../specs/INDEX.md).

When the code and a mockup differ, the code is current unless a spec says the mockup is the target.

Superseded versions (full token tables, component prop lists, palette history): `git log -- docs/design/ux-design-specification.md`. Explorations: [`docs/archive/design/`](../archive/design/).

---

## 1. Product and experience goals

**eql** helps people close the gap between knowing and doing in communication skills ("I know how to communicate better, but I struggle to apply it in real life"). It pairs short lessons in the app with real-world practice.

**Target feeling:** "I'm making real progress in how I communicate."
- **Accomplishment** — visible progress, both in lessons and in real life.
- **Focus** — no distractions during a lesson. The lesson-taking experience is the most important thing to get right.
- **Support** — a helpful companion, not a judge. Warm, encouraging copy.

**Tone of the UI:** elegant, calm, text-first (like Imprint or Blinkist). Progress and celebration are low-key (some Duolingo mechanics, not its gamification). Not childish, not corporate.

**Platform:** native-first (iOS/Android); the web PWA must look the same (see project-context rule 4).

## 2. Visual direction

- **Aegean blue** is the primary action color; **terracotta** gives warmth (the lesson hero card gradient, accents); **sage green** means success and completion. Warm cream backgrounds, white cards.
- **Type:** Newsreader (serif) for display and titles, Inter for body and UI.
- **Decoration defers to content** (iOS HIG: clarity, deference, depth). The hero card has a concentric bookmark (two transparent-white shapes) and a corner fold; quests use a seedling (growth) motif. Decorations use transparent white so they work in light and dark mode.
- **Dark mode:** warm near-black brown surfaces; the hero gradient becomes a deeper, muted terracotta so it still glows without looking neon.

## 3. Core UX patterns

Names: **primer** = theory lesson, **drill** = practice lesson, **quest** = daily real-world practice (see root `AGENTS.md`).

**Lessons and the lesson list**
- A lesson is atomic: done in one sitting, a sequence of screens (info or exercise).
- Lessons are grouped into numbered sections and topics. A topic shows a **step strip** of its lessons (primer and drills); done steps are green, the current step is the main "start" affordance, locked steps are dim.
- **Daily pacing:** primers are limited per day (soft limit, then a hard "tomorrow" state); drills are never limited. The limits must feel like guidance, not punishment. Details: the pacing plan in `docs/specs/archive/plans/` and [pacing-design.html](pacing-design.html).
- No estimated completion times on lessons: they vary too much between users to be honest. Use a one-line teaser instead.
- Adaptive repetition (re-showing failed exercises in later lessons) happens silently; no preview of it during a lesson.

**Exercises** (single and multiple choice, ordering, matching): immediate feedback after each answer; errors show inline with the accent color, never as a blocking modal. The ordering and matching designs are in [design-lesson.html](design-lesson.html).

**Quests (daily practice)**
- Quests are unlocked by lessons and are independent of lesson completion afterwards.
- **Countable quests** show a row of dots for the target reps; `+` logs one rep. Long runs collapse into a numbered big dot. After the target, a hollow "keep going" dot invites more practice.
- **One-time quests** have a single check button ("Your move" → "Nailed it"), which locks when done.
- A user has at most 5 active quests; quests can be paused, archived and repeated from the quest catalog.

**Empty and first-run states:** always show the clear next action ("Start your first lesson"), in a warm tone. Disable unavailable actions and say why.

## 4. Consistency rules

- **Touch targets:** at least 44×44 pt, at least 8 pt apart.
- **Press feedback:** every button has a pressed state (slight scale-down and darkening).
- **Success:** a brief, subtle celebration (scale + check), never a long interruption.
- **Loading:** skeletons that match the shape of the content; never block the whole screen for a partial load.
- **Layout:** designed for a 375×812 phone, works down to 320 px wide, respects safe areas. On tablet and desktop web the content is centered with a max width (about 480 px on web).

## 5. Accessibility

- Text contrast WCAG AA (4.5:1) at minimum; visible focus indicators; information never by color alone.
- Support larger text (up to 200%).
- Every interactive element has an accessibility label; quest counts and progress are announced to screen readers; headings are in order.
- Respect reduced motion: turn off decorative animation, keep essential state transitions.
- No time-limited interactions; gestures (swipe, drag) should have a non-gesture alternative where possible.
