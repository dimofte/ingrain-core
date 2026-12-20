# Ordering Exercise Redesign — Design

**Date:** 2026-08-04
**Status:** Approved; implementation plan follows
**Design source:** `docs/design/design-lesson.html` → "Ordering Exercise" section
**Content source:** `../content/instructions/quiz/ordering.md`

## Summary

Replace the ordering exercise UI entirely. Today the learner taps phrases from a
word bank and they append into a "notebook" answer area; on a wrong answer the
sheet prints the full correct order. The new screen puts **every step on screen
from the start** as a stack of cards the learner **drags** into sequence, each
card carrying its current position as an oversized watermark numeral. Feedback
becomes **per-mistake notes** authored in the content repo — never the correct
order.

## Goals

- Match `design-lesson.html`'s ordering section exactly (in-progress, dragging,
  correct, correct-without-feedback, incorrect).
- Adopt the content repo's ordering feedback model (`quiz/ordering.md`) in the
  ui2 schema, the seeding validator, and the docs.
- Unblock the content pipeline: the converter currently drops ordering feedback
  lines because there is no field for them.
- Keep the screen working with today's seeded content, which has no feedback
  fields at all.

## Non-Goals

- No in-screen retry after a wrong answer (Continue only, as with MCQ and
  matching; the retry is the mistake-repetition queue).
- No generic reusable `<SortableList>` primitive — one consumer.
- No inline ordering variant (sentence fragments); the content repo marks it
  TBC and the app supports one ordering type.
- No re-authoring or re-publishing of lesson markdown (content-repo work,
  tracked as a follow-up).

## Decisions

| Question | Decision |
|---|---|
| Reorder interaction | Real drag only — no tap fallback, no arrow buttons |
| Drag activation | Press-and-move anywhere on the card; grip is affordance only |
| ✓ / ✗ marks | ✓ only for cards in their correct slot; ✗ only for cards whose error piece fired; everything else neutral |
| Feedback data | New optional fields in `OrderingContent`, mirroring `quiz/ordering.md` |
| Cross-repo scope | ui2 **and** the content repo converter + validator |
| Initial shuffle | Fisher–Yates, reshuffled if it lands on the correct order |
| Check gating | Always enabled (design shows no disabled Check for ordering) |

## User Flow

1. The question renders, then a hint line — ↑ icon + "Drag the steps into the
   right order" — then the card stack in shuffled order. Each card shows its
   current position (1..N) as a large numeral watermarked on the trailing edge.
2. The learner presses anywhere on a card and drags. The card lifts (rotated,
   scaled, elevated shadow, primary-pale border); the other cards dim; the slot
   it will fall into shows as a dashed primary-pale outline holding the numeral.
   Cards spring aside as the drag crosses their midpoints.
3. On release the card lands, the order commits, and all numerals renumber.
4. **Check** is always enabled. Tapping it resolves the screen:
   - the hint line becomes invisible but keeps its space, so nothing jumps;
   - each card's grip slot becomes a status slot: ✓ (success), ✗ (accent), or
     empty for a neutral card — the slot keeps its width either way, so the card
     text stays aligned down the stack;
   - card borders and numerals recolor to match;
   - the feedback sheet slides in.
5. **Continue** ends the screen; the result is reported to the player exactly as
   before (`onComplete(isCorrect)`).

## Feedback Semantics

Straight from `../content/instructions/quiz/ordering.md`:

- **Completion line (optional, one).** Shown when the sequence is right. Says
  what the order buys; never restates the sequence.
- **Error pieces (one per item from the second onward).** Item *k*'s piece
  describes its relationship to item *k−1* and **fires when the learner places
  item *k* anywhere before item *k−1*** — relative order, not adjacency. Item 1
  never carries one.

