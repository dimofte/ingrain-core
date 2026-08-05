# Ordering Exercise Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the ordering exercise UI with the drag-to-reorder card stack from `docs/design/design-lesson.html`, and carry the content repo's per-mistake feedback model end to end.

**Architecture:** A pure logic module (`orderingLogic.ts`) owns shuffle + evaluation; a semantics-free `SortableCardList` owns gesture and animation; `OrderingCard` owns visuals; `OrderingScreen` is wiring. Feedback gains two optional content fields validated by the seeding validator and produced by the content repo's converter.

**Tech Stack:** TypeScript (strict), React 19 + Expo SDK 54, Tamagui, `react-native-reanimated` 4.1, `react-native-gesture-handler` 2.28, Jest (unit), Playwright (e2e), Node `node:test` (seeding scripts).

**Design doc:** [2026-08-04-ordering-exercise-redesign-design.md](2026-08-04-ordering-exercise-redesign-design.md)

## Global Constraints

- Read `.specify/memory/constitution.md` and `docs/core/project-context.md` before coding.
- **Cross-platform parity (Constitution V):** no web-only CSS or DOM styling. Tamagui / RN style props only. Anything that renders must render identically on web and native.
- **Update existing code before adding new (Constitution 0).** `FeedbackSheet`, `LessonProgressHeader`, `Markdown`, `BottomSheet` are reused, not reimplemented.
- **E2E first (Constitution I):** the feature is not complete without `e2e/tests/lesson-ordering.spec.ts`.
- Both new content fields are **optional**; existing seeded content must keep working untouched.
- Copy strings are hardcoded English, matching the existing screens (no i18n keys in lesson screens today): hint `Drag the steps into the right order`, correct verdict `Correct`, incorrect verdict `Not quite`, button `Check`.
- Colors come from theme tokens only: `$primary`, `$primaryPale`, `$primaryBg`, `$success`, `$successLight`, `$accent`, `$accentPale`, `$surface`, `$border`, `$textPrimary`, `$textTertiary`.
- Commands: `pnpm test:unit` (jest), `pnpm test:seeding` (node), `pnpm test` (playwright chromium), `pnpm tsc`, `pnpm lint`.
- The content repo lives at `/Users/bogdan/eql/content` (sibling checkout). Commit there separately.

---

### Task 1: Content schema, seeding validator, contract doc

**Files:**
- Modify: `src/types/screen-content.ts:100-125`
- Modify: `skills/content-seeding/scripts/gen-lesson-sql.mjs:61-71`
- Test: `skills/content-seeding/scripts/gen-lesson-sql.test.mjs`
- Modify: `docs/specs/content-seeding/content-source-contract.md` (§3)

**Interfaces:**
- Consumes: nothing.
- Produces: `OrderingPhrase.feedback?: string`, `OrderingContent.correctFeedback?: string` — used by every later task.

- [ ] **Step 1: Write the failing validator tests**

Append to `skills/content-seeding/scripts/gen-lesson-sql.test.mjs`:

```js
test('ordering: feedback is optional but must be non-empty when present', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2, feedback: '   ' },
      ],
    },
  }
  assert.ok(validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /feedback/.test(e)))
})

test('ordering: the first phrase may not carry an error piece', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1, feedback: 'nope' },
        { id: 'p2', text: 'b', correctOrder: 2 },
      ],
    },
  }
  assert.ok(
    validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /correctOrder 1/.test(e))
  )
})

test('ordering: correctFeedback must be non-empty when present', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      correctFeedback: '',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2 },
      ],
    },
  }
  assert.ok(
    validateLessonFile({ _meta: meta, screens: [ord] }).some((e) => /correctFeedback/.test(e))
  )
})

test('ordering: a fully authored screen validates', () => {
  const ord = {
    type: 'ordering',
    content: {
      question: 'Arrange:',
      correctFeedback: 'That order is the point.',
      phrases: [
        { id: 'p1', text: 'a', correctOrder: 1 },
        { id: 'p2', text: 'b', correctOrder: 2, feedback: 'b needs a first.' },
      ],
    },
  }
  assert.deepEqual(validateLessonFile({ _meta: meta, screens: [ord] }), [])
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test:seeding`
Expected: the three negative tests FAIL (validator currently accepts anything).

- [ ] **Step 3: Extend the validator**

In `skills/content-seeding/scripts/gen-lesson-sql.mjs`, inside the `else if (s.type === 'ordering')` branch, after the `correctOrder` check:

```js
      if (c.correctFeedback !== undefined && !nonEmptyString(c.correctFeedback))
        errors.push(`${at}: ordering.correctFeedback, when present, must be non-empty`)
      ph.forEach((p) => {
        if (p.feedback === undefined) return
        if (!nonEmptyString(p.feedback))
          errors.push(`${at}: phrase ${p.id ?? '?'}: feedback, when present, must be non-empty`)
        if (p.correctOrder === 1)
          errors.push(`${at}: phrase ${p.id ?? '?'}: correctOrder 1 carries no error piece`)
      })
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test:seeding`
Expected: PASS (all files).

- [ ] **Step 5: Update the TypeScript contract**

In `src/types/screen-content.ts`, replace the `OrderingPhrase` and `OrderingContent` declarations with:

```ts
/**
 * A phrase/fragment to be ordered by the user.
 */
export interface OrderingPhrase {
  /** Unique identifier for this phrase */
  id: string;
  /** The text content of the phrase */
  text: string;
  /**
   * Correct position in the sequence (1-indexed).
   * Values must be unique and consecutive starting from 1.
   */
  correctOrder: number;
  /**
   * Error piece — one short line about this phrase's relationship to its
   * predecessor (the phrase with `correctOrder - 1`). Shown when the learner
   * places this phrase anywhere BEFORE that predecessor (relative order, not
   * adjacency). Never present on `correctOrder: 1`.
   * Optional: older content carries none.
   */
  feedback?: string;
}

/**
 * Content for ordering exercise screens.
 * User arranges phrases in correct sequence.
 */
export interface OrderingContent {
  /** The question/instruction text */
  question: string;
  /** Phrases to be arranged (displayed shuffled) */
  phrases: OrderingPhrase[];
  /**
   * Completion line shown once the sequence is right — what the order buys,
   * never a restatement of the sequence. Optional.
   */
  correctFeedback?: string;
}
```

- [ ] **Step 6: Document the mapping in the contract doc**

In `docs/specs/content-seeding/content-source-contract.md`, at the end of §3 (after the bullet list ending with the "Validated twice" bullet), add:

```markdown
### Ordering feedback

`ordering` content carries feedback in two optional places, mirroring
`../content/instructions/quiz/ordering.md`:

- `correctFeedback` — the authored `- (complete) …` line; shown when the
  sequence is right. Optional.
- `phrases[].feedback` — the authored `- (n) …` line for item *n*; the **error
  piece** for that item's relationship to its predecessor. It fires when the
  learner places item *n* anywhere **before** item *n−1* (relative order, not
  adjacency), so a wrong arrangement can fire fewer notes than it has
  misplaced cards. Never authored on `correctOrder: 1`; both validators reject
  it there.

The app never prints the correct order on a wrong answer — only the fired
pieces, and a bare "Not quite" if none are authored.
```

- [ ] **Step 7: Verify and commit**

