# Matching Exercise Redesign — Design

**Date**: 2026-08-05
**Status**: approved
**Design reference**: `docs/design/design-lesson.html` → "Matching Exercise" section
(markup ~line 2192, CSS ~line 950, behaviour script ~line 2376)
**Replaces**: `src/components/domain/lesson/screens/MatchingScreen.tsx` (two loose columns)

---

## Summary

The matching exercise becomes the interleaved two-column grid from the design
file: one grid, rows of (left, right), each row sized to its taller card, accent
rails facing each other across the gutter, left column text right-aligned. Tap a
card in either column then a card in the other to try a pair. A correct pair
turns sage, goes inert, and **reflows onto a single row at the bottom of the
grid** so every solved row is a real pair. A wrong pair flashes both cards
terracotta, shakes once, and locks input for a second.

Two behavioural changes beyond visuals:

1. **The screen can now be wrong.** Today matching always reports `'correct'`
   ([`screenRenderers.tsx:122`](../../../src/components/domain/lesson/retry/screenRenderers.tsx)),
   so a user could brute-force every pair and still score clean. From the second
   wrong match on, the screen reports `'incorrect'`.
2. **The cost is visible while it happens.** On the second wrong match the
   current progress pill in the header turns red immediately, so the user
   understands that mistake cost the screen. No other exercise type does this —
   the rest reveal wrongness through the feedback sheet, which this screen does
   not have.

## Goals

- Match the canonical design: interleaved grid, inward rails, right-aligned left
  column, the four card states, the gated Continue button.
- Make a solved pair unambiguous by reflowing it onto its own row.
- Score the screen honestly, and show the cost at the moment it is incurred.
- Split the screen into a pure-logic unit, a presentational card, an animation
  unit, and thin composition — the shape the ordering redesign settled on.

## Non-Goals

- No feedback sheet, no Check button. The grid resolves itself; Continue is the
  only footer control.
- No drag-to-connect and no drawn connector lines. Tap-then-tap only, as in the
  design.
- No content-model change. `MatchingContent` / `MatchingPair` stay as they are:
  no authored feedback, no per-pair notes. Nothing to do in the content repo.
- No autoscroll, no drag. The grid does get a plain `ScrollView` so it can
  overflow gracefully — see *Height and overflow* below.

## Decisions

Settled with BD during brainstorming:

| Question | Decision |
|---|---|
| The design's open question: two sage rails can face each other on a row that isn't a pair | **Reflow.** A solved pair moves onto one row together. |
| Where does a solved row go? | **Sinks to the bottom**, in solve order. Unsolved cards compact upward, so live work stays on top. |
| Does a wrong match cost the screen? | **From the second wrong match.** One mistake is free. |
| How does the user learn that? | **The current progress pill turns red** on the second wrong match and stays red. |
| After the second mistake? | Nothing else changes: the user still solves every pair, further mistakes have no additional effect. |
| Shuffle | **Both columns**, independently, once per mount. Re-dealt if the deal happens to line every pair up on its own row. |
| Reflow motion | **Animated glide, ~250ms spring**, honouring reduced-motion. |

## User Flow

1. Screen opens: question, hint line ("Tap an item, then tap its pair"), the
   grid with all pairs dealt into rows, and an inert grey Continue.
2. Tap a card → it becomes selected (aegean rail at 4px, darker border,
   semibold). Tapping it again clears it. Tapping another card in the *same*
   column moves the selection there.
3. Tap a card in the other column → the pair is submitted immediately.
   - **Correct**: both cards go sage and inert; the pair reflows to a new row at
     the bottom; remaining cards compact upward and glide into their new rows.
   - **Wrong**: both cards flash terracotta and shake once; input is locked for
     1000ms; then both return to rest with the selection cleared. The mistake
     counter increments. On reaching 2, the current progress pill turns red.
4. When the last pair is solved, Continue turns primary blue and becomes
   pressable. It reports `correct` if fewer than 2 mistakes were made, else
   `incorrect`.

Matched cards are never interactive again; nothing can un-match.

## Scoring Semantics

- A **wrong match** is one submitted mismatched pair. Repeating the same wrong
  pair counts again — the tally is of attempts, not of distinct mistakes.
- `mistakes >= 2` → the screen resolves `incorrect`.
- Because the result now flows through `onComplete(isCorrect)`, matching screens
  join the existing incorrect-screen machinery: red progress dot, and eligibility
  for same-lesson retry / mistake repetition. That is intended, and is the
  reason the red pill has to appear live rather than at Continue time.
- Exiting the screen mid-way is unchanged (no partial result is recorded).

## Layout Model

The design interleaves the DOM (`L1, R1, L2, R2 …`) into one CSS grid so each
row sizes to the taller of its two cards. React Native has no CSS grid, so the
equivalent is an explicit list of rows:

