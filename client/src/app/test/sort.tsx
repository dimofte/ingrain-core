import { useState } from 'react';
import { OrderingScreen } from '@/components/domain/lesson/screens';
import type { OrderingPhrase } from '@/types/screen-content';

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

export default function SortTestScreen() {
  // Remounting resets the shuffle so the screen can be replayed.
  const [round, setRound] = useState(0);

  return (
    <OrderingScreen
      key={round}
      question="Put a self-soothing break in order:"
      phrases={PHRASES}
      correctFeedback={CORRECT_FEEDBACK}
      totalScreens={1}
      currentScreen={1}
      onComplete={() => setRound((r) => r + 1)}
    />
  );
}