Run: `pnpm test:seeding && pnpm tsc && pnpm lint`
Expected: all pass.

```bash
git add src/types/screen-content.ts skills/content-seeding/scripts/gen-lesson-sql.mjs skills/content-seeding/scripts/gen-lesson-sql.test.mjs docs/specs/content-seeding/content-source-contract.md
git commit -m "feat(content): add optional ordering feedback fields to the screens contract"
```

---

### Task 2: Pure ordering logic

**Files:**
- Create: `src/components/domain/lesson/screens/ordering/orderingLogic.ts`
- Test: `src/components/domain/lesson/screens/ordering/__tests__/orderingLogic.test.ts`

**Interfaces:**
- Consumes: `OrderingPhrase` from Task 1.
- Produces:
  - `shuffleOrdering(phrases: OrderingPhrase[]): string[]`
  - `evaluateOrdering(phrases: OrderingPhrase[], orderIds: string[]): OrderingEvaluation`
  - `interface OrderingEvaluation { isCorrect: boolean; marks: Record<string, 'right' | 'wrong'>; notes: string[] }`

- [ ] **Step 1: Write the failing tests**

Create `src/components/domain/lesson/screens/ordering/__tests__/orderingLogic.test.ts`:

```ts
import type { OrderingPhrase } from '@/types/screen-content';
import { evaluateOrdering, shuffleOrdering } from '../orderingLogic';

const PHRASES: OrderingPhrase[] = [
  { id: 'p1', text: 'one', correctOrder: 1 },
  { id: 'p2', text: 'two', correctOrder: 2, feedback: 'two needs one first.' },
  { id: 'p3', text: 'three', correctOrder: 3, feedback: 'three needs two first.' },
  { id: 'p4', text: 'four', correctOrder: 4, feedback: 'four needs three first.' },
  { id: 'p5', text: 'five', correctOrder: 5, feedback: 'five needs four first.' },
];

const CORRECT = ['p1', 'p2', 'p3', 'p4', 'p5'];

describe('shuffleOrdering', () => {
  it('keeps every phrase exactly once', () => {
    const ids = shuffleOrdering(PHRASES);
    expect([...ids].sort()).toEqual([...CORRECT].sort());
  });

  it('never returns the correct order', () => {
    for (let i = 0; i < 200; i++) {
      expect(shuffleOrdering(PHRASES)).not.toEqual(CORRECT);
    }
  });

  it('returns a two-item list reversed (the only other permutation)', () => {
    expect(shuffleOrdering(PHRASES.slice(0, 2))).toEqual(['p2', 'p1']);
  });
});

describe('evaluateOrdering', () => {
  it('reports the correct order as correct with no notes', () => {
    const result = evaluateOrdering(PHRASES, CORRECT);
    expect(result.isCorrect).toBe(true);
    expect(result.notes).toEqual([]);
    expect(result.marks).toEqual({
      p1: 'right',
      p2: 'right',
      p3: 'right',
      p4: 'right',
      p5: 'right',
    });
  });

  it('marks by absolute position', () => {
    const result = evaluateOrdering(PHRASES, ['p1', 'p2', 'p4', 'p5', 'p3']);
    expect(result.isCorrect).toBe(false);
    expect(result.marks).toEqual({
      p1: 'right',
      p2: 'right',
      p3: 'wrong',
      p4: 'wrong',
      p5: 'wrong',
    });
  });

  it('fires notes on relative order only — 1,2,4,5,3 fires exactly one', () => {
    const result = evaluateOrdering(PHRASES, ['p1', 'p2', 'p4', 'p5', 'p3']);
    expect(result.notes).toEqual(['four needs three first.']);
  });

  it('fires several notes ascending by correctOrder', () => {
    const result = evaluateOrdering(PHRASES, ['p5', 'p4', 'p3', 'p2', 'p1']);
    expect(result.notes).toEqual([
      'two needs one first.',
      'three needs two first.',
      'four needs three first.',
      'five needs four first.',
    ]);
  });

  it('skips phrases with no authored piece', () => {
    const sparse: OrderingPhrase[] = [
      { id: 'a', text: 'a', correctOrder: 1 },
      { id: 'b', text: 'b', correctOrder: 2 },
      { id: 'c', text: 'c', correctOrder: 3, feedback: 'c needs b.' },
    ];
    const result = evaluateOrdering(sparse, ['c', 'b', 'a']);
    expect(result.isCorrect).toBe(false);
    expect(result.notes).toEqual(['c needs b.']);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test:unit -- orderingLogic`
Expected: FAIL — `Cannot find module '../orderingLogic'`.

- [ ] **Step 3: Implement the module**

Create `src/components/domain/lesson/screens/ordering/orderingLogic.ts`:

```ts
import type { OrderingPhrase } from '@/types/screen-content';

export type OrderingMark = 'right' | 'wrong';

export interface OrderingEvaluation {
  /** Every phrase sits in its correct slot. */
  isCorrect: boolean;
  /** Phrase id → whether it sits in its correct slot (absolute position). */
  marks: Record<string, OrderingMark>;
  /**
   * Authored error pieces that fired, ascending by correctOrder. A piece fires
   * when its phrase was placed before its predecessor — relative order, not
   * adjacency — so this can be shorter than the number of `wrong` marks.
   */
  notes: string[];
}

function byCorrectOrder(phrases: OrderingPhrase[]): OrderingPhrase[] {
  return [...phrases].sort((a, b) => a.correctOrder - b.correctOrder);
}

function fisherYates(ids: string[]): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Shuffled phrase ids for the initial stack. Never returns the correct order:
 * every item is on screen from the start, so a correct shuffle would hand the
 * learner the answer for free.
 */
export function shuffleOrdering(phrases: OrderingPhrase[]): string[] {
  const correct = byCorrectOrder(phrases).map((p) => p.id);
  if (correct.length < 2) return correct;

  let shuffled = fisherYates(correct);
  while (shuffled.every((id, index) => id === correct[index])) {
    shuffled = fisherYates(correct);
  }
  return shuffled;
}

/**
 * Grade an arrangement. See `../content/instructions/quiz/ordering.md` for the
 * authoring side of the feedback model.
 */
export function evaluateOrdering(
  phrases: OrderingPhrase[],
  orderIds: string[]
): OrderingEvaluation {
  const positionOf = new Map(orderIds.map((id, index) => [id, index]));

  const marks: Record<string, OrderingMark> = {};
  for (const phrase of phrases) {
    const position = positionOf.get(phrase.id);
    marks[phrase.id] = position === phrase.correctOrder - 1 ? 'right' : 'wrong';
  }

  const isCorrect = phrases.every((phrase) => marks[phrase.id] === 'right');

  const notes: string[] = [];
  if (!isCorrect) {
    const sequence = byCorrectOrder(phrases);
    for (let i = 1; i < sequence.length; i++) {
      const phrase = sequence[i];
      const predecessor = sequence[i - 1];
      if (!phrase.feedback) continue;

      const at = positionOf.get(phrase.id);
      const predecessorAt = positionOf.get(predecessor.id);
      if (at === undefined || predecessorAt === undefined) continue;

      if (at < predecessorAt) notes.push(phrase.feedback);
    }
  }

  return { isCorrect, marks, notes };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test:unit -- orderingLogic`