```
rows: Array<{ leftId: string | null; rightId: string | null; solved: boolean }>
```

- Unsolved rows pair the *n*-th remaining left card with the *n*-th remaining
  right card. The pairing carries no meaning — it is only how the two columns
  are laid out side by side.
- Solved rows hold a real pair and are appended below all unsolved rows.
- Each row is an `XStack` whose two cells are `flex={1}` and stretch, so both
  cards in a row are the same height and the columns stay level however the text
  wraps.
- Column counts are always equal, so no row ever has an empty cell. (`null`
  cells stay in the type only as a defensive detail; a well-formed pair set never
  produces one.)

A solve therefore: removes one left card and one right card from the unsolved
lists, appends a solved row, and re-pairs what remains. Unsolved cards can end
up with a different row partner as a result — accepted, and inherent to sinking
solved pairs to the bottom.

## Height and Overflow

Total grid height is the sum of each row's `max(hLeft, hRight)`, so it depends on
*which* cards share a row — and reflow changes exactly that. A deal that pairs the
two wordiest cards together is compact; after solving, those two can end up on
rows of their own and the grid grows. Verified in the browser with the `/test/match`
fixture: the four-pair grid fits at 375×812 on the initial deal and outgrows it
once every pair is solved, hiding the last row behind Continue.

So the grid lives in a plain `ScrollView` (`flex: 1`, no scroll indicator). It does
not scroll for typical content — short pairs never fill the space — and it stops
wordy content from being clipped. The glide math is unaffected: offsets are
relative to the grid, not the viewport.

## Animation

Same approach as `SortableCardList`: **rows stay in normal flow in their new
order, and the glide is a transform layered on top.** Immediately after a solve
each card is offset by `oldRowTop − newRowTop` and springs to 0. Cards only ever
move vertically — a left card is always in the left column.

Row tops must be *derived*, not measured: RN Web reports `layout.y` against the
nearest positioned ancestor and only fires `onLayout` on size changes, so
measured offsets go stale the moment the grid re-lays-out (documented in
`SortableCardList`). Derivation needs each card's intrinsic height:

- Row height = `max(intrinsicHeight(left), intrinsicHeight(right))`.
- Row top = sum of the row heights above it plus gaps.
- A card's intrinsic height is measured from its **text block**, which does not
  stretch, plus the card's known constant vertical padding. The stretched card
  itself cannot be measured for this, since its height is already the row's.
- Column width never changes during the screen's life, so text wrapping — and
  therefore these measurements — stay valid after the first layout pass.

Until a card has been measured its height is treated as 0, which makes the first
solve glide from a slightly wrong offset in the worst case; in practice every
card is measured on the first frame, long before any tap.

Reduced-motion (`useReducedMotion` from reanimated): skip the glide, skip the
shake; the layout change is applied instantly.

## Architecture

New folder `src/components/domain/lesson/screens/matching/`, replacing the single
`screens/MatchingScreen.tsx`:

| Unit | Responsibility | Depends on |
|---|---|---|
| `MatchingScreen.tsx` | Composition: progress header, question, hint line, grid, Continue. Owns selection, matched set, error state, mistake tally. | the three units below |
| `MatchingGrid.tsx` | Layout + animation only. Renders rows, measures text blocks, derives row tops, glides cards to their new rows. Knows nothing about matching semantics. | reanimated, tamagui |
| `MatchCard.tsx` | One card's visuals: rail, side (left/right), the four states. Presentational. | Markdown, tamagui |
| `matchingLogic.ts` | Pure: `dealMatching(pairs)` (shuffle both columns, never fully aligned), `buildRows(...)`, `applyMatch(...)`, `isCorrectPair(...)`, `verdictOf(mistakes)`. | nothing |

`screens/index.ts` keeps exporting `MatchingScreen`, so
`@/components/domain/lesson` consumers are untouched.

`LessonProgressHeader` gains one optional prop:

```ts
/** Colours the current screen's pill red — the matching screen uses it to show
 *  a mistake has already cost the screen, before it is completed. */
liveResult?: Extract<ScreenResult, 'incorrect'>;
```

`getDotColor` returns `$accentSoft` for the current index when `liveResult` is
`'incorrect'` — the same red completed-incorrect dots use, so the colour does not
change again when the screen resolves. The pill keeps its 24px pill shape.

`screenRenderers.tsx` matching branch becomes
`onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}`,
matching the ordering and MCQ branches.

## Visual Spec

Values from the matching CSS block in `design-lesson.html`, mapped to Tamagui
tokens (web/native parity, Constitution V):

- **Question**: existing style, `marginBottom $3`.
- **Hint row**: link-ish icon (two dots joined by a bar, 14px) + "Tap an item,
  then tap its pair", 13px `$textTertiary`, `marginBottom $5`.
