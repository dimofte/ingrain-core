import { XStack } from 'tamagui';
import { questDots } from '@/lib/utils/questDots';

interface QuestDotsProps {
  progress: number;
  target: number;
  testID?: string;
}

/**
 * Presentational dot track for a quest's current cycle (design §6, `.dp-track`).
 * Renders the pure `questDots` model: filled / outline (to-go) / next (keep-going) rings.
 * Wraps into rows of 6, capped at 18 dots.
 */
export function QuestDots({ progress, target, testID }: QuestDotsProps) {
  const dots = questDots({ progress, target });

  return (
    <XStack
      flexWrap="wrap"
      alignItems="center"
      gap={6}
      maxWidth={6 * 13 + 5 * 6 + 4}
      testID={testID}
      {...{ 'data-testid': testID }}>
      {dots.map((dot, i) => (
        <XStack
          key={i}
          width={13}
          height={13}
          borderRadius={999}
          borderWidth={1.5}
          backgroundColor={dot.kind === 'filled' ? '$success' : 'transparent'}
          borderColor={
            dot.kind === 'filled'
              ? '$success'
              : dot.kind === 'outline'
                ? '$successLight'
                : '$border'
          }
        />
      ))}
    </XStack>
  );
}