Expected: PASS (9 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/domain/lesson/screens/ordering/
git commit -m "feat(lesson): add pure ordering shuffle and evaluation logic"
```

---

### Task 3: Ordering card visuals

**Files:**
- Create: `src/components/domain/lesson/screens/ordering/OrderingCard.tsx`
- Test: `src/components/domain/lesson/screens/ordering/__tests__/OrderingCard.test.tsx`

**Interfaces:**
- Consumes: `OrderingMark` from Task 2, `Markdown` from `@/components/ui`.
- Produces:
  - `type OrderingCardState = 'idle' | 'dragging' | 'dimmed' | OrderingMark`
  - `<OrderingCard text position state onLayout testID />`
  - `<OrderingSlot position height />` — the dashed drop placeholder, exported from the same file (it is the card's negative space; they change together).

- [ ] **Step 1: Write the failing test**

Create `src/components/domain/lesson/screens/ordering/__tests__/OrderingCard.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../../tamagui.config';
import { OrderingCard } from '../OrderingCard';

function Provider({ children }: { children: React.ReactNode }) {
  return <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>;
}

describe('OrderingCard', () => {
  it('renders its position numeral and markdown text', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <OrderingCard text="a **strong** step" position={3} state="idle" />
      </Provider>
    );
    expect(getByText('3')).toBeTruthy();
    expect(getByText('strong')).toBeTruthy();
    expect(queryByText('a **strong** step')).toBeNull();
  });

  it('hides the numeral while dragging (the slot carries it instead)', () => {
    const { queryByText } = render(
      <Provider>
        <OrderingCard text="step" position={2} state="dragging" />
      </Provider>
    );
    expect(queryByText('2')).toBeNull();
  });
});
```

Note: the relative import of `tamagui.config` mirrors the existing
`screens/__tests__/screens-markdown.test.tsx`; copy its exact import style if
the depth differs.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test:unit -- OrderingCard`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the card**

Create `src/components/domain/lesson/screens/ordering/OrderingCard.tsx`:

```tsx
import { Check, X } from '@tamagui/lucide-icons';
import { Stack, Text, XStack, YStack } from 'tamagui';
import type { LayoutChangeEvent } from 'react-native';
import { Markdown } from '@/components/ui';
import type { OrderingMark } from './orderingLogic';

export type OrderingCardState = 'idle' | 'dragging' | 'dimmed' | OrderingMark;

const CARD_RADIUS = 12;
const NUMERAL_SIZE = 52;

interface OrderingCardProps {
  text: string;
  /** 1-indexed position shown as the watermark numeral. */
  position: number;
  state: OrderingCardState;
  onLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
}

/** The 2×3 dot grip on the leading edge — an affordance, not a hit target. */
function Grip() {
  return (
    <XStack width={9} gap={3} flexShrink={0}>
      {[0, 1].map((column) => (
        <YStack key={column} gap={3}>
          {[0, 1, 2].map((row) => (
            <Stack key={row} width={3} height={3} borderRadius={50} backgroundColor="$textTertiary" />
          ))}
        </YStack>
      ))}
    </XStack>
  );
}

export function OrderingCard({ text, position, state, onLayout, testID }: OrderingCardProps) {
  const borderColor =
    state === 'right' ? '$successLight' : state === 'wrong' ? '$accentPale' : state === 'dragging' ? '$primaryPale' : '$border';

  const numeralColor = state === 'right' ? '$success' : state === 'wrong' ? '$accent' : '$primary';
  const numeralOpacity = state === 'right' ? 0.16 : state === 'wrong' ? 0.15 : 0.13;

  const isDragging = state === 'dragging';
  const isResolved = state === 'right' || state === 'wrong';

  return (
    <XStack
      onLayout={onLayout}
      position="relative"
      overflow="hidden"
      alignItems="center"
      gap="$3"
      paddingVertical="$3"
      paddingHorizontal="$4"
      backgroundColor="$surface"
      borderWidth={1}
      borderColor={borderColor}
      borderRadius={CARD_RADIUS}
      opacity={state === 'dimmed' ? 0.5 : 1}
      shadowColor="$textPrimary"
      shadowOpacity={isDragging ? 0.1 : 0.04}
      shadowRadius={isDragging ? 16 : 2}
      shadowOffset={{ width: 0, height: isDragging ? 8 : 1 }}
      data-testid={testID}
      testID={testID}>
      {/* Oversized position watermark, bled off the trailing edge, behind the text.
          Hidden while in flight — the slot below carries the numeral instead. */}
      {!isDragging && (
        <Stack
          position="absolute"
          right={10}
          top={0}
          bottom={0}
          justifyContent="center"
          pointerEvents="none">
          <Text
            fontFamily="$heading"
            fontSize={NUMERAL_SIZE}
            lineHeight={NUMERAL_SIZE}
            fontWeight="500"
            color={numeralColor}
            opacity={numeralOpacity}>
            {position}
          </Text>
        </Stack>
      )}

      {/* Status slot: the grip becomes the ✓/✗ once the screen resolves. */}
      {isResolved ? (
        state === 'right' ? (
          <Check size={14} color="$success" strokeWidth={3.5} />
        ) : (
          <X size={14} color="$accent" strokeWidth={3.5} />
        )
      ) : (
        <Grip />
      )}

      <Stack flex={1} paddingRight="$6" zIndex={1}>
        <Markdown variant="inline" fontSize={15} lineHeight={22.5} color="$textPrimary" fontFamily="$body">
          {text}
        </Markdown>
      </Stack>
    </XStack>
  );
}

interface OrderingSlotProps {
  /** 1-indexed position the dragged card will land on. */
  position: number;
  height: number;
}

/** The opening a dragged card will fall into: dashed outline holding the numeral. */
export function OrderingSlot({ position, height }: OrderingSlotProps) {
  return (
    <Stack
      height={height}
      borderWidth={1}
      borderStyle="dashed"
      borderColor="$primaryPale"
      borderRadius={CARD_RADIUS}
      backgroundColor="$primaryBg"
      overflow="hidden"
      justifyContent="center"
      data-testid="ordering-slot">
      <Stack position="absolute" right={10} top={0} bottom={0} justifyContent="center">
        <Text
          fontFamily="$heading"
          fontSize={NUMERAL_SIZE}
          lineHeight={NUMERAL_SIZE}
          fontWeight="500"
          color="$primary"
          opacity={0.28}>
          {position}
        </Text>
      </Stack>
    </Stack>
  );
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm test:unit -- OrderingCard`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/domain/lesson/screens/ordering/OrderingCard.tsx src/components/domain/lesson/screens/ordering/__tests__/OrderingCard.test.tsx
git commit -m "feat(lesson): add ordering card and drop-slot visuals"
```

---

### Task 4: Sortable card list (gesture + animation) and platform prerequisites

Nothing in `src/` uses Reanimated or Gesture Handler yet, so this task also
turns them on.

**Files:**
- Create: `src/components/domain/lesson/screens/ordering/SortableCardList.tsx`
- Modify: `src/app/_layout.tsx:114-124`
- Modify: `jest.setup.js`
- Test: covered by Task 5's screen test and Task 7's e2e drag (gesture code cannot be meaningfully unit-tested under jsdom/jest-expo).

**Interfaces:**
- Consumes: `OrderingSlot` from Task 3.
- Produces:

```ts
interface SortableRenderArgs {
  id: string;
  /** 1-indexed position the row currently occupies on screen. */
  position: number;
  isDragging: boolean;
  isDimmed: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
}