- **Grid**: two columns, gap `$3` both axes, rows aligned stretch, content
  aligned to the top.
- **Card**: `$surface` bg, 1px `$border`, `$radius.lg`, padding `$3`, inner
  padding `$5` on the rail side, 14px text, line-height 1.4, `$textPrimary`,
  centred vertically. Left column: text right-aligned, rail on the right edge.
  Right column: text left-aligned, rail on the left edge.
- **Rail**: absolutely positioned, inset `$2` top and bottom, 3px wide, radius 2,
  `$borderStrong` at rest.
- **Hover** (web only, and only on interactive cards): small shadow, rail
  `$primaryPale`.
- **Selected**: border `$textSecondary`, small shadow, text weight 600, rail
  `$primary` at 4px.
- **Error flash**: bg `$accentBg`, border `$accent`, text `$accentDark` at weight
  400, rail `$accent` at 4px, one shake (±3px, ~280ms). 1000ms, then rest.
- **Matched**: bg `$successBg`, border `$border`, text `$textSecondary`, rail
  `$success` at 4px, not pressable.
- **Continue**: `$border` bg with `$textTertiary` text and no press affordance
  until every pair is solved; then `$primary` bg, white text, `$primaryDark` on
  hover/press. Blue rather than the feedback screens' green: there is no sheet
  here, so it is a plain next-step affordance, and blue reads with more contrast
  against the sage cards.

## Test Routes

The hidden fixture routes move under a `/test` namespace:

| Route | File | Renders |
|---|---|---|
| `/test/sort` | `src/app/test/sort.tsx` | the existing 5-step ordering fixture, moved verbatim from `src/app/ordering-test.tsx` |
| `/test/match` | `src/app/test/match.tsx` | a 4-pair matching fixture |

`AuthGuard`'s `isPublicFixture` branch becomes `segments[0] === 'test'`, which
exempts the whole namespace. No `/test` index route — `/test` itself resolves to
nothing. Both routes reset themselves on completion (remount via a round key) so
they can be replayed by hand.

`docs/core/project-context.md` → "REMOVE BEFORE THE FIRST PRODUCTION DEPLOY" is
updated to list the `/test/*` namespace and both specs that drive it.

Match fixture content — deliberately spanning one word to fourteen, so card
sizing and the interleaved row heights are exercised:

Question: "Match each behavior with its impact:"

| Left | Words | Right | Words |
|---|---|---|---|
| Stonewalling | 1 | Your partner is left guessing what you feel, and guesses worse than the truth | 14 |
| Saying what you need out loud before you explain why you need it | 13 | Trust | 1 |
| Keeping score | 2 | Every disagreement now arrives carrying the whole history | 8 |
| Asking one more question before you answer | 7 | Curiosity | 1 |

Both extremes are present (1 word and 14 words) with mid-length cards between,
and both columns carry a short card and a long one so neither gutter side is
uniformly wide.

## Testing

- **Unit (`matchingLogic.test.ts`)**: the deal preserves the item set and never
  lines every pair up on its own row; `isCorrectPair`; `applyMatch` appends the
  solved row at the bottom, in solve order, and compacts the remaining columns;
  row count shrinks by one per solve; `verdictOf` — 0 and 1 mistakes are
  `correct`, 2+ is `incorrect`.
- **Component (`MatchCard.test.tsx`)**: each state maps to the specified
  bg/border/rail/weight, and matched/error cards are not pressable.
- **Component (`screens-markdown.test.tsx`)**: matching is currently excluded
  from this suite because `MatchItem` combined `Pressable` with `Markdown`; with
  `MatchCard` split out it can be included.
- **E2E (`e2e/tests/lesson-matching.spec.ts`)** on `/test/match`: solving every
  pair activates Continue; a wrong pair flashes and locks input; two wrong pairs
  turn the current progress dot red and the screen resolves incorrect; solved
  pairs end up on the same row (compared by `boundingBox().y`) below the unsolved
  ones.
- **E2E (`e2e/tests/lesson-ordering.spec.ts`)**: retargeted to `/test/sort`,
  otherwise unchanged.

## Risks

- **Measurement-dependent glide.** If a card is unmeasured when the first solve
  lands, its glide starts from the wrong offset. Mitigated by deriving heights
  from a text block that is measured on the first frame, and by the spring
  landing on the flow position regardless — a bad offset is a cosmetic
  first-frame artefact, never a wrong final layout.
- **Matching screens entering the retry pool.** Seeded lessons that contain
  matching screens can now produce incorrect results and therefore retries. This
  is the intended behaviour change, but it is the one thing in this design that
  alters lesson flow rather than pixels.
- **Right-aligned long text.** A 14-word card in the left column is right-aligned
  ragged-left. It is what the design specifies; the fixture is built to make it
  visible so it can be judged in the browser.
