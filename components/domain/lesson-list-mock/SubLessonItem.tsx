import { Text, View, XStack } from 'tamagui';
import { RotateCcw, Play, Lock } from '@tamagui/lucide-icons';
import type { LessonStatus } from './mockData';

/**
 * @deprecated Use LessonItem instead. This component is kept for backward compatibility.
 */
interface SubLessonItemProps {
  label: string;
  status: LessonStatus;
  testID?: string;
}

const labelColors: Record<LessonStatus, string> = {
  complete: '$successDark',
  current: '$primaryDark',
  locked: '$textTertiary',
};

const iconColors: Record<LessonStatus, string> = {
  complete: '$success',
  current: '$primary',
  locked: '$textTertiary',
};

/**
 * SubLessonItem - Individual practice sub-lesson row with status icon
 * Icons: replay for complete, play for current, lock for locked
 */
export function SubLessonItem({ label, status, testID }: SubLessonItemProps) {
  const renderIcon = () => {
    const color = iconColors[status];
    const size = 16;
    const strokeWidth = 3;

    switch (status) {
      case 'complete':
        return <RotateCcw size={size} color={color} strokeWidth={strokeWidth} />;
      case 'current':
        return <Play size={size} color={color} strokeWidth={strokeWidth} />;
      case 'locked':
        return <Lock size={size} color={color} strokeWidth={strokeWidth} />;
    }
  };

  return (
    <XStack
      alignItems="center"
      gap="$3"
      paddingVertical="$2"
      paddingHorizontal="$2"
      marginHorizontal={-8}
      borderRadius={6}
      testID={testID}
      data-testid={testID}>
      <Text
        fontFamily="$body"
        flex={1}
        fontSize={13}
        color={labelColors[status]}
        fontWeight={status === 'current' ? '600' : '400'}>
        {label}
      </Text>
      <View width={20} height={20} alignItems="center" justifyContent="center" flexShrink={0}>
        {renderIcon()}
      </View>
    </XStack>
  );
}