interface SortableCardListProps {
  order: string[];
  onReorder: (order: string[]) => void;
  disabled?: boolean;
  gap?: number; // default 12
  renderItem: (args: SortableRenderArgs) => ReactNode;
}
```

- [ ] **Step 1: Mount `GestureHandlerRootView`**

In `src/app/_layout.tsx`, add the import:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
```

and wrap the returned tree (it must be the outermost view for gestures to work on native):

```tsx
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppQueryProvider>
        <TamaguiProvider config={tamaguiConfig}>
          <Theme name={theme === 'system' ? 'dark' : theme}>
            <AuthGuard>
              <Stack screenOptions={{ headerShown: false }} />
            </AuthGuard>
            <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
          </Theme>
        </TamaguiProvider>
      </AppQueryProvider>
    </GestureHandlerRootView>
  );
```

- [ ] **Step 2: Add the Jest mocks**

Append to `jest.setup.js`:

```js
// Reanimated ships a Jest mock; Gesture Handler needs its setup file loaded so
// GestureDetector renders as a plain view under test.
require('react-native-reanimated').setUpTests?.();
require('react-native-gesture-handler/jestSetup');
```

If `require('react-native-reanimated')` throws under the current preset, use
`jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'))`
instead — verify with Step 6, do not guess.

- [ ] **Step 3: Verify the existing suite still passes**

Run: `pnpm test:unit`
Expected: PASS (same tests as before this task).

- [ ] **Step 4: Implement the list**

Create `src/components/domain/lesson/screens/ordering/SortableCardList.tsx`:

```tsx
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Stack, YStack } from 'tamagui';
import { OrderingSlot } from './OrderingCard';

const DEFAULT_GAP = 12;
const SPRING = { damping: 20, stiffness: 220, mass: 0.6 };
/** Cards bleed past the list edges while in flight, as in the design. */
const FLIGHT_BLEED = 4;

export interface SortableRenderArgs {
  id: string;
  /** 1-indexed position the row currently occupies on screen. */
  position: number;
  isDragging: boolean;
  isDimmed: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
}

interface SortableCardListProps {
  /** Ordered ids. The parent owns this state; the list never mutates it. */
  order: string[];
  onReorder: (order: string[]) => void;
  disabled?: boolean;
  gap?: number;
  renderItem: (args: SortableRenderArgs) => ReactNode;
}

/**
 * A drag-to-reorder stack with measured, variable row heights. Knows nothing
 * about the exercise it is used for.
 *
 * Rows render in a plain column until every height is measured (that first
 * layout is already the final layout, so nothing jumps), then switch to
 * absolutely-positioned rows driven by Reanimated transforms.
 */
export function SortableCardList({
  order,
  onReorder,
  disabled = false,
  gap = DEFAULT_GAP,
  renderItem,
}: SortableCardListProps) {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  const dragTranslate = useSharedValue(0);
  const activeIndexShared = useSharedValue(-1);
  const targetIndexShared = useSharedValue(-1);

  // Latest committed order, readable from gesture callbacks without re-creating them.
  const orderRef = useRef(order);
  orderRef.current = order;

  const measured = order.every((id) => heights[id] !== undefined);
  const heightList = useMemo(() => order.map((id) => heights[id] ?? 0), [order, heights]);
  const totalHeight = useMemo(
    () => heightList.reduce((sum, h) => sum + h, 0) + gap * Math.max(0, order.length - 1),
    [heightList, gap, order.length]
  );

  const handleLayout = useCallback((id: string) => {
    return (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    };
  }, []);

  const commit = useCallback(
    (from: number, to: number) => {
      setActiveId(null);
      setTargetIndex(null);
      if (from === to || from < 0 || to < 0) return;
      const next = [...orderRef.current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorder(next);
    },
    [onReorder]
  );

  const beginDrag = useCallback((id: string, index: number) => {
    setActiveId(id);
    setTargetIndex(index);
  }, []);

  const activeIndex = activeId === null ? -1 : order.indexOf(activeId);

  return (
    <Stack position="relative" height={measured ? totalHeight : undefined}>
      {!measured ? (
        // Measuring pass: natural column layout, identical to the final one.
        <YStack gap={gap}>
          {order.map((id, index) => (
            <Stack key={id}>
              {renderItem({
                id,
                position: index + 1,
                isDragging: false,
                isDimmed: false,
                onLayout: handleLayout(id),
              })}
            </Stack>
          ))}
        </YStack>
      ) : (
        <>
          {activeId !== null && targetIndex !== null && (
            <SlotLayer
              gap={gap}
              heights={heightList}
              from={activeIndex}
              to={targetIndex}
              height={heights[activeId] ?? 0}
            />
          )}
          {order.map((id, index) => (
            <SortableRow
              key={id}
              id={id}
              index={index}
              gap={gap}
              heights={heightList}
              disabled={disabled}
              activeIndexShared={activeIndexShared}
              targetIndexShared={targetIndexShared}
              dragTranslate={dragTranslate}
              isActive={activeId === id}
              isDimmed={activeId !== null && activeId !== id}
              visualPosition={visualIndex(index, activeIndex, targetIndex ?? index) + 1}
              onBegin={beginDrag}
              onTargetChange={setTargetIndex}
              onCommit={commit}
              renderItem={renderItem}
              onLayout={handleLayout(id)}
            />
          ))}
        </>
      )}
    </Stack>
  );
}

/**
 * Where a row sits on screen once the dragged row (`from`) is moved to `to`.
 * Shared by the worklet and the JS render, so it must stay dependency-free.
 */
function visualIndex(index: number, from: number, to: number): number {
  'worklet';
  if (from < 0 || to < 0) return index;
  if (index === from) return to;
  if (index > from && index <= to) return index - 1;
  if (index < from && index >= to) return index + 1;
  return index;
}

/** Which row sits at visual position `slot`. Inverse of `visualIndex`. */
function rowAtSlot(slot: number, from: number, to: number): number {
  'worklet';
  if (from < 0 || to < 0) return slot;
  if (slot === to) return from;
  if (slot >= from && slot < to) return slot + 1;
  if (slot > to && slot <= from) return slot - 1;
  return slot;
}

/** Vertical offset of a row, given the pending move. */
function offsetFor(
  index: number,
  from: number,
  to: number,
  heights: number[],
  gap: number
): number {
  'worklet';
  const slot = visualIndex(index, from, to);
  let y = 0;
  for (let s = 0; s < slot; s++) {
    y += heights[rowAtSlot(s, from, to)] + gap;
  }
  return y;
}

interface SlotLayerProps {
  gap: number;
  heights: number[];
  from: number;
  to: number;
  height: number;
}

/** The dashed opening, parked at the pending drop position. */
function SlotLayer({ gap, heights, from, to, height }: SlotLayerProps) {
  const top = offsetFor(from, from, to, heights, gap);
  return (
    <Stack position="absolute" left={0} right={0} top={top}>
      <OrderingSlot position={to + 1} height={height} />
    </Stack>
  );
}

interface SortableRowProps {
  id: string;
  index: number;
  gap: number;
  heights: number[];
  disabled: boolean;
  isActive: boolean;
  isDimmed: boolean;
  visualPosition: number;
  activeIndexShared: { value: number };
  targetIndexShared: { value: number };
  dragTranslate: { value: number };
  onBegin: (id: string, index: number) => void;
  onTargetChange: (index: number) => void;
  onCommit: (from: number, to: number) => void;
  renderItem: (args: SortableRenderArgs) => ReactNode;
  onLayout: (event: LayoutChangeEvent) => void;
}

function SortableRow({
  id,
  index,
  gap,
  heights,
  disabled,
  isActive,
  isDimmed,
  visualPosition,
  activeIndexShared,
  targetIndexShared,
  dragTranslate,
  onBegin,
  onTargetChange,
  onCommit,
  renderItem,
  onLayout,
}: SortableRowProps) {
  const startOffset = offsetFor(index, -1, -1, heights, gap);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        .onStart(() => {
          'worklet';
          activeIndexShared.value = index;
          targetIndexShared.value = index;
          dragTranslate.value = 0;
          runOnJS(onBegin)(id, index);
        })
        .onUpdate((event) => {
          'worklet';
          dragTranslate.value = event.translationY;

          // Target slot = how many other rows have their centre above ours.
          const centre = startOffset + event.translationY + heights[index] / 2;
          let above = 0;
          let y = 0;
          for (let i = 0; i < heights.length; i++) {
            const rowCentre = y + heights[i] / 2;
            y += heights[i] + gap;
            if (i === index) continue;
            if (rowCentre < centre) above++;
          }
          if (above !== targetIndexShared.value) {
            targetIndexShared.value = above;
            runOnJS(onTargetChange)(above);
          }
        })
        .onEnd(() => {
          'worklet';
          const to = targetIndexShared.value;
          activeIndexShared.value = -1;
          targetIndexShared.value = -1;
          dragTranslate.value = 0;
          runOnJS(onCommit)(index, to);
        })
        .onFinalize(() => {
          'worklet';
          if (activeIndexShared.value === index) {
            activeIndexShared.value = -1;
            targetIndexShared.value = -1;
            dragTranslate.value = 0;
            runOnJS(onCommit)(index, index);
          }
        }),
    [
      disabled,
      id,
      index,
      gap,
      heights,
      startOffset,
      activeIndexShared,
      targetIndexShared,
      dragTranslate,
      onBegin,
      onTargetChange,
      onCommit,
    ]
  );

  const animatedStyle = useAnimatedStyle(() => {
    const from = activeIndexShared.value;
    const to = targetIndexShared.value;

    if (from === index) {
      return {
        zIndex: 2,
        left: -FLIGHT_BLEED,
        right: -FLIGHT_BLEED,
        transform: [
          { translateY: startOffset + dragTranslate.value - 6 },
          { rotate: '-1.2deg' },
          { scale: 1.02 },
        ],
      };
    }

    return {
      zIndex: 1,
      left: 0,
      right: 0,
      transform: [{ translateY: withSpring(offsetFor(index, from, to, heights, gap), SPRING) }],
    };
  }, [index, startOffset, heights, gap]);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, animatedStyle]}>
        {renderItem({
          id,
          position: visualPosition,
          isDragging: isActive,
          isDimmed,
          onLayout,
        })}
      </Animated.View>
    </GestureDetector>
  );
}
```

