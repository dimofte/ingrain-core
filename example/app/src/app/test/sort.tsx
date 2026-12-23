import { useState } from 'react';
import { OrderingScreen } from '@/components/domain/lesson/screens';
import type { OrderingPhrase } from '@/types/screen-content';

/**
 * Hidden manual-test route for the ordering exercise (`/test/sort`): no navigation entry point, reachable by URL. It
 * carries a fully authored 5-item exercise — an error piece on every item from
 * the second onward, plus a completion line — so every feedback state can be
 * exercised without seeded content. Also the fixture for
 * `e2e/tests/lesson-ordering.spec.ts`.
 */
const PHRASES: OrderingPhrase[] = [
  { id: 'p1', text: 'Water the plant the day before', correctOrder: 1 },
  {
    id: 'p2',
    text: 'Tip the plant out of its old pot',
    correctOrder: 2,
    feedback: 'Water first, so the root ball holds together.',
  },
  {
    id: 'p3',
    text: 'Loosen the outer roots with your fingers',
    correctOrder: 3,
    feedback: 'You can only reach the roots outside the pot.',
  },
  {
    id: 'p4',
    text: 'Set the plant in the new pot',
    correctOrder: 4,
    feedback: 'Loosen the roots before they go into new soil.',
  },
  {
    id: 'p5',
    text: 'Fill the gaps with fresh soil',
    correctOrder: 5,
    feedback: 'The soil goes around the plant, so the plant goes in first.',
  },
];

const CORRECT_FEEDBACK = 'Moist, loose roots grow into the new soil within a few weeks.';

export default function SortTestScreen() {
  // Remounting resets the shuffle so the screen can be replayed.
  const [round, setRound] = useState(0);

  return (
    <OrderingScreen
      key={round}
      question="Put the steps of repotting in order:"
      phrases={PHRASES}
      correctFeedback={CORRECT_FEEDBACK}
      totalScreens={1}
      currentScreen={1}
      onComplete={() => setRound((r) => r + 1)}
    />
  );
}
