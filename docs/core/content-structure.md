# Content Structure

Content is organized as **courses → sections → topics → lessons**. The only active course is
**couple communication**, delivered as 3 sub-courses (Couple Foundations, Conflict Toolkit, Going
Deeper) totaling 120 topics across 21 sections, ~17 weeks at one topic/day.

A lesson is atomic — done in one sitting — and is a sequence of **screens**, like Duolingo. A screen
holds either an exercise or a short piece of information (1–3 paragraphs).

The content source of truth is Markdown in the content repo. The content repo converts each lesson to a
committed `*.screens.json`; this repo turns those JSON files into seed SQL (`server/db/seeds/content/`,
via the `content-seeding` skill), and the app reads screens from the API. See
[`../specs/content-seeding/content-source-contract.md`](../specs/content-seeding/content-source-contract.md).

## Lesson types

Each topic has one **theory** lesson followed by one or more **practice** lessons.

### Theory
New information, interleaved with a few MCQs (2–3 per lesson) that either reinforce retention or act
as leading questions ("can you guess why X happens?") that set up the next point.

### Practice (exercise-only)
No new info — reinforcement and spaced-repetition retrieval. Three kinds, scheduled per-section by
learning-science principles (spaced repetition, interleaving, retrieval, desirable difficulty):

- **anchor** — first practice after a topic's theory; cements the just-taught concept.
- **review** — spaced repetition over the last ~3–5 topics (recency-weighted).
- **recap** — deeper pass over ~10–12 older topics (excluding the last 3) to fight forgetting.

A review/recap is filed at the topic position where it's scheduled. Lessons are numbered per topic
from `02` (`01` is theory): e.g. `02-anchor`, `03-review`, `04-recap`.

## Exercise types

The screen types currently authored:

- **`mcq-single`** — multiple choice, single answer. Flavors: `scenario`, `recall`,
  `discrimination`, `inference`.
- **`mcq-multi`** — multiple choice, multiple answers (multi-select).
- **`matching`** — 2-column pairing (left = concept/label, right = behavioral example).
- **`ordering`** — arrange steps or sentence fragments in order (app shuffles for display).
- **`recognition-reflection`** — a couple-specific, **non-scored** self-observation prompt; no right
  answer.

Each scored screen carries a difficulty **level 1–5**. Practice lessons hold a floor of **L3** (no
L1/L2): they open with an easy L3 warmup and close with an L4–L5 capstone.

### UI notes / future variations (not MVP)
- Options should support both short answers (compact, same-line) and long answers (button-like, own
  line).
- Timed variants (add a time bar), 2-card single-answer for quick series/micro-scenarios, and
  bingo-style multi-select matrices are possible later but out of current scope.
- Some practice exercises run in series, building toward a micro-scenario.

## Emotional-safety constraints (relevant to UI/UX)
Destructive patterns (contempt, shame, stonewalling) use third-person scenarios with fictional
characters — the learner is never asked to score their own behavior. Wrong answers reveal a
misconception, never a moral failing. `recognition-reflection` items are explicitly unscored and
should not present pass/fail feedback.