For correct order `1,2,3,4,5` and answer `1,2,4,5,3`, exactly **one** piece
fires (item 4's, because 4 sits before 3). The scheme is complete: any wrong
arrangement trips at least one piece.

**Three mark states, and only two of them are a verdict.** A card is ✓ when it
is in its correct slot, ✗ when its error piece fired (the same rule the notes
use, so every ✗ has a note to explain it — a fired seam outranks the slot check
in the rare case a card is both in its slot and before its predecessor), and
neutral otherwise: out of place, but no seam of its own flipped, so there is
nothing to say to it. In the example above only p4 is marked, and the two other
displaced cards stay neutral rather than collecting a ✗ the feedback never
explains.

Notes are listed in the order their cards appear **on screen**, top to bottom,
so the sheet reads against the stack rather than against the correct sequence
the learner has not seen yet.

**Degradation.** Both fields are optional, so:

| Content | Correct sheet | Incorrect sheet |
|---|---|---|
| Both authored | ✓ + completion line | fired notes |
| Completion only | ✓ + completion line | verdict-only "Not quite" |
| Neither | ✓ + "Correct" | verdict-only "Not quite" |

The single ordering screen currently seeded (`01-02-07-02`, the 5-4-3-2-1
grounding tool) has only a `(complete)` line in its markdown, so the middle row
is the state that ships first.

## Data Model

`src/types/screen-content.ts`:

```ts
export interface OrderingPhrase {
  id: string;
  text: string;
  correctOrder: number;
  /**
   * Error piece — shown when this phrase is placed before its predecessor
   * (the phrase with correctOrder - 1). Never present on correctOrder 1.
   */
  feedback?: string;
}

export interface OrderingContent {
  question: string;
  phrases: OrderingPhrase[];
  /** Completion line shown when the sequence is right. Optional. */
  correctFeedback?: string;
}
```

Validation (`skills/content-seeding/scripts/gen-lesson-sql.mjs`, mirrored by
`validate-screens.mjs` in the content repo):

- `feedback`, when present, is a non-empty string;
- `feedback` on the phrase with `correctOrder === 1` is an error;
- `correctFeedback`, when present, is a non-empty string.

## Architecture

New folder `src/components/domain/lesson/screens/ordering/`:

| Unit | Responsibility | Depends on |
|---|---|---|
| `OrderingScreen.tsx` | Screen composition: progress header, question, hint line, card list, Check button, feedback sheet. Owns `order`, `resolved` state. | the three units below |
| `SortableCardList.tsx` | Gesture + animation only. Measures card heights, absolute-positions rows, tracks the dragged card, computes the target index from its centre against neighbour midpoints, springs the others, emits the new order on release. Knows nothing about ordering exercises. | reanimated, gesture-handler |
| `OrderingCard.tsx` | One card's visuals: numeral watermark, grip, ✓/✗ status slot, drag/dim/right/wrong styling. Presentational. | Markdown, tamagui |
| `orderingLogic.ts` | Pure functions: `shuffleOrdering(phrases)` (never-correct), `evaluateOrdering(phrases, orderIds)` → `{ isCorrect, marks, notes }`. | nothing |

`SortableCardList` takes `items: {id, render}` + `onReorder(ids)` and holds no
exercise semantics, so it can be understood and tested on its own. All exercise
rules live in `orderingLogic.ts`, which is pure and unit-tested. `OrderingScreen`
is left as wiring.

The old `OrderingScreen.tsx` (word bank + notebook) is deleted; the public
export path `@/components/domain/lesson` is unchanged.

### Platform prerequisites

Nothing in `src/` uses Reanimated or Gesture Handler yet, though both are
installed (`react-native-reanimated` 4.1, `react-native-gesture-handler` 2.28):

- `src/app/_layout.tsx` must wrap the tree in `GestureHandlerRootView`
  (`flex: 1`), outermost inside the providers.
- `jest.setup.js` needs the Reanimated and Gesture Handler test mocks.

### Layout and sizing

3–6 items per the content spec, so the stack is sized to fit without scrolling —
no drag-autoscroll, no nested scroll conflict. Card heights are measured rather
than assumed, because phrase text wraps.

## Visual Spec

Values taken from the ordering CSS block in `design-lesson.html`, mapped to
Tamagui tokens (web/native parity, Constitution V):

- **Question area**: existing style, `marginBottom` reduced (`$3`).
- **Hint row**: ↑ arrow icon (14px) + "Drag the steps into the right order",
  13px `$textTertiary`, `marginBottom $5`. After Check: `opacity 0` while
  keeping its space.
- **Card**: `$surface` bg, 1px `$border`, `$radius.lg`, small shadow, padding
  12/16, gap 12, `overflow hidden`, `position relative`.
- **Card text**: 15px, line-height 1.5, `$textPrimary`, right padding ~24 so it
  clears the numeral. Rendered through `Markdown variant="inline"` (phrases may
  carry emphasis).
- **Numeral**: `$heading` font, ~52px, weight 500, `$primary` at 13% opacity,
  absolutely positioned right ~10px, vertically centred, behind the text,
  non-interactive, tabular numerals.
- **Grip**: 2×3 dots, 3px each, 3px gaps, `$textTertiary`, 12px wide, leading
  edge.
- **Dragging**: dragged card `rotate(-1.2deg) scale(1.02)`, elevated shadow,
  `$primaryPale` border, lifted ~6px and bled 4px past the list edges; other
  cards `opacity 0.5`; target slot dashed `$primaryPale` border, `$primaryBg`
  fill, holding the numeral at 28% opacity.
- **Resolved**: the 12px grip slot becomes the 12px status slot — ✓ in
  `$success` or ✗ in `$accent`, stroke 3.5, or nothing at all for a neutral card
  (whose numeral goes `$textTertiary`). Right card: `$successLight` border,
  numeral `$success` @16%. Wrong card: `$accentPale` border, numeral `$accent`
  @15%.
- **Sheets**: reuse `FeedbackSheet`. Success = check icon + completion line, or
  the verdict word "Correct" (17px, weight 600) when there is none. Error =
  one row per fired note (✗ icon + text), or the verdict "Not quite".

## Test Route

A hidden, unlinked route `src/app/ordering-test.tsx` → `/ordering-test` renders
`OrderingScreen` standalone with a hardcoded 5-item exercise carrying **all**
feedback (four error pieces + a completion line), so the full design can be
exercised by hand without seeding content. Like `/email-login` it has no
navigation entry point and is reachable only by URL; unlike it, the route is
exempted from `AuthGuard` (it renders hardcoded content and touches no user
data), so QA and the e2e spec need no session. `onComplete` resets the screen so
it can be replayed.

Content used:

| # | Item | Error piece |
|---|---|---|
| 1 | Notice your chest tightening | — |
| 2 | Say out loud that you need twenty minutes | Name the break before you take it. |
| 3 | Leave the room you were arguing in | You can't settle where the argument still is. |
| 4 | Do something that isn't the argument | Rehearsing the fight isn't a break. |
| 5 | Come back at the time you named | Coming back means having left first. |

Completion line: "The naming and the returning are what keep a break from
reading as walking out."

## Testing

- **Unit (`orderingLogic.ts`)**: shuffle never returns the correct order and
  preserves the item set; marks are right/wrong/neutral; note firing is relative — the
  `1,2,4,5,3` case yields exactly one note; notes sort by `correctOrder`;
  missing feedback degrades to the verdict-only fallbacks.
- **Component**: `screens-markdown.test.tsx` currently asserts word-bank
  markdown; retarget it at the card list.
- **E2E (`e2e/tests/lesson-ordering.spec.ts`)**: Playwright drives a real drag
  with stepped mouse moves on `/ordering-test`, covering the correct path
  (completion line shown) and an incorrect path (expected notes shown, correct
  order never printed).

## Cross-Repo Work

**ui2**

- schema + validator + docs (`docs/specs/content-seeding/content-source-contract.md`,
  `src/components/domain/lesson/README.md`)

**content repo (`/Users/bogdan/eql/content`)**

- `instructions/publish/authoring.md` §5 — stop dropping ordering feedback:
  `- (n) …` → phrase *n*'s `feedback`, `- (complete) …` → `correctFeedback`
- `instructions/publish/assets/validate-screens.mjs` — validate the new fields
  with the same rules as the ui2 validator
- `instructions/quiz/ordering.md` — remove the "App support pending" banner

**Follow-up, not in this change**: re-publishing lesson markdown so seeds carry
the feedback, then re-running the content-seeding skill.