- [ ] **Step 5: Typecheck and lint**

Run: `pnpm tsc && pnpm lint`
Expected: PASS. If Reanimated's `SharedValue` type is required for the
`{ value: number }` props, import `type SharedValue` from
`react-native-reanimated` and use it — do not use `any`.

- [ ] **Step 6: Verify the unit suite still passes**

Run: `pnpm test:unit`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/domain/lesson/screens/ordering/SortableCardList.tsx src/app/_layout.tsx jest.setup.js
git commit -m "feat(lesson): add drag-to-reorder sortable card list"
```

---

### Task 5: Rewrite OrderingScreen

**Files:**
- Create: `src/components/domain/lesson/screens/ordering/OrderingScreen.tsx`
- Create: `src/components/domain/lesson/screens/ordering/index.ts`
- Delete: `src/components/domain/lesson/screens/OrderingScreen.tsx`
- Modify: `src/components/domain/lesson/screens/index.ts:7`
- Modify: `src/components/domain/lesson/sheets/FeedbackSheet.tsx:5-30`
- Modify: `src/components/domain/lesson/retry/screenRenderers.tsx:102-115`
- Test: `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx:117-133`

**Interfaces:**
- Consumes: `shuffleOrdering`, `evaluateOrdering` (Task 2), `OrderingCard` (Task 3), `SortableCardList` (Task 4).
- Produces: `<OrderingScreen question phrases correctFeedback totalScreens currentScreen screenResults onComplete onClose retryIndicator />` — the prop list is unchanged except for the new optional `correctFeedback: string`.
- Produces: `FeedbackSheet` gains `showIcon?: boolean` (default `true`).

- [ ] **Step 1: Give FeedbackSheet an icon-less mode**

The ordering error sheet stacks one ✗ per note, so it has no single leading
icon. In `src/components/domain/lesson/sheets/FeedbackSheet.tsx`:

```tsx
interface FeedbackSheetProps {
  type: 'success' | 'error';
  children: ReactNode;
  onContinue: () => void;
  testID?: string;
  /** Hide the single leading icon when the content carries its own icons. */
  showIcon?: boolean;
}

