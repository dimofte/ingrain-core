# Content Structure

Content is organized as **courses → sections → topics → lessons → screens**. The example has
one sample course, "Houseplant Basics" ([`example/content/`](../../example/content/)). A host app brings its own.

A lesson is atomic: the learner finishes it in one sitting. It is a sequence of screens. A screen
holds an exercise or a short piece of information (1–3 paragraphs).

The source of a lesson is a Markdown file plus its converted `*.screens.json`. The
`content-seeding` skill turns the JSON files into seed SQL, and the app reads the screens from the
API. See [the content source contract](../specs/content-seeding/content-source-contract.md).

## Lesson types

Each topic has one or more **theory** lessons (primers) and then **practice** lessons (drills).

- **Primer:** new information.
- **Drill:** exercises only, no new information. Three kinds:
  - **anchor** — the first practice after a topic's primer; it fixes the concept that was just taught.
  - **review** — spaced repetition of the last few topics.
  - **recap** — a deeper pass over older topics.

Lessons are numbered per topic: `01` is the primer, then for example `02-anchor`, `03-review`.

## Exercise types

- **`multiple_choice_single`** — one correct answer.
- **`multiple_choice_multi`** — several correct answers.
- **`matching`** — pairs in two columns.
- **`ordering`** — put steps in order. The app shuffles them.

Wrong answers explain a misconception. They never judge the learner.
