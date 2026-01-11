import { View, XStack } from 'tamagui';
import type { SubLessonStatus } from './mockData';

interface StatusDotsProps {
  statuses: SubLessonStatus[];
  testID?: string;
}

const dotColors: Record<SubLessonStatus, string> = {
  complete: '$success',
  current: '$primary',
  locked: '$border',
};

/**
 * StatusDots - Row of dots indicating sub-lesson completion status
 * Colors: green = complete, blue = current, grey = locked
 */
export function StatusDots({ statuses, testID }: StatusDotsProps) {
  return (
    <XStack gap={5} testID={testID} data-testid={testID}>
      {statuses.map((status, index) => (
        <View
          key={index}
          width={7}
          height={7}
          borderRadius={3.5}
          backgroundColor={dotColors[status]}
        />
      ))}
    </XStack>
  );
}
