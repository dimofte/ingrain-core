import { useState } from 'react';
import { Text, YStack } from 'tamagui';
import { MatchingScreen } from '@/components/domain/lesson/screens';
import type { MatchingPair } from '@/types/screen-content';

/**
 * Hidden manual-test route for the matching exercise (`/test/match`): no navigation entry point, reachable by URL. Four
 * pairs whose card text runs from one word to fourteen, on both sides of the
 * gutter, so row heights, wrapping, and the right-aligned left column can all be
 * judged by eye. Also the fixture for `e2e/tests/lesson-matching.spec.ts`.
 *
 * Ids pair by number: l1↔r1 … l4↔r4.
 */
const PAIRS: MatchingPair[] = [
  {
    leftId: 'l1',
    leftText: 'Overwatering',
    rightId: 'r1',
    rightText: 'The roots get no air, so the leaves go limp although the soil is wet',
  },
  {
    leftId: 'l2',
    leftText: 'Turning the pot a little every time that you water the plant',
    rightId: 'r2',
    rightText: 'Balance',
  },
  {
    leftId: 'l3',
    leftText: 'Direct sun',
    rightId: 'r3',
    rightText: 'Thin leaves get pale, crisp patches on the window side',
  },
  {
    leftId: 'l4',
    leftText: 'Pushing a finger into the soil before you water',
    rightId: 'r4',
    rightText: 'Certainty',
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
        question="Match each habit with its result:"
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