export function FeedbackSheet({
  type,
  children,
  onContinue,
  testID,
  showIcon = true,
}: FeedbackSheetProps) {
```

and in the content row:

```tsx
      <XStack gap="$3" alignItems="flex-start" marginBottom="$4">
        {showIcon &&
          (type === 'success' ? (
            <Check size={20} color={iconColor} strokeWidth={2.5} />
          ) : (
            <X size={20} color={iconColor} strokeWidth={2.5} />
          ))}
        <Stack flex={1} data-testid={`feedback-message-${type}`}>
          {children}
        </Stack>
      </XStack>
```

- [ ] **Step 2: Update the markdown test to target the new UI**

In `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx`,
replace the `OrderingScreen renders markdown in a word-bank phrase` test with:

```tsx
  it('OrderingScreen renders markdown in a step card', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <OrderingScreen
          question="order these"
          phrases={[
            { id: 'p1', text: 'a **strong** phrase', correctOrder: 1 },
            { id: 'p2', text: 'second', correctOrder: 2 },
          ]}
          totalScreens={3}
          currentScreen={1}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('strong')).toBeTruthy();
    expect(queryByText('a **strong** phrase')).toBeNull();
    expect(getByText('Drag the steps into the right order')).toBeTruthy();
  });
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm test:unit -- screens-markdown`
Expected: FAIL — the hint text does not exist yet.

- [ ] **Step 4: Write the new screen**

Create `src/components/domain/lesson/screens/ordering/OrderingScreen.tsx`:

```tsx
import { useMemo, useState } from 'react';
import { ArrowUp, X } from '@tamagui/lucide-icons';
import { Button, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import type { OrderingPhrase } from '@/types/screen-content';
import { LessonProgressHeader } from '../../LessonProgressHeader';
import { FeedbackSheet } from '../../sheets';
import { OrderingCard, type OrderingCardState } from './OrderingCard';
import { SortableCardList } from './SortableCardList';
import { evaluateOrdering, shuffleOrdering, type OrderingEvaluation } from './orderingLogic';

interface OrderingScreenProps {
  question: string;
  phrases: OrderingPhrase[];
  /** Completion line shown when the sequence is right. Optional. */
  correctFeedback?: string;
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  onComplete: (isCorrect: boolean) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

export function OrderingScreen({
  question,
  phrases,
  correctFeedback,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: OrderingScreenProps) {
  // Shuffled once per mount; never the correct order.
  const [order, setOrder] = useState<string[]>(() => shuffleOrdering(phrases));
  const [result, setResult] = useState<OrderingEvaluation | null>(null);

  const byId = useMemo(() => new Map(phrases.map((p) => [p.id, p])), [phrases]);
  const resolved = result !== null;

  const handleCheck = () => {
    setResult(evaluateOrdering(phrases, order));
  };

  return (
    <Stack flex={1} backgroundColor="$background" position="relative">
      <Stack flex={1} padding="$5" paddingTop="$8" paddingBottom={resolved ? 0 : '$5'}>
        <LessonProgressHeader
          totalScreens={totalScreens}
          currentScreen={currentScreen}
          screenResults={screenResults}
          onClose={onClose}
        />

        {retryIndicator}

        <Stack marginBottom="$3" paddingHorizontal="$2">
          <Markdown
            variant="inline"
            testID="ordering-question"
            fontFamily="$heading"
            fontSize={20}
            fontWeight="500"
            lineHeight={28}
            color="$textPrimary">
            {question}
          </Markdown>
        </Stack>

        <YStack flex={1} paddingHorizontal="$2">
          {/* Kept mounted once resolved so the cards don't jump when the sheet arrives. */}
          <XStack
            alignItems="center"
            gap="$2"
            marginBottom="$5"
            opacity={resolved ? 0 : 1}
            data-testid="ordering-hint">
            <ArrowUp size={14} color="$textTertiary" />
            <Text fontSize={13} color="$textTertiary" fontFamily="$body">
              Drag the steps into the right order
            </Text>
          </XStack>

          <SortableCardList
            order={order}
            onReorder={setOrder}
            disabled={resolved}
            renderItem={({ id, position, isDragging, isDimmed, onLayout }) => {
              const mark = result?.marks[id];
              const state: OrderingCardState = mark
                ? mark
                : isDragging
                  ? 'dragging'
                  : isDimmed
                    ? 'dimmed'
                    : 'idle';
              return (
                <OrderingCard
                  text={byId.get(id)?.text ?? ''}
                  position={position}
                  state={state}
                  onLayout={onLayout}
                  testID={`ordering-card-${id}`}
                />
              );
            }}
          />
        </YStack>

        {!resolved && (
          <Stack paddingTop="$4">
            <Button
              backgroundColor="$primary"
              color="white"
              fontSize={15}
              fontWeight="600"
              fontFamily="$body"
              paddingVertical="$4"
              borderRadius="$3"
              onPress={handleCheck}
              cursor="pointer"
              hoverStyle={{ backgroundColor: '$primaryDark' }}
              pressStyle={{ backgroundColor: '$primaryDark' }}
              accessibilityLabel="Check the order"
              data-testid="ordering-check-button">
              Check
            </Button>
          </Stack>
        )}
      </Stack>

      {result && (
        <FeedbackSheet
          type={result.isCorrect ? 'success' : 'error'}
          showIcon={result.isCorrect || result.notes.length === 0}
          onContinue={() => onComplete(result.isCorrect)}
          testID="ordering-feedback">
          {result.isCorrect ? (
            correctFeedback ? (
              <Markdown
                variant="block"
                fontSize={14}
                lineHeight={21}
                color="$successDark"
                fontFamily="$body">
                {correctFeedback}
              </Markdown>
            ) : (
              <Text
                fontSize={17}
                fontWeight="600"
                color="$successDark"
                fontFamily="$body"
                data-testid="ordering-verdict">
                Correct
              </Text>
            )
          ) : result.notes.length > 0 ? (
            <YStack gap="$3">
              {result.notes.map((note, index) => (
                <XStack key={index} gap="$3" alignItems="flex-start" data-testid={`ordering-note-${index}`}>
                  <X size={20} color="$accentDark" strokeWidth={2.5} />
                  <Markdown
                    variant="inline"
                    flex={1}
                    fontSize={14}
                    lineHeight={21}
                    color="$accentDark"
                    fontFamily="$body">
                    {note}
                  </Markdown>
                </XStack>
              ))}
            </YStack>
          ) : (
            <Text
              fontSize={17}
              fontWeight="600"
              color="$accentDark"
              fontFamily="$body"
              data-testid="ordering-verdict">
              Not quite
            </Text>
          )}
        </FeedbackSheet>
      )}
    </Stack>
  );
}
```

Create `src/components/domain/lesson/screens/ordering/index.ts`:

```ts
export { OrderingScreen } from './OrderingScreen';
export { OrderingCard, OrderingSlot, type OrderingCardState } from './OrderingCard';
export { SortableCardList } from './SortableCardList';
export { evaluateOrdering, shuffleOrdering, type OrderingEvaluation } from './orderingLogic';
```

- [ ] **Step 5: Delete the old screen and repoint the exports**

```bash
git rm src/components/domain/lesson/screens/OrderingScreen.tsx
```

In `src/components/domain/lesson/screens/index.ts`, change line 7 to:

```ts
export { OrderingScreen } from './ordering';
```

In `src/components/domain/lesson/screens/__tests__/screens-markdown.test.tsx`,
update the import to `import { OrderingScreen } from '../ordering';`.

- [ ] **Step 6: Pass the new content field through the renderer**

In `src/components/domain/lesson/retry/screenRenderers.tsx`, in the `ordering`
case, add the prop:

```tsx
            correctFeedback={orderingContent.correctFeedback}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `pnpm test:unit && pnpm tsc && pnpm lint`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A src/components/domain/lesson
git commit -m "feat(lesson): rebuild the ordering screen as a drag-to-order card stack"
```

---

### Task 6: Manual test route

**Files:**
- Create: `src/app/ordering-test.tsx`

**Interfaces:**
- Consumes: `OrderingScreen` (Task 5).
- Produces: route `/ordering-test`, used by Task 7's e2e spec.

- [ ] **Step 1: Write the route**

Create `src/app/ordering-test.tsx`:

```tsx
import { useState } from 'react';
import { Stack as Screen } from 'expo-router';
import { OrderingScreen } from '@/components/domain/lesson/screens';
import type { OrderingPhrase } from '@/types/screen-content';

/**
 * Hidden manual-test route for the ordering exercise (`/ordering-test`), in the
 * spirit of `/email-login`: no navigation entry point, reachable by URL. It
 * carries a fully authored 5-item exercise — an error piece on every item from
 * the second onward, plus a completion line — so every feedback state can be
 * exercised without seeded content. Also the fixture for
 * `e2e/tests/lesson-ordering.spec.ts`.
 */
const PHRASES: OrderingPhrase[] = [
  { id: 'p1', text: 'Notice your chest tightening', correctOrder: 1 },
  {
    id: 'p2',
    text: 'Say out loud that you need twenty minutes',
    correctOrder: 2,
    feedback: 'Name the break before you take it.',
  },
  {
    id: 'p3',
    text: 'Leave the room you were arguing in',
    correctOrder: 3,
    feedback: "You can't settle where the argument still is.",
  },
  {
    id: 'p4',
    text: "Do something that isn't the argument",
    correctOrder: 4,
    feedback: "Rehearsing the fight isn't a break.",
  },
  {
    id: 'p5',
    text: 'Come back at the time you named',
    correctOrder: 5,
    feedback: 'Coming back means having left first.',
  },
];

const CORRECT_FEEDBACK =
  'The naming and the returning are what keep a break from reading as walking out.';

export default function OrderingTestScreen() {
  // Remounting resets the shuffle so the screen can be replayed.
  const [round, setRound] = useState(0);

  return (
    <>
      <Screen.Screen options={{ headerShown: false }} />
      <OrderingScreen
        key={round}
        question="Put a self-soothing break in order:"
        phrases={PHRASES}
        correctFeedback={CORRECT_FEEDBACK}
        totalScreens={1}
        currentScreen={1}
        onComplete={() => setRound((r) => r + 1)}
      />
    </>
  );
}
```

If `Stack.Screen` is unnecessary because the root layout already hides headers,
drop the `Screen` import and return `<OrderingScreen … />` directly — verify by
running the app, do not leave dead code.

- [ ] **Step 2: Run the app and drive it by hand**

Run: `pnpm start`, open `http://localhost:8081/ordering-test`.

Verify against `docs/design/design-lesson.html`:
1. Five cards, shuffled, numerals 1–5 on the trailing edge.
2. Dragging a card lifts it, dims the others, opens a dashed slot that carries the numeral, and renumbers as the slot moves.
3. Dropping commits the order and renumbers everything.
4. Check on the correct order → success sheet with the completion line.
5. Check on a wrong order → ✓/✗ per card by absolute position, one note per fired piece, no correct order printed.
6. `1,2,4,5,3` fires exactly one note ("Rehearsing the fight isn't a break.") while three cards show ✗.
7. Continue resets the screen.

- [ ] **Step 3: Commit**

```bash
git add src/app/ordering-test.tsx
git commit -m "feat(lesson): add hidden /ordering-test route for manual ordering QA"
```

---

### Task 7: E2E coverage

**Files:**
- Create: `e2e/tests/lesson-ordering.spec.ts`

**Interfaces:**
- Consumes: `/ordering-test` (Task 6) and the test ids `ordering-card-<id>`, `ordering-check-button`, `ordering-feedback`, `ordering-note-<n>`, `ordering-verdict`, `feedback-continue-button`.

- [ ] **Step 1: Write the spec**

Create `e2e/tests/lesson-ordering.spec.ts`:

```ts
import { expect, test, type Page } from '@playwright/test';

// The /ordering-test fixture route: five steps of a self-soothing break, fully
// authored (an error piece on every item from the second onward, plus a
// completion line). Ids are p1..p5 in correct order.
const CORRECT = ['p1', 'p2', 'p3', 'p4', 'p5'];

async function currentOrder(page: Page): Promise<string[]> {
  const cards = page.locator('[data-testid^="ordering-card-"]');
  const boxes: { id: string; y: number }[] = [];
  for (const card of await cards.all()) {
    const id = (await card.getAttribute('data-testid'))!.replace('ordering-card-', '');
    const box = (await card.boundingBox())!;
    boxes.push({ id, y: box.y });
  }
  return boxes.sort((a, b) => a.y - b.y).map((b) => b.id);
}

/** Drag `id` so its centre lands on the current centre of `targetId`. */
async function dragOnto(page: Page, id: string, targetId: string) {
  const source = (await page.getByTestId(`ordering-card-${id}`).boundingBox())!;
  const target = (await page.getByTestId(`ordering-card-${targetId}`).boundingBox())!;

  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  // Stepped moves: Gesture Handler needs several move events to activate the pan.
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2 + 5, {
    steps: 5,
  });
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(400); // settle the spring
}

/** Drag cards until the on-screen order matches `wanted`. */
async function arrange(page: Page, wanted: string[]) {
  for (let slot = 0; slot < wanted.length; slot++) {
    const order = await currentOrder(page);
    const id = wanted[slot];
    if (order[slot] === id) continue;
    await dragOnto(page, id, order[slot]);
    expect((await currentOrder(page))[slot]).toBe(id);
  }
}

test.describe('Ordering exercise', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ordering-test');
    await expect(page.getByTestId('ordering-card-p1')).toBeVisible({ timeout: 10000 });
  });

  test('starts shuffled, never in the correct order', async ({ page }) => {
    expect(await currentOrder(page)).not.toEqual(CORRECT);
    await expect(page.getByText('Drag the steps into the right order')).toBeVisible();
  });

  test('drag reorders the stack', async ({ page }) => {
    const before = await currentOrder(page);
    await dragOnto(page, before[3], before[0]);
    const after = await currentOrder(page);
    expect(after).not.toEqual(before);
    expect(after[0]).toBe(before[3]);
    expect([...after].sort()).toEqual([...before].sort());
  });

  test('correct order shows the completion line', async ({ page }) => {
    await arrange(page, CORRECT);
    await page.getByTestId('ordering-check-button').click();

    await expect(page.getByTestId('ordering-feedback')).toBeVisible();
    await expect(
      page.getByText('The naming and the returning are what keep a break from reading as walking out.')
    ).toBeVisible();
    await expect(page.getByTestId('ordering-note-0')).toHaveCount(0);
  });

  test('a wrong order shows only the fired notes, never the correct order', async ({ page }) => {
    // 1,2,4,5,3 flips exactly one seam: p4 sits before p3.
    await arrange(page, ['p1', 'p2', 'p4', 'p5', 'p3']);
    await page.getByTestId('ordering-check-button').click();

    await expect(page.getByTestId('ordering-feedback')).toBeVisible();
    await expect(page.getByTestId('ordering-note-0')).toContainText(
      "Rehearsing the fight isn't a break."
    );
    await expect(page.getByTestId('ordering-note-1')).toHaveCount(0);
    // The correct-order dump is gone for good.
    await expect(page.getByText('The correct order is:')).toHaveCount(0);
  });
});
```

- [ ] **Step 2: Build and run the spec**

Run: `pnpm exec expo export --platform web && pnpm test -- lesson-ordering`
Expected: 4 passing tests. If the pan never activates, increase the number of
intermediate `mouse.move` steps before diagnosing the component — Gesture
Handler on web needs movement events, not a single jump.

- [ ] **Step 3: Run the full e2e suite for regressions**

Run: `pnpm test`
Expected: no new failures versus `main` (record any pre-existing failures in the commit message rather than "fixing" unrelated specs).

- [ ] **Step 4: Commit**

```bash
git add e2e/tests/lesson-ordering.spec.ts
git commit -m "test(e2e): cover the ordering exercise drag, correct and incorrect paths"
```

---

### Task 8: Content repo — carry ordering feedback through the converter

Separate checkout at `/Users/bogdan/eql/content`; commit there separately.

**Files:**
- Modify: `/Users/bogdan/eql/content/instructions/publish/authoring.md` (§5 of "Anchor / review / recap lessons")
- Modify: `/Users/bogdan/eql/content/instructions/publish/assets/validate-screens.mjs`
- Modify: `/Users/bogdan/eql/content/instructions/quiz/ordering.md` ("App support pending" block)

- [ ] **Step 1: Update the conversion rule**

In `authoring.md`, replace item 5 ("Ordering blocks: … Feedback lines are dropped (no field for them).") with:

```markdown
5. Ordering blocks: items map to `{ "id": "p1", "text": "...", "correctOrder": <position> }`
   with `correctOrder` 1..N as authored. The `**Feedback**` list maps by item number:
   `- (n) <line>` becomes that phrase's `feedback` (its error piece), and
   `- (complete) <line>` becomes the screen's `correctFeedback`. Item 1 never carries a
   piece — if the source has one, that is an authoring error; report it rather than
   emitting it. Both fields are optional: omit them when the source has none.
```

- [ ] **Step 2: Mirror the ui2 validator**

In `validate-screens.mjs`, find the `ordering` branch (it mirrors
`gen-lesson-sql.mjs`) and add, after the `correctOrder` check, the same rules
committed in Task 1:

```js
      if (c.correctFeedback !== undefined && !nonEmptyString(c.correctFeedback))
        errors.push(`${at}: ordering.correctFeedback, when present, must be non-empty`)
      ph.forEach((p) => {
        if (p.feedback === undefined) return
        if (!nonEmptyString(p.feedback))
          errors.push(`${at}: phrase ${p.id ?? '?'}: feedback, when present, must be non-empty`)
        if (p.correctOrder === 1)
          errors.push(`${at}: phrase ${p.id ?? '?'}: correctOrder 1 carries no error piece`)
      })
```

Match the file's existing helper names and formatting (it may call
`nonEmptyString` something else — read before editing).

- [ ] **Step 3: Retire the "App support pending" banner**

In `quiz/ordering.md`, delete the blockquote beginning "**App support pending.**"
and replace it with:

```markdown
> **Supported end to end.** The completion line and the per-item error pieces are
> carried by the converter (`publish/authoring.md` §5) and rendered by the app: the
> completion line on a correct sequence, and each fired piece — and nothing else —
> on a wrong one. The app never prints the correct order.
```

- [ ] **Step 4: Verify**

Run (from `/Users/bogdan/eql/content`): the repo's own validator against an
existing published lesson, e.g.
`node instructions/publish/assets/validate-screens.mjs <a published screens JSON>`
(check `--help`/the file header for the exact invocation).
Expected: unchanged results — no new errors on existing content.

- [ ] **Step 5: Commit (in the content repo)**

```bash
git -C /Users/bogdan/eql/content add instructions/publish/authoring.md instructions/publish/assets/validate-screens.mjs instructions/quiz/ordering.md
git -C /Users/bogdan/eql/content commit -m "feat(publish): carry ordering feedback lines into the screens JSON"
```

---

### Task 9: Docs and final verification

**Files:**
- Modify: `src/components/domain/lesson/README.md:13,47`
- Modify: `docs/specs/INDEX.md` (Plans table)

- [ ] **Step 1: Update the lesson component README**

In `src/components/domain/lesson/README.md`, replace the `OrderingScreen.tsx`
tree line with the new folder, and extend the `ordering` bullet:

```
│   ├── ordering/               # Drag-to-order card stack
│   │   ├── OrderingScreen.tsx  # Screen composition + feedback
│   │   ├── SortableCardList.tsx# Drag gesture + row animation
│   │   ├── OrderingCard.tsx    # Card + drop-slot visuals
│   │   └── orderingLogic.ts    # Shuffle + evaluation (pure)
```

```
- `ordering` - Drag steps into the correct order; ✓/✗ per card by position,
  feedback is one authored note per flipped seam (never the correct order)
```

- [ ] **Step 2: Index the plan (it is now implemented)**

Add a row to the Plans table in `docs/specs/INDEX.md` following the existing
format, pointing at this plan and linking the design doc
(`2026-08-04-ordering-exercise-redesign-design.md`). Match the column layout of
the neighbouring rows exactly.

- [ ] **Step 3: Full verification**

Run, and paste real output into the final report:

```bash
pnpm tsc && pnpm lint && pnpm test:unit && pnpm test:seeding
```

Then:

```bash
pnpm exec expo export --platform web && pnpm test
```

Expected: all green (or only pre-existing failures, named explicitly).

- [ ] **Step 4: Commit**

```bash
git add src/components/domain/lesson/README.md docs/specs/INDEX.md
git commit -m "docs: document the ordering exercise redesign"
```

---

## Implementation Notes (what actually shipped)

The plan's `SortableCardList` sketch did not survive contact with RN Web. What
landed differs in four ways, each found by driving the real screen:

1. **Rows stay in normal flow.** Absolutely positioning them off cumulative
   offsets meant one bad first measurement (the app's first paint reports a
   collapsed 38px-wide layout) froze a broken stack. Flexbox now owns the
   layout; a drag only adds transforms, so the list is correct whatever the
   measurements say.
2. **One pan on the list, not one per row.** Per-row gestures get stolen by
   whichever row slides under the pointer mid-drag, cutting the drag short. The
   grabbed row is resolved from the touch's `y`.
3. **Two animated layers per row.** A worklet re-runs when any shared value it
   closes over changes, restarting `withSpring` from the current value — a shift
   spring that also read `dragTranslate` never settled. The outer layer owns the
   shift spring, the inner the per-frame drag offset.
4. **Drop target resolved on the JS thread from the final translation**, plus
   `.minDistance(0)` (the default threshold makes `translationY` miss the first
   stretch of movement, so drops land a slot short) and a 4px tie tolerance
   (measured heights are rounded — a 50.5px row reports 51 — and the error
   compounds across derived row tops).

`onLayout` measures a plain wrapper, not the Tamagui card, whose own `onLayout`
reports the flattened node's box (38×590). Only heights are stored: RN Web's
`layout.y` is relative to the nearest positioned ancestor and its `onLayout`
fires on size changes only, so offsets go stale as soon as a reorder moves a row.

Two more deviations: `/ordering-test` is exempted from `AuthGuard` (Task 6), and
`FeedbackSheet` gained `showIcon` as planned but the note rows also needed
`testID` alongside `data-testid` for the ids to reach the DOM.

## Self-Review Notes

- **Spec coverage:** design §Architecture → Tasks 2–5; §Visual Spec → Tasks 3–5; §Data Model → Task 1; §Test Route → Task 6; §Testing → Tasks 1, 2, 3, 5, 7; §Cross-Repo Work → Tasks 1, 8, 9.
- **Deliberately deferred:** re-authoring/re-publishing lesson markdown so seeds carry ordering feedback (content-repo work, tracked in the design doc as a follow-up).
- **Type consistency:** `OrderingEvaluation.marks` is `Record<string, 'right' | 'wrong'>` in Tasks 2 and 5; `OrderingCardState` extends those two literals with `'idle' | 'dragging' | 'dimmed'` in Tasks 3–5; `SortableRenderArgs` fields (`id`, `position`, `isDragging`, `isDimmed`, `onLayout`) are identical in Tasks 4 and 5.
