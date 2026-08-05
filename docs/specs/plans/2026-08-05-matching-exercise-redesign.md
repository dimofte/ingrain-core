# Matching Exercise Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the matching exercise as the interleaved two-column grid from `docs/design/design-lesson.html`, where a solved pair reflows onto its own row at the bottom, and where the second wrong match turns the current progress pill red and makes the screen score `incorrect`.

**Architecture:** A new `screens/matching/` folder replaces the single `screens/MatchingScreen.tsx`, split the way `screens/ordering/` is: pure logic (`matchingLogic.ts`), presentational card (`MatchCard.tsx`), layout + animation (`MatchingGrid.tsx`), thin composition (`MatchingScreen.tsx`). Rows stay in normal flexbox flow in their current order; the reflow glide is a reanimated transform layered on top, with row tops derived from measured text heights rather than measured offsets.

**Tech Stack:** TypeScript (strict), React 19, Expo Router, Tamagui, react-native-reanimated 4.1, Jest (jest-expo) for unit/component tests, Playwright for e2e.

**Design spec:** [`docs/specs/plans/2026-08-05-matching-exercise-redesign-design.md`](2026-08-05-matching-exercise-redesign-design.md)

## Global Constraints

- **Read first:** `.specify/memory/constitution.md` and `docs/core/project-context.md`.
- **Cross-platform parity (Constitution V):** no web-only CSS or DOM styling. Tamagui / RN style props only. `hoverStyle` is allowed (it no-ops on native) but must never be the only way a state is conveyed.
- **Jest landmine:** never put a Tamagui `animation` prop and a `hoverStyle` on the *same* Stack. That combination crashes the jest-expo native animation driver (`reading 'delay'`) and is the reason matching is currently excluded from `screens-markdown.test.tsx`. In this plan hover lives on the outer wrapper, colour animation on the inner card.
- **Test IDs on every interactive element** (`docs/core/project-context.md` → Critical Implementation Rules #2). Test ids used here: `match-card-<id>`, `matching-hint`, `matching-question`, `matching-continue-button`, `match-last-result` (fixture only), plus the existing `progress-dot-<n>`.
- **No `any`.** Strict mode; `pnpm typecheck` must pass.
- **Colours are tokens, never literals:** `$surface`, `$border`, `$borderStrong`, `$textPrimary`, `$textSecondary`, `$textTertiary`, `$primary`, `$primaryDark`, `$primaryPale`, `$accent`, `$accentBg`, `$accentDark`, `$accentSoft`, `$success`, `$successBg`.
- **Timings (from the design):** error flash 1000ms, shake ~280ms at ±3px, reflow spring ~250ms. Reduced motion skips the shake and the glide, never the state change.
- **Mistake limit is 2:** 0 or 1 wrong matches → `correct`; 2 or more → `incorrect`. Every submitted mismatch counts, including a repeat of the same wrong pair.
- **Commands:** `pnpm test <path>` (Jest), `pnpm typecheck`, `pnpm lint`, `pnpm start` (dev server on 8081), `pnpm test:e2e <path>` (Playwright). Verify the exact script names in `package.json` before the first run and use whatever is there.
- **Commit after every task.** No branch creation (Constitution VI) — work on the current branch.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/components/domain/lesson/screens/matching/matchingLogic.ts` (create) | Pure: deal both columns, derive rows, judge a pair, judge the screen. No React. |
| `src/components/domain/lesson/screens/matching/MatchCard.tsx` (create) | One card's visuals: rail, side, four states. Presentational; exposes the text-block layout callback used for measurement. |
| `src/components/domain/lesson/screens/matching/MatchingGrid.tsx` (create) | Rows in flow, text measurement, derived row tops, reflow glide, error shake. Knows nothing about matching semantics. |
| `src/components/domain/lesson/screens/matching/MatchingScreen.tsx` (create) | Composition + interaction state: selection, solved pairs, error lock, mistake tally, Continue gating. |
| `src/components/domain/lesson/screens/matching/index.ts` (create) | Barrel: re-exports `MatchingScreen`. |
| `src/components/domain/lesson/screens/matching/__tests__/matchingLogic.test.ts` (create) | Unit tests for the pure logic. |
| `src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx` (create) | Component tests for state → styling and pressability. |
| `src/components/domain/lesson/screens/MatchingScreen.tsx` (delete) | Replaced by the folder. |
| `src/components/domain/lesson/screens/index.ts` (modify) | Export `MatchingScreen` from `./matching`. |
| `src/components/domain/lesson/LessonProgressHeader.tsx` (modify) | New optional `liveResult` prop that reddens the current pill. |
| `src/components/domain/lesson/retry/screenRenderers.tsx` (modify) | Matching branch passes the real verdict through. |
| `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx` (modify) | Include matching now that the card is split out. |
| `src/app/test/sort.tsx` (create, moved) | The ordering fixture, was `src/app/ordering-test.tsx`. |
| `src/app/test/match.tsx` (create) | The matching fixture: 4 pairs, 1→14 words. |
| `src/app/ordering-test.tsx` (delete) | Moved. |
| `src/app/_layout.tsx` (modify) | `isPublicFixture` covers the whole `/test` namespace. |
| `e2e/tests/lesson-matching.spec.ts` (create) | Drives `/test/match`. |
| `e2e/tests/lesson-ordering.spec.ts` (modify) | Retargeted to `/test/sort`. |
| `docs/core/project-context.md` (modify) | REMOVE-BEFORE-PROD table lists the `/test` namespace. |
| `src/components/domain/lesson/README.md` (modify) | Folder tree reflects `screens/matching/`. |
| `docs/specs/INDEX.md` (modify) | Index the implemented plan. |

---

### Task 1: Matching logic (pure)

**Files:**
- Create: `src/components/domain/lesson/screens/matching/matchingLogic.ts`
- Test: `src/components/domain/lesson/screens/matching/__tests__/matchingLogic.test.ts`

**Interfaces:**
- Consumes: `MatchingPair` from `@/types/screen-content` (`{ leftId, leftText, rightId, rightText }`).
- Produces:
  - `MISTAKE_LIMIT = 2`
  - `interface MatchingItem { id: string; text: string }`
  - `interface MatchingRow { leftId: string; rightId: string; solved: boolean }`
  - `type SolvedPair = readonly [leftId: string, rightId: string]`
  - `dealMatching(pairs: MatchingPair[], random?: () => number): { left: MatchingItem[]; right: MatchingItem[] }`
  - `buildRows(left: MatchingItem[], right: MatchingItem[], solved: readonly SolvedPair[]): MatchingRow[]`
  - `isCorrectPair(pairs: MatchingPair[], leftId: string, rightId: string): boolean`
  - `isCorrect(mistakes: number): boolean`

- [ ] **Step 1: Write the failing tests**

Create `src/components/domain/lesson/screens/matching/__tests__/matchingLogic.test.ts`:

```ts
import type { MatchingPair } from '@/types/screen-content';
import {
  MISTAKE_LIMIT,
  buildRows,
  dealMatching,
  isCorrect,
  isCorrectPair,
} from '../matchingLogic';

const PAIRS: MatchingPair[] = [
  { leftId: 'l1', leftText: 'one', rightId: 'r1', rightText: 'ONE' },
  { leftId: 'l2', leftText: 'two', rightId: 'r2', rightText: 'TWO' },
  { leftId: 'l3', leftText: 'three', rightId: 'r3', rightText: 'THREE' },
  { leftId: 'l4', leftText: 'four', rightId: 'r4', rightText: 'FOUR' },
];

/** Deterministic rng: replays the given numbers, then repeats the last one. */
function seeded(values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe('dealMatching', () => {
  it('keeps every item, with its text, on its own side', () => {
    const { left, right } = dealMatching(PAIRS);

    expect(left.map((item) => item.id).sort()).toEqual(['l1', 'l2', 'l3', 'l4']);
    expect(right.map((item) => item.id).sort()).toEqual(['r1', 'r2', 'r3', 'r4']);
    expect(left.find((item) => item.id === 'l3')?.text).toBe('three');
    expect(right.find((item) => item.id === 'r3')?.text).toBe('THREE');
  });

  it('never deals every pair onto its own row', () => {
    // rng that always returns 0 leaves both columns in authored order, which is
    // fully aligned; the deal must break that rather than hand it back.
    const { left, right } = dealMatching(PAIRS, seeded([0]));

    const aligned = left.every((item, index) => item.id.slice(1) === right[index].id.slice(1));
    expect(aligned).toBe(false);
  });

  it('shuffles both columns, not just one', () => {
    // Over many deals with a real rng, both columns must be seen out of authored
    // order at least once.
    let leftMoved = false;
    let rightMoved = false;
    for (let round = 0; round < 40; round++) {
      const { left, right } = dealMatching(PAIRS);
      if (left.map((i) => i.id).join() !== 'l1,l2,l3,l4') leftMoved = true;
      if (right.map((i) => i.id).join() !== 'r1,r2,r3,r4') rightMoved = true;
    }
    expect(leftMoved).toBe(true);
    expect(rightMoved).toBe(true);
  });

  it('accepts the single-pair case, where alignment is unavoidable', () => {
    const { left, right } = dealMatching([PAIRS[0]]);
    expect(left).toEqual([{ id: 'l1', text: 'one' }]);
    expect(right).toEqual([{ id: 'r1', text: 'ONE' }]);
  });
});

describe('buildRows', () => {
  const left = [
    { id: 'l1', text: 'one' },
    { id: 'l2', text: 'two' },
    { id: 'l3', text: 'three' },
  ];
  const right = [
    { id: 'r2', text: 'TWO' },
    { id: 'r3', text: 'THREE' },
    { id: 'r1', text: 'ONE' },
  ];

  it('pairs the columns positionally while nothing is solved', () => {
    expect(buildRows(left, right, [])).toEqual([
      { leftId: 'l1', rightId: 'r2', solved: false },
      { leftId: 'l2', rightId: 'r3', solved: false },
      { leftId: 'l3', rightId: 'r1', solved: false },
    ]);
  });

  it('sinks a solved pair to the bottom and compacts the rest', () => {
    expect(buildRows(left, right, [['l2', 'r2']])).toEqual([
      { leftId: 'l1', rightId: 'r3', solved: false },
      { leftId: 'l3', rightId: 'r1', solved: false },
      { leftId: 'l2', rightId: 'r2', solved: true },
    ]);
  });

  it('keeps solved rows in solve order', () => {
    expect(buildRows(left, right, [['l3', 'r3'], ['l1', 'r1']])).toEqual([
      { leftId: 'l2', rightId: 'r2', solved: false },
      { leftId: 'l3', rightId: 'r3', solved: true },
      { leftId: 'l1', rightId: 'r1', solved: true },
    ]);
  });

  it('loses one row per solve', () => {
    expect(buildRows(left, right, []).length).toBe(3);
    expect(buildRows(left, right, [['l1', 'r1']]).length).toBe(3);
    expect(buildRows(left, right, [['l1', 'r1'], ['l2', 'r2']]).length).toBe(3);
    // Rows only disappear because the columns shrink together; every row always
    // holds one card from each side.
    const rows = buildRows(left, right, [['l1', 'r1']]);
    expect(rows.every((row) => row.leftId && row.rightId)).toBe(true);
  });
});

describe('isCorrectPair', () => {
  it('is true only for an authored pair', () => {
    expect(isCorrectPair(PAIRS, 'l2', 'r2')).toBe(true);
    expect(isCorrectPair(PAIRS, 'l2', 'r3')).toBe(false);
    expect(isCorrectPair(PAIRS, 'nope', 'r2')).toBe(false);
  });
});

describe('isCorrect', () => {
  it('forgives the first mistake and nothing after it', () => {
    expect(MISTAKE_LIMIT).toBe(2);
    expect(isCorrect(0)).toBe(true);
    expect(isCorrect(1)).toBe(true);
    expect(isCorrect(2)).toBe(false);
    expect(isCorrect(7)).toBe(false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/components/domain/lesson/screens/matching`
Expected: FAIL — "Cannot find module '../matchingLogic'".

- [ ] **Step 3: Write the implementation**

Create `src/components/domain/lesson/screens/matching/matchingLogic.ts`:

```ts
import type { MatchingPair } from '@/types/screen-content';

/**
 * Wrong matches the screen forgives. The second one costs the screen — and says
 * so immediately, by reddening the current progress pill.
 */
export const MISTAKE_LIMIT = 2;

/** One tappable card: an id and the text it shows. */
export interface MatchingItem {
  id: string;
  text: string;
}

/** A solved pair, in the order it was solved. */
export type SolvedPair = readonly [leftId: string, rightId: string];

/**
 * One row of the grid. Unsolved rows hold whichever cards currently sit at the
 * same height in the two columns — the pairing carries no meaning there. Solved
 * rows hold a real pair.
 */
export interface MatchingRow {
  leftId: string;
  rightId: string;
  solved: boolean;
}

/** Fisher-Yates, on a copy, with an injectable rng so tests can pin the deal. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** True when every row of the initial deal would already be a correct pair. */
function fullyAligned(
  pairs: MatchingPair[],
  left: MatchingItem[],
  right: MatchingItem[]
): boolean {
  return left.every((item, index) => isCorrectPair(pairs, item.id, right[index].id));
}

/**
 * Deal both columns, shuffled independently.
 *
 * A deal where every pair happens to land on its own row reads as a solved
 * screen, so it is re-dealt. With one pair that is unavoidable — and harmless —
 * so it is allowed through. The attempt cap keeps a hostile rng (or a
 * single-outcome one in tests) from spinning: after it, the right column is
 * rotated by one, which breaks alignment for any pair count above 1.
 */
export function dealMatching(
  pairs: MatchingPair[],
  random: () => number = Math.random
): { left: MatchingItem[]; right: MatchingItem[] } {
  const leftItems = pairs.map((pair) => ({ id: pair.leftId, text: pair.leftText }));
  const rightItems = pairs.map((pair) => ({ id: pair.rightId, text: pair.rightText }));

  if (pairs.length < 2) {
    return { left: leftItems, right: rightItems };
  }

  const MAX_ATTEMPTS = 20;
  let left = shuffled(leftItems, random);
  let right = shuffled(rightItems, random);

  for (let attempt = 0; attempt < MAX_ATTEMPTS && fullyAligned(pairs, left, right); attempt++) {
    left = shuffled(leftItems, random);
    right = shuffled(rightItems, random);
  }

  if (fullyAligned(pairs, left, right)) {
    right = [...right.slice(1), right[0]];
  }

  return { left, right };
}

/**
 * The grid, top to bottom: unsolved rows first (the two columns compacted and
 * paired positionally), then the solved pairs in the order they were solved.
 */
export function buildRows(
  left: MatchingItem[],
  right: MatchingItem[],
  solved: readonly SolvedPair[]
): MatchingRow[] {
  const solvedLeft = new Set(solved.map(([leftId]) => leftId));
  const solvedRight = new Set(solved.map(([, rightId]) => rightId));

  const openLeft = left.filter((item) => !solvedLeft.has(item.id));
  const openRight = right.filter((item) => !solvedRight.has(item.id));

  const rows: MatchingRow[] = openLeft.map((item, index) => ({
    leftId: item.id,
    rightId: openRight[index].id,
    solved: false,
  }));

  solved.forEach(([leftId, rightId]) => rows.push({ leftId, rightId, solved: true }));
  return rows;
}

/** Whether these two cards are an authored pair. */
export function isCorrectPair(pairs: MatchingPair[], leftId: string, rightId: string): boolean {
  return pairs.some((pair) => pair.leftId === leftId && pair.rightId === rightId);
}

/** The screen's verdict, from the number of wrong matches submitted. */
export function isCorrect(mistakes: number): boolean {
  return mistakes < MISTAKE_LIMIT;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test src/components/domain/lesson/screens/matching`
Expected: PASS (all describe blocks).

Then run: `pnpm typecheck`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/domain/lesson/screens/matching/matchingLogic.ts src/components/domain/lesson/screens/matching/__tests__/matchingLogic.test.ts
git commit -m "feat(lesson): add pure matching logic — deal, rows, reflow, verdict"
```

---

### Task 2: MatchCard visuals

**Files:**
- Create: `src/components/domain/lesson/screens/matching/MatchCard.tsx`
- Test: `src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces:
  - `type MatchCardState = 'idle' | 'selected' | 'error' | 'matched'`
  - `MATCH_CARD_CHROME = 26` — vertical padding (12 × 2) plus borders (1 × 2); `MatchingGrid` adds it to a measured text height to get a card's intrinsic height.
  - `MATCH_CARD_RADIUS = 12`
  - `MatchCard(props: { text: string; side: 'left' | 'right'; state: MatchCardState; onPress: () => void; onTextLayout?: (event: LayoutChangeEvent) => void; testID?: string })`

- [ ] **Step 1: Write the failing tests**

Create `src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx`:

```tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../../tamagui.config';
import { MatchCard } from '../MatchCard';

const Provider = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
);

describe('MatchCard', () => {
  it('renders its text as markdown', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MatchCard text="says **something**" side="left" state="idle" onPress={() => {}} />
      </Provider>
    );
    expect(getByText('something')).toBeTruthy();
    expect(queryByText('says **something**')).toBeNull();
  });

  it('presses when idle or selected', () => {
    const onPress = jest.fn();
    const { getByTestId, rerender } = render(
      <Provider>
        <MatchCard text="a" side="left" state="idle" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(
      <Provider>
        <MatchCard text="a" side="left" state="selected" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('does not press when matched or flashing an error', () => {
    const onPress = jest.fn();
    const { getByTestId, rerender } = render(
      <Provider>
        <MatchCard text="a" side="left" state="matched" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));

    rerender(
      <Provider>
        <MatchCard text="a" side="left" state="error" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('announces its state for assistive tech and e2e', () => {
    const { getByLabelText, rerender } = render(
      <Provider>
        <MatchCard text="plain" side="right" state="idle" onPress={() => {}} />
      </Provider>
    );
    expect(getByLabelText('Match item: plain. Not selected')).toBeTruthy();

    rerender(
      <Provider>
        <MatchCard text="plain" side="right" state="matched" onPress={() => {}} />
      </Provider>
    );
    expect(getByLabelText('Match item: plain. Matched')).toBeTruthy();
  });

  it('reports the height of its text block, not of the stretched card', () => {
    const onTextLayout = jest.fn();
    const { getByTestId } = render(
      <Provider>
        <MatchCard
          text="a"
          side="left"
          state="idle"
          onPress={() => {}}
          onTextLayout={onTextLayout}
          testID="card"
        />
      </Provider>
    );
    fireEvent(getByTestId('card-text'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 100, height: 40 } },
    });
    expect(onTextLayout).toHaveBeenCalledWith(
      expect.objectContaining({ nativeEvent: { layout: expect.objectContaining({ height: 40 }) } })
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx`
Expected: FAIL — "Cannot find module '../MatchCard'".

- [ ] **Step 3: Write the implementation**

Create `src/components/domain/lesson/screens/matching/MatchCard.tsx`. Note the two-Stack split: `hoverStyle` on the outer, `animation` on the inner. Putting both on one Stack crashes the jest-expo animation driver.

```tsx
import type { LayoutChangeEvent } from 'react-native';
import { Stack } from 'tamagui';
import { Markdown } from '@/components/ui';

export type MatchCardState = 'idle' | 'selected' | 'error' | 'matched';

export const MATCH_CARD_RADIUS = 12;
/** Padding (12 top + 12 bottom) plus the 1px borders: text height → card height. */
export const MATCH_CARD_CHROME = 26;

const RAIL_REST = 3;
const RAIL_ACTIVE = 4;

interface MatchCardProps {
  text: string;
  /** Which column the card is in. Decides text alignment and the rail's edge. */
  side: 'left' | 'right';
  state: MatchCardState;
  onPress: () => void;
  /**
   * Layout of the text block — which, unlike the card, is never stretched to the
   * row height. `MatchingGrid` turns it into the card's intrinsic height.
   */
  onTextLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
}

const STATE_LABEL: Record<MatchCardState, string> = {
  idle: 'Not selected',
  selected: 'Selected',
  error: 'Incorrect match',
  matched: 'Matched',
};

export function MatchCard({
  text,
  side,
  state,
  onPress,
  onTextLayout,
  testID,
}: MatchCardProps) {
  const isLeft = side === 'left';
  const interactive = state === 'idle' || state === 'selected';

  const backgroundColor =
    state === 'error' ? '$accentBg' : state === 'matched' ? '$successBg' : '$surface';

  const borderColor =
    state === 'error'
      ? '$accent'
      : state === 'selected'
        ? '$textSecondary'
        : '$border';

  const railColor =
    state === 'error'
      ? '$accent'
      : state === 'matched'
        ? '$success'
        : state === 'selected'
          ? '$primary'
          : '$borderStrong';

  const railWidth = state === 'idle' ? RAIL_REST : RAIL_ACTIVE;

  const textColor =
    state === 'error' ? '$accentDark' : state === 'matched' ? '$textSecondary' : '$textPrimary';

  return (
    <Stack
      flex={1}
      borderRadius={MATCH_CARD_RADIUS}
      onPress={interactive ? onPress : undefined}
      cursor={interactive ? 'pointer' : 'default'}
      // Web-only polish; the rail and border carry the state on every platform.
      hoverStyle={
        interactive
          ? {
              shadowColor: '$textPrimary',
              shadowOpacity: 0.06,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
            }
          : {}
      }
      accessibilityRole="button"
      accessibilityLabel={`Match item: ${text}. ${STATE_LABEL[state]}`}
      data-testid={testID}
      testID={testID}>
      <Stack
        flex={1}
        position="relative"
        justifyContent="center"
        padding="$3"
        paddingLeft={isLeft ? '$3' : '$5'}
        paddingRight={isLeft ? '$5' : '$3'}
        backgroundColor={backgroundColor}
        borderWidth={1}
        borderColor={borderColor}
        borderRadius={MATCH_CARD_RADIUS}
        animation="quick">
        {/* The rail: on the inner edge, so a row's two rails face each other. */}
        <Stack
          position="absolute"
          top="$2"
          bottom="$2"
          left={isLeft ? undefined : 8}
          right={isLeft ? 8 : undefined}
          width={railWidth}
          borderRadius={2}
          backgroundColor={railColor}
          pointerEvents="none"
          animation="quick"
        />

        <Stack onLayout={onTextLayout} data-testid={testID && `${testID}-text`} testID={testID && `${testID}-text`}>
          <Markdown
            variant="inline"
            fontSize={14}
            lineHeight={19.6}
            fontFamily="$body"
            color={textColor}
            fontWeight={state === 'selected' ? '600' : '400'}
            textAlign={isLeft ? 'right' : 'left'}
            userSelect="none">
            {text}
          </Markdown>
        </Stack>
      </Stack>
    </Stack>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx`
Expected: PASS.

If the `animation="quick"` props make jest-expo throw `reading 'delay'`, the cause is a `hoverStyle` and an `animation` landing on the same Stack — check the split above is intact before changing anything else.

- [ ] **Step 5: Commit**

```bash
git add src/components/domain/lesson/screens/matching/MatchCard.tsx src/components/domain/lesson/screens/matching/__tests__/MatchCard.test.tsx
git commit -m "feat(lesson): add MatchCard with rail, four states, right-aligned left column"
```

---

### Task 3: MatchingGrid — rows, measurement, reflow glide

**Files:**
- Create: `src/components/domain/lesson/screens/matching/MatchingGrid.tsx`

**Interfaces:**
- Consumes: `MatchingRow` (Task 1); `MatchCard`, `MatchCardState`, `MATCH_CARD_CHROME` (Task 2).
- Produces: `MatchingGrid(props: { rows: MatchingRow[]; textOf: (id: string) => string; stateOf: (id: string) => MatchCardState; onPressItem: (id: string) => void; gap?: number })`.

There is no unit test for this task: the whole point of it is measured layout and springs, which jest-expo cannot exercise meaningfully. It is covered by the e2e spec in Task 7 (solved pairs share a row, below the unsolved ones).

- [ ] **Step 1: Write the implementation**

Create `src/components/domain/lesson/screens/matching/MatchingGrid.tsx`:

```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { XStack, YStack } from 'tamagui';
import { MATCH_CARD_CHROME, MatchCard, type MatchCardState } from './MatchCard';
import type { MatchingRow } from './matchingLogic';

const DEFAULT_GAP = 12;
const SPRING = { damping: 22, stiffness: 240, mass: 0.7 };
const SHAKE_PX = 3;
const SHAKE_STEP_MS = 70;

interface MatchingGridProps {
  /** Current rows, top to bottom. The parent owns them; the grid never mutates. */
  rows: MatchingRow[];
  textOf: (id: string) => string;
  stateOf: (id: string) => MatchCardState;
  onPressItem: (id: string) => void;
  gap?: number;
}

/**
 * The two columns interleaved into one grid: every row is an XStack whose two
 * cells stretch, so a row is as tall as its taller card and the columns stay
 * level however the text wraps.
 *
 * Rows stay in normal flow in their current order — flexbox owns the layout, so
 * it is right whatever the measurements say. A reflow only adds a transform on
 * top: each card is offset by the distance its row moved and springs back to
 * zero, which reads as the card gliding to its new row.
 *
 * Row tops are derived, never measured. RN Web reports `layout.y` against the
 * nearest positioned ancestor and only fires `onLayout` on size changes, so
 * measured offsets go stale the moment the grid re-lays-out. What is measured is
 * each card's text block — which is not stretched — and a card's intrinsic
 * height is that plus the card's fixed chrome. Column width never changes here,
 * so those measurements stay valid for the life of the screen.
 */
export function MatchingGrid({
  rows,
  textOf,
  stateOf,
  onPressItem,
  gap = DEFAULT_GAP,
}: MatchingGridProps) {
  const [textHeights, setTextHeights] = useState<Record<string, number>>({});
  /** Bumped on every reflow; tells the cells a fresh offset is waiting. */
  const [moveToken, setMoveToken] = useState(0);
  const offsetsRef = useRef<Record<string, number>>({});
  const previousRowsRef = useRef<MatchingRow[]>(rows);

  const handleTextLayout = useCallback(
    (id: string) => (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      if (height <= 0) return;
      setTextHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    },
    []
  );

  const topsOf = useCallback(
    (source: MatchingRow[], heights: Record<string, number>) => {
      const tops: Record<string, number> = {};
      let y = 0;
      source.forEach((row) => {
        const height = Math.max(
          (heights[row.leftId] ?? 0) + MATCH_CARD_CHROME,
          (heights[row.rightId] ?? 0) + MATCH_CARD_CHROME
        );
        tops[row.leftId] = y;
        tops[row.rightId] = y;
        y += height + gap;
      });
      return tops;
    },
    [gap]
  );

  // A reflow has landed: React has already put every row in its new flow
  // position, so all that is left is to start each card from where it used to be.
  useEffect(() => {
    const previous = previousRowsRef.current;
    previousRowsRef.current = rows;
    if (previous === rows) return;

    const before = topsOf(previous, textHeights);
    const after = topsOf(rows, textHeights);
    const offsets: Record<string, number> = {};
    let moved = false;

    Object.keys(after).forEach((id) => {
      const delta = (before[id] ?? after[id]) - after[id];
      if (delta !== 0) moved = true;
      offsets[id] = delta;
    });

    if (!moved) return;
    offsetsRef.current = offsets;
    setMoveToken((token) => token + 1);
    // textHeights is deliberately not a dependency: a late measurement must not
    // replay a glide that has already happened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, topsOf]);

  const cells = useMemo(
    () =>
      rows.map((row) => ({
        key: `${row.leftId}:${row.rightId}`,
        left: row.leftId,
        right: row.rightId,
      })),
    [rows]
  );

  return (
    <YStack gap={gap} data-testid="matching-grid">
      {cells.map((row) => (
        <XStack key={row.key} gap={gap} alignItems="stretch">
          {([row.left, row.right] as const).map((id, index) => (
            <GridCell
              key={id}
              id={id}
              side={index === 0 ? 'left' : 'right'}
              text={textOf(id)}
              state={stateOf(id)}
              onPress={onPressItem}
              onTextLayout={handleTextLayout(id)}
              offset={offsetsRef.current[id] ?? 0}
              moveToken={moveToken}
            />
          ))}
        </XStack>
      ))}
    </YStack>
  );
}

interface GridCellProps {
  id: string;
  side: 'left' | 'right';
  text: string;
  state: MatchCardState;
  onPress: (id: string) => void;
  onTextLayout: (event: LayoutChangeEvent) => void;
  /** How far this card has to travel from its old row, in px. */
  offset: number;
  moveToken: number;
}

function GridCell({
  id,
  side,
  text,
  state,
  onPress,
  onTextLayout,
  offset,
  moveToken,
}: GridCellProps) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);

  // Glide: start at the old position, spring to the new one.
  useEffect(() => {
    if (moveToken === 0 || offset === 0) return;
    if (reducedMotion) {
      translateY.value = 0;
      return;
    }
    translateY.value = offset;
    translateY.value = withSpring(0, SPRING);
    // Re-runs per reflow, by token — the offset alone can repeat between reflows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveToken]);

  // Shake, once, when the pair comes back wrong.
  const isError = state === 'error';
  useEffect(() => {
    if (!isError || reducedMotion) return;
    translateX.value = withSequence(
      withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(0, { duration: SHAKE_STEP_MS })
    );
  }, [isError, reducedMotion, translateX]);

  const style = useAnimatedStyle(() => ({
    flex: 1,
    transform: [{ translateY: translateY.value }, { translateX: translateX.value }],
  }));

  return (
    <Animated.View style={style}>
      <MatchCard
        text={text}
        side={side}
        state={state}
        onPress={() => onPress(id)}
        onTextLayout={onTextLayout}
        testID={`match-card-${id}`}
      />
    </Animated.View>
  );
}
```

- [ ] **Step 2: Verify it compiles and lints**

Run: `pnpm typecheck`
Expected: no errors.

Run: `pnpm lint`
Expected: no errors (the three `exhaustive-deps` disables are deliberate and commented).

- [ ] **Step 3: Commit**

```bash
git add src/components/domain/lesson/screens/matching/MatchingGrid.tsx
git commit -m "feat(lesson): add MatchingGrid with interleaved rows and reflow glide"
```

---

### Task 4: A live red pill on the progress header

**Files:**
- Modify: `src/components/domain/lesson/LessonProgressHeader.tsx` (`getDotColor`, props, the dot loop)

**Interfaces:**
- Produces: `LessonProgressHeader` accepts `liveResult?: 'incorrect'`.

- [ ] **Step 1: Write the failing test**

Create `src/components/domain/lesson/__tests__/LessonProgressHeader.test.tsx`:

```tsx
import React from 'react';
import { render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../tamagui.config';
import { LessonProgressHeader } from '../LessonProgressHeader';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const Provider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={queryClient}>
      <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
    </QueryClientProvider>
  );
};

/** The dot's resolved background colour, however Tamagui flattened the style. */
function dotColor(element: { props: { style?: unknown } }): string | undefined {
  const style = [element.props.style].flat(3).filter(Boolean) as Record<string, string>[];
  return style.reduce<string | undefined>(
    (found, layer) => layer?.backgroundColor ?? found,
    undefined
  );
}

describe('LessonProgressHeader', () => {
  it('paints the current dot with the primary colour by default', () => {
    const { getByTestId } = render(
      <Provider>
        <LessonProgressHeader totalScreens={3} currentScreen={1} />
      </Provider>
    );
    expect(dotColor(getByTestId('progress-dot-1'))).not.toBe('#ee8a73');
  });

  it('reddens the current dot when the screen has already been lost', () => {
    const { getByTestId } = render(
      <Provider>
        <LessonProgressHeader totalScreens={3} currentScreen={1} liveResult="incorrect" />
      </Provider>
    );
    // $accentSoft — the same red a completed-incorrect dot uses, so the colour
    // does not change again when the screen resolves.
    expect(dotColor(getByTestId('progress-dot-1'))).toBe('#ee8a73');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test src/components/domain/lesson/__tests__/LessonProgressHeader.test.tsx`
Expected: FAIL on the second case (the dot is `$primary`), or a TS error on the unknown `liveResult` prop.

If `dotColor` cannot see the colour because Tamagui resolved it to a class name rather than a style object, switch the assertion to the `data-testid` element's `props.backgroundColor` — read the rendered tree with `console.log(JSON.stringify(getByTestId('progress-dot-1').props))` once and assert on whatever actually carries the value. Do not skip the test.

- [ ] **Step 3: Implement**

In `src/components/domain/lesson/LessonProgressHeader.tsx`:

Extend the props interface:

```ts
interface LessonProgressHeaderProps {
  totalScreens: number;
  currentScreen: number;
  /** Results for each screen (null = not yet completed) */
  screenResults?: (ScreenResult | null)[];
  /**
   * Verdict the *current* screen has already earned, before it is completed.
   * The matching exercise sets it on the mistake that costs the screen, so the
   * cost is visible when it is incurred rather than at Continue time.
   */
  liveResult?: Extract<ScreenResult, 'incorrect'>;
  onClose?: () => void;
}
```

Replace the doc comment and signature of `getDotColor`:

```ts
/**
 * Get the dot color based on screen state and result.
 * - Current screen: primary color (pill shape), or the incorrect red once
 *   `liveResult` says the screen has already been lost
 * - Completed correct/info: green ($successLight)
 * - Completed incorrect: red ($accentSoft)
 * - Upcoming: neutral ($border)
 */
function getDotColor(
  index: number,
  currentScreen: number,
  result: ScreenResult | null | undefined,
  liveResult?: ScreenResult
): string {
  if (index === currentScreen) {
    return liveResult === 'incorrect' ? '$accentSoft' : '$primary';
  }

  if (result === 'incorrect') {
    return '$accentSoft';
  }

  if (result === 'correct' || result === 'info') {
    return '$successLight';
  }

  return '$border';
}
```

Destructure `liveResult` in the component and pass it through:

```ts
const dotColor = getDotColor(index, currentScreen, result, liveResult);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm test src/components/domain/lesson/__tests__/LessonProgressHeader.test.tsx`
Expected: PASS.

Run: `pnpm typecheck`
Expected: no errors — every existing call site omits the new optional prop.

- [ ] **Step 5: Commit**

```bash
git add src/components/domain/lesson/LessonProgressHeader.tsx src/components/domain/lesson/__tests__/LessonProgressHeader.test.tsx
git commit -m "feat(lesson): let the current progress pill show a lost screen live"
```

---

### Task 5: MatchingScreen composition, wiring, and the old file's removal

**Files:**
- Create: `src/components/domain/lesson/screens/matching/MatchingScreen.tsx`
- Create: `src/components/domain/lesson/screens/matching/index.ts`
- Delete: `src/components/domain/lesson/screens/MatchingScreen.tsx`
- Modify: `src/components/domain/lesson/screens/index.ts`
- Modify: `src/components/domain/lesson/retry/screenRenderers.tsx` (the `case 'matching'` branch)
- Modify: `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx`

**Interfaces:**
- Consumes: everything from Tasks 1–4.
- Produces: `MatchingScreen` with the same props as before **except** `onComplete: (isCorrect: boolean) => void` (was `() => void`).

- [ ] **Step 1: Write the failing test**

Add to `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx`. First delete the stale note at the top of the file (the one explaining why matching is excluded) and add the import:

```tsx
import { MatchingScreen } from '../matching';
```

Then add the case at the end of the describe block:

```tsx
  it('MatchingScreen renders markdown in the question and the cards', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MatchingScreen
          question="Match each **behavior** with its impact:"
          pairs={[
            { leftId: 'l1', leftText: 'says *nothing*', rightId: 'r1', rightText: 'distance' },
            { leftId: 'l2', leftText: 'asks a question', rightId: 'r2', rightText: '**trust**' },
          ]}
          totalScreens={1}
          currentScreen={0}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('behavior')).toBeTruthy();
    expect(getByText('nothing')).toBeTruthy();
    expect(getByText('trust')).toBeTruthy();
    expect(queryByText('says *nothing*')).toBeNull();
  });
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx`
Expected: FAIL — "Cannot find module '../matching'".

- [ ] **Step 3: Implement the screen**

Create `src/components/domain/lesson/screens/matching/MatchingScreen.tsx`:

```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link2 } from '@tamagui/lucide-icons';
import { Button, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import type { MatchingPair } from '@/types/screen-content';
import { LessonProgressHeader } from '../../LessonProgressHeader';
import { MatchingGrid } from './MatchingGrid';
import type { MatchCardState } from './MatchCard';
import {
  buildRows,
  dealMatching,
  isCorrect,
  isCorrectPair,
  MISTAKE_LIMIT,
  type SolvedPair,
} from './matchingLogic';

/** How long a wrong pair stays terracotta, with input locked. */
const ERROR_FLASH_MS = 1000;

interface MatchingScreenProps {
  question: string;
  pairs: MatchingPair[];
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  /** `false` once the user has spent MISTAKE_LIMIT wrong matches. */
  onComplete: (isCorrect: boolean) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

export function MatchingScreen({
  question,
  pairs,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: MatchingScreenProps) {
  // Dealt once per mount; both columns shuffled, never fully pre-aligned.
  const [deal] = useState(() => dealMatching(pairs));
  const [solved, setSolved] = useState<SolvedPair[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  /** The pair currently flashing terracotta. Input is locked while it is set. */
  const [errorPair, setErrorPair] = useState<SolvedPair | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (errorTimer.current) clearTimeout(errorTimer.current);
  }, []);

  const leftIds = useMemo(() => new Set(deal.left.map((item) => item.id)), [deal]);
  const textById = useMemo(
    () => new Map([...deal.left, ...deal.right].map((item) => [item.id, item.text])),
    [deal]
  );
  const rows = useMemo(() => buildRows(deal.left, deal.right, solved), [deal, solved]);
  const matchedIds = useMemo(() => new Set(solved.flat()), [solved]);

  const allMatched = solved.length === pairs.length;
  const lost = mistakes >= MISTAKE_LIMIT;

  const submit = useCallback(
    (leftId: string, rightId: string) => {
      setSelectedLeft(null);
      setSelectedRight(null);

      if (isCorrectPair(pairs, leftId, rightId)) {
        setSolved((previous) => [...previous, [leftId, rightId]]);
        return;
      }

      setMistakes((count) => count + 1);
      setErrorPair([leftId, rightId]);
      errorTimer.current = setTimeout(() => {
        setErrorPair(null);
        errorTimer.current = null;
      }, ERROR_FLASH_MS);
    },
    [pairs]
  );

  const handlePress = useCallback(
    (id: string) => {
      // Locked while the error flash runs, so a fast tap can't strand a card in
      // the error state.
      if (errorPair || matchedIds.has(id)) return;

      const isLeft = leftIds.has(id);
      const own = isLeft ? selectedLeft : selectedRight;
      const other = isLeft ? selectedRight : selectedLeft;
      const setOwn = isLeft ? setSelectedLeft : setSelectedRight;

      // Tapping the selected card again clears it.
      if (own === id) {
        setOwn(null);
        return;
      }

      if (other === null) {
        setOwn(id);
        return;
      }

      submit(isLeft ? id : other, isLeft ? other : id);
    },
    [errorPair, matchedIds, leftIds, selectedLeft, selectedRight, submit]
  );

  const stateOf = useCallback(
    (id: string): MatchCardState => {
      if (matchedIds.has(id)) return 'matched';
      if (errorPair?.includes(id)) return 'error';
      if (id === selectedLeft || id === selectedRight) return 'selected';
      return 'idle';
    },
    [matchedIds, errorPair, selectedLeft, selectedRight]
  );

  return (
    <Stack flex={1} backgroundColor="$background" padding="$5" paddingTop="$8">
      <LessonProgressHeader
        totalScreens={totalScreens}
        currentScreen={currentScreen}
        screenResults={screenResults}
        liveResult={lost ? 'incorrect' : undefined}
        onClose={onClose}
      />

      {retryIndicator}

      <Stack marginBottom="$3" paddingHorizontal="$2">
        <Markdown
          variant="inline"
          testID="matching-question"
          fontFamily="$heading"
          fontSize={20}
          fontWeight="500"
          lineHeight={28}
          color="$textPrimary">
          {question}
        </Markdown>
      </Stack>

      <YStack flex={1} paddingHorizontal="$2">
        <XStack alignItems="center" gap="$2" marginBottom="$5" data-testid="matching-hint">
          <Link2 size={14} color="$textTertiary" />
          <Text fontSize={13} color="$textTertiary" fontFamily="$body">
            Tap an item, then tap its pair
          </Text>
        </XStack>

        <MatchingGrid
          rows={rows}
          textOf={(id) => textById.get(id) ?? ''}
          stateOf={stateOf}
          onPressItem={handlePress}
        />
      </YStack>

      <Stack paddingTop="$4">
        <Button
          backgroundColor={allMatched ? '$primary' : '$border'}
          color={allMatched ? 'white' : '$textTertiary'}
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          onPress={() => onComplete(isCorrect(mistakes))}
          disabled={!allMatched}
          cursor={allMatched ? 'pointer' : 'default'}
          hoverStyle={allMatched ? { backgroundColor: '$primaryDark' } : {}}
          pressStyle={allMatched ? { backgroundColor: '$primaryDark' } : {}}
          accessibilityLabel="Continue to next screen"
          data-testid="matching-continue-button">
          Continue
        </Button>
      </Stack>
    </Stack>
  );
}
```

Create `src/components/domain/lesson/screens/matching/index.ts`:

```ts
export { MatchingScreen } from './MatchingScreen';
export { MatchCard, type MatchCardState } from './MatchCard';
```

- [ ] **Step 4: Delete the old screen and re-point the exports**

```bash
git rm src/components/domain/lesson/screens/MatchingScreen.tsx
```

In `src/components/domain/lesson/screens/index.ts` replace the matching export:

```ts
export { MatchingScreen } from './matching';
```

In `src/components/domain/lesson/retry/screenRenderers.tsx`, replace the matching branch's `onComplete` line:

```tsx
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
```

(and drop the now-wrong `// Matching always succeeds on completion` comment).

- [ ] **Step 5: Run the tests**

Run: `pnpm test src/components/domain/lesson`
Expected: PASS, including the new matching case in `screens-markdown.test.tsx`.

Run: `pnpm typecheck && pnpm lint`
Expected: no errors. If any other call site passes `onComplete` to `MatchingScreen` with a zero-arg callback, TypeScript will accept it (a zero-arg function is assignable) — but grep to be sure nothing else *relied* on the old always-correct behaviour:

```bash
grep -rn "MatchingScreen" src | grep -v node_modules
```

- [ ] **Step 6: Commit**

```bash
git add -A src/components/domain/lesson
git commit -m "feat(lesson): rebuild matching as interleaved grid with reflow and real scoring"
```

---

### Task 6: The `/test` fixture namespace

**Files:**
- Create (moved): `src/app/test/sort.tsx`
- Delete: `src/app/ordering-test.tsx`
- Create: `src/app/test/match.tsx`
- Modify: `src/app/_layout.tsx` (the `isPublicFixture` line and its comment)

**Interfaces:**
- Consumes: `MatchingScreen` from `@/components/domain/lesson/screens` (Task 5).
- Produces: routes `/test/sort` and `/test/match`, and the fixture ids `l1..l4` / `r1..r4` with `l<n>` pairing `r<n>`, used by Task 7's e2e spec. Also the fixture-only test id `match-last-result`.

- [ ] **Step 1: Move the ordering fixture**

```bash
mkdir -p src/app/test
git mv src/app/ordering-test.tsx src/app/test/sort.tsx
```

Update the doc comment in `src/app/test/sort.tsx` so the route and the spec names are right:

```tsx
/**
 * 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY 🚨
 * Listed in `docs/core/project-context.md` → "REMOVE BEFORE THE FIRST PRODUCTION
 * DEPLOY". Deleting the `/test` namespace also means dropping the
 * `isPublicFixture` branch in `src/app/_layout.tsx`,
 * `e2e/tests/lesson-ordering.spec.ts`, and `e2e/tests/lesson-matching.spec.ts`.
 *
 * Hidden manual-test route for the ordering exercise (`/test/sort`), in the
 * spirit of `/email-login`: no navigation entry point, reachable by URL. It
 * carries a fully authored 5-item exercise — an error piece on every item from
 * the second onward, plus a completion line — so every feedback state can be
 * exercised without seeded content. Also the fixture for
 * `e2e/tests/lesson-ordering.spec.ts`.
 */
```

Rename the component for clarity: `export default function SortTestScreen()`.

- [ ] **Step 2: Open the namespace to unauthenticated visitors**

In `src/app/_layout.tsx`, replace the fixture line:

```ts
    // Hidden dev/QA fixtures render standalone content and need no session.
    // 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY, together with the routes it
    // exempts — see docs/core/project-context.md.
    const isPublicFixture = segments[0] === 'test';
```

- [ ] **Step 3: Write the matching fixture**

Create `src/app/test/match.tsx`. Word counts are deliberate: `r1` is 14 words, `l1`/`r2`/`r4` are one word, with 13-, 8-, 7- and 2-word cards between, so both columns carry a short card and a long one.

```tsx
import { useState } from 'react';
import { Text, YStack } from 'tamagui';
import { MatchingScreen } from '@/components/domain/lesson/screens';
import type { MatchingPair } from '@/types/screen-content';

/**
 * 🚨 REMOVE BEFORE THE FIRST PRODUCTION DEPLOY 🚨
 * Listed in `docs/core/project-context.md` → "REMOVE BEFORE THE FIRST PRODUCTION
 * DEPLOY", together with the rest of the `/test` namespace.
 *
 * Hidden manual-test route for the matching exercise (`/test/match`), in the
 * spirit of `/email-login`: no navigation entry point, reachable by URL. Four
 * pairs whose card text runs from one word to fourteen, on both sides of the
 * gutter, so row heights, wrapping, and the right-aligned left column can all be
 * judged by eye. Also the fixture for `e2e/tests/lesson-matching.spec.ts`.
 *
 * Ids pair by number: l1↔r1 … l4↔r4.
 */
const PAIRS: MatchingPair[] = [
  {
    leftId: 'l1',
    leftText: 'Stonewalling',
    rightId: 'r1',
    rightText:
      'Your partner is left guessing what you feel, and guesses worse than the truth',
  },
  {
    leftId: 'l2',
    leftText: 'Saying what you need out loud before you explain why you need it',
    rightId: 'r2',
    rightText: 'Trust',
  },
  {
    leftId: 'l3',
    leftText: 'Keeping score',
    rightId: 'r3',
    rightText: 'Every disagreement now arrives carrying the whole history',
  },
  {
    leftId: 'l4',
    leftText: 'Asking one more question before you answer',
    rightId: 'r4',
    rightText: 'Curiosity',
  },
];

export default function MatchTestScreen() {
  // Remounting re-deals the grid so the screen can be replayed.
  const [round, setRound] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);

  return (
    <YStack flex={1} backgroundColor="$background">
      <MatchingScreen
        key={round}
        question="Match each behavior with its impact:"
        pairs={PAIRS}
        totalScreens={1}
        currentScreen={0}
        onComplete={(isCorrect) => {
          setLastResult(isCorrect ? 'correct' : 'incorrect');
          setRound((r) => r + 1);
        }}
      />
      {lastResult && (
        <Text
          fontFamily="$body"
          fontSize={13}
          color="$textTertiary"
          textAlign="center"
          paddingBottom="$3"
          data-testid="match-last-result">
          {lastResult}
        </Text>
      )}
    </YStack>
  );
}
```

- [ ] **Step 4: Check both routes by hand**

Run: `pnpm start`, then open `http://localhost:8081/test/sort` and `http://localhost:8081/test/match` in a browser with no session.

Verify on `/test/match`:
- four rows, columns level, left text right-aligned, rails facing each other across the gutter;
- tapping a card selects it (aegean rail, darker border, semibold); tapping it again clears it;
- a wrong pair flashes terracotta on both cards, shakes once, ignores taps for a second, then resets;
- a right pair goes sage and glides to the bottom row, the rest closing up above it;
- the current progress pill turns red on the second wrong match;
- Continue is grey until the last pair lands, then blue.

- [ ] **Step 5: Commit**

```bash
git add -A src/app
git commit -m "feat(lesson): move fixtures under /test and add the matching fixture"
```

---

### Task 7: E2E specs

**Files:**
- Create: `e2e/tests/lesson-matching.spec.ts`
- Modify: `e2e/tests/lesson-ordering.spec.ts` (the `page.goto` and the header comment)

**Interfaces:**
- Consumes: `/test/match`, `/test/sort` (Task 6); test ids `match-card-<id>`, `matching-continue-button`, `match-last-result`, `progress-dot-0`; the accessibility labels from `MatchCard` (`Match item: <text>. Matched|Selected|Incorrect match|Not selected`).

- [ ] **Step 1: Retarget the ordering spec**

In `e2e/tests/lesson-ordering.spec.ts` change the header comment's route and the navigation:

```ts
// Drives the hidden `/test/sort` fixture route: five steps of a self-soothing
```

```ts
    await page.goto('/test/sort');
```

- [ ] **Step 2: Write the matching spec**

Create `e2e/tests/lesson-matching.spec.ts`:

```ts
import { expect, test, type Locator, type Page } from '@playwright/test';

// Drives the hidden `/test/match` fixture route: four pairs whose text runs from
// one word to fourteen. Ids pair by number — l1↔r1 … l4↔r4.
const PAIRS = ['1', '2', '3', '4'];

/** Settling time for the error flash (1000ms) plus a margin. */
const ERROR_FLASH_MS = 1300;
/** Settling time for the reflow spring. */
const REFLOW_MS = 500;

function card(page: Page, id: string): Locator {
  return page.getByTestId(`match-card-${id}`);
}

async function stateOf(page: Page, id: string): Promise<string> {
  const label = await card(page, id).getAttribute('aria-label');
  return (label ?? '').split('. ').pop() ?? '';
}

async function topOf(page: Page, id: string): Promise<number> {
  const box = await card(page, id).boundingBox();
  return box!.y;
}

async function tryPair(page: Page, left: string, right: string) {
  await card(page, left).click();
  await card(page, right).click();
}

async function solve(page: Page, n: string) {
  await tryPair(page, `l${n}`, `r${n}`);
  await expect(card(page, `l${n}`)).toHaveAttribute('aria-label', /Matched$/);
  await page.waitForTimeout(REFLOW_MS);
}

test.describe('Matching exercise', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/test/match');
    await expect(card(page, 'l1')).toBeVisible({ timeout: 15000 });
  });

  test('shows the hint and an inert Continue', async ({ page }) => {
    await expect(page.getByText('Tap an item, then tap its pair')).toBeVisible();
    await expect(page.getByTestId('matching-continue-button')).toBeDisabled();
  });

  test('selects a card and clears it on a second tap', async ({ page }) => {
    await card(page, 'l2').click();
    expect(await stateOf(page, 'l2')).toBe('Selected');

    await card(page, 'l2').click();
    expect(await stateOf(page, 'l2')).toBe('Not selected');
  });

  test('moves the selection within a column instead of submitting', async ({ page }) => {
    await card(page, 'l1').click();
    await card(page, 'l3').click();

    expect(await stateOf(page, 'l1')).toBe('Not selected');
    expect(await stateOf(page, 'l3')).toBe('Selected');
  });

  test('a wrong pair flashes both cards and locks input', async ({ page }) => {
    await tryPair(page, 'l1', 'r2');

    expect(await stateOf(page, 'l1')).toBe('Incorrect match');
    expect(await stateOf(page, 'r2')).toBe('Incorrect match');

    // Locked: a tap during the flash must not select anything.
    await card(page, 'l3').click();
    expect(await stateOf(page, 'l3')).toBe('Not selected');

    await page.waitForTimeout(ERROR_FLASH_MS);
    expect(await stateOf(page, 'l1')).toBe('Not selected');
    expect(await stateOf(page, 'r2')).toBe('Not selected');
  });

  test('a solved pair ends up on its own row, below the unsolved ones', async ({ page }) => {
    await solve(page, '2');

    const solvedTop = await topOf(page, 'l2');
    expect(Math.abs(solvedTop - (await topOf(page, 'r2')))).toBeLessThan(3);

    for (const n of ['1', '3', '4']) {
      expect(await topOf(page, `l${n}`)).toBeLessThan(solvedTop);
    }
  });

  test('solving every pair activates Continue and scores the screen correct', async ({ page }) => {
    for (const n of PAIRS) await solve(page, n);

    const continueButton = page.getByTestId('matching-continue-button');
    await expect(continueButton).toBeEnabled();
    await continueButton.click();

    await expect(page.getByTestId('match-last-result')).toHaveText('correct');
  });

  test('one mistake is forgiven; the second reddens the dot and loses the screen', async ({
    page,
  }) => {
    const dot = page.getByTestId('progress-dot-0');
    const restingColor = await dot.evaluate((node) => getComputedStyle(node).backgroundColor);

    await tryPair(page, 'l1', 'r2');
    await page.waitForTimeout(ERROR_FLASH_MS);
    await expect(dot).toHaveCSS('background-color', restingColor);

    await tryPair(page, 'l1', 'r3');
    // $accentSoft (#ee8a73) — the same red a completed-incorrect dot uses.
    await expect(dot).toHaveCSS('background-color', 'rgb(238, 138, 115)');
    await page.waitForTimeout(ERROR_FLASH_MS);

    for (const n of PAIRS) await solve(page, n);
    await page.getByTestId('matching-continue-button').click();

    await expect(page.getByTestId('match-last-result')).toHaveText('incorrect');
  });
});
```

- [ ] **Step 3: Run both specs**

Run: `pnpm test:e2e e2e/tests/lesson-matching.spec.ts`
Expected: all seven tests pass.

Run: `pnpm test:e2e e2e/tests/lesson-ordering.spec.ts`
Expected: unchanged — still green on the new route.

If the dot-colour assertion fails because the pill renders the token as something other than `rgb(238, 138, 115)`, read the computed value once (`await dot.evaluate(n => getComputedStyle(n).backgroundColor)`) and assert on the real value, keeping the comment naming the token. Do not weaken the test to "not the resting colour" only.

- [ ] **Step 4: Commit**

```bash
git add e2e/tests/lesson-matching.spec.ts e2e/tests/lesson-ordering.spec.ts
git commit -m "test(e2e): cover the matching redesign and retarget ordering to /test/sort"
```

---

### Task 8: Documentation

**Files:**
- Modify: `docs/core/project-context.md` (the REMOVE-BEFORE-PROD table)
- Modify: `src/components/domain/lesson/README.md` (the folder tree, line ~19)
- Modify: `docs/specs/INDEX.md`

- [ ] **Step 1: Update the REMOVE-BEFORE-PROD table**

In `docs/core/project-context.md`, replace the `/ordering-test` row with:

```markdown
| `/test/*` fixture routes | [`src/app/test/sort.tsx`](../../src/app/test/sort.tsx), [`src/app/test/match.tsx`](../../src/app/test/match.tsx) | Hidden manual-QA fixtures for the ordering and matching exercises, with hardcoded content. The whole namespace is also **exempt from `AuthGuard`** ([`src/app/_layout.tsx`](../../src/app/_layout.tsx), the `isPublicFixture` branch) — publicly reachable with no session. Removing it means deleting `src/app/test/`, that branch, and the two specs that drive it: `e2e/tests/lesson-ordering.spec.ts` and `e2e/tests/lesson-matching.spec.ts`. |
```

- [ ] **Step 2: Update the component README**

In `src/components/domain/lesson/README.md`, replace the `MatchingScreen.tsx` line in the tree so it reads as a folder, alongside `ordering/`. Match the surrounding format exactly — read the tree first, then edit the matching entry to:

```
│   ├── matching/               # Match pairs: interleaved grid, reflow on solve
```

If the tree lists `ordering/`'s children, list matching's too (`matchingLogic.ts`, `MatchCard.tsx`, `MatchingGrid.tsx`, `MatchingScreen.tsx`).

- [ ] **Step 3: Index the plan**

In `docs/specs/INDEX.md`, add a row for this plan next to the ordering one, following the existing format and level of detail:

```markdown
| [plans/2026-08-05-matching-exercise-redesign.md](plans/2026-08-05-matching-exercise-redesign.md) | Rebuilds the matching exercise as the interleaved two-column grid from `docs/design/design-lesson.html`: one grid with the columns interleaved so each row sizes to its taller card, rails facing each other across the gutter, left column right-aligned. Tap-then-tap to try a pair; a solved pair turns sage and reflows onto its own row at the bottom while the rest compact upward; a wrong pair flashes terracotta, shakes, and locks input for a second. Scoring changes: the second wrong match costs the screen and reddens the current progress pill live, so matching finally feeds the progress dots and mistake repetition. New `screens/matching/` folder splits pure logic, layout/animation, and visuals; the hidden fixtures move to `/test/sort` and `/test/match`. Design: [plans/2026-08-05-matching-exercise-redesign-design.md](plans/2026-08-05-matching-exercise-redesign-design.md). |
```

- [ ] **Step 4: Verify everything together**

Run: `pnpm typecheck && pnpm lint && pnpm test src/components/domain/lesson`
Expected: all green.

- [ ] **Step 5: Commit**

```bash
git add docs/core/project-context.md src/components/domain/lesson/README.md docs/specs/INDEX.md
git commit -m "docs: record the matching redesign and the /test fixture namespace"
```

---

## Self-Review Notes

Spec coverage check against the design doc:

| Design section | Task |
|---|---|
| Decisions: reflow, sink to bottom, both columns shuffled, no fully-aligned deal | 1 |
| Decisions: mistake limit 2, verdict | 1 (logic), 5 (wiring) |
| Decisions: red pill live | 4, 5 |
| Layout model (rows, positional pairing, stretch) | 1 (rows), 3 (stretch) |
| Animation (derived tops, glide, shake, reduced motion) | 3 |
| Architecture (four units, barrel, `screenRenderers`, header prop) | 4, 5 |
| Visual spec (card, rail, four states, hint, Continue) | 2, 5 |
| Test routes (`/test/sort`, `/test/match`, AuthGuard, fixture content) | 6 |
| Testing (unit, component, markdown suite, both e2e specs) | 1, 2, 5, 7 |
| Docs | 8 |

Added during implementation (browser verification on `/test/match`): the grid sits
in a plain `ScrollView` inside the `YStack` of Task 5. Reflow re-pairs the unsolved
cards, so the sum of the rows' `max(hLeft, hRight)` grows when a wordy card ends up
beside a short one — with the 14-word fixture the fully-solved grid outran a 375×812
viewport and the last row hid behind Continue. See *Height and Overflow* in the
design doc.

Known deviations from a strict reading of the design file, both deliberate:

- The design's `.mt-item:hover` also tints the rail `$primary-pale`; here hover is a shadow only, because the rail lives on the inner Stack and the hover has to sit on the outer one to keep jest-expo alive. The rail still carries selected / matched / error.
- The design's error flash sets `font-weight: 400` explicitly to undo the selected weight; `MatchCard` gets the same result by only bolding in the `selected` state.
