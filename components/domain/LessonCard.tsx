import { Button, Card, Paragraph, Text, YStack } from 'tamagui';
import type { LessonWithStatus, LessonStatus } from '@/types/lesson';

interface LessonCardProps {
  lesson: LessonWithStatus;
  isExpanded: boolean;
  onExpand: () => void;
  onNavigate: () => void;
  testID?: string;
}

const statusCopy: Record<LessonStatus, string> = {
  completed: 'Completed',
  'up-next': 'Up Next',
  locked: 'Locked',
};

const statusBorderColor: Record<LessonStatus, string> = {
  completed: '$success',
  'up-next': '$primary',
  locked: '$border',
};

const statusTextColor: Record<LessonStatus, string> = {
  completed: '$success',
  'up-next': '$primary',
  locked: '$textTertiary',
};

export function LessonCard({ lesson, isExpanded, onExpand, onNavigate, testID }: LessonCardProps) {
  const canExpand = lesson.status !== 'locked';
  const label = statusCopy[lesson.status];
  const actionLabel = lesson.status === 'completed' ? 'Review' : 'Start';
  const showAction = isExpanded && canExpand;

  // Title is coral for up-next, black for others
  const titleColor = lesson.status === 'up-next' ? '$primary' : '$color';

  // Completed cards have reduced opacity per design
  const cardOpacity = lesson.status === 'completed' ? 0.8 : 1;
  // Action button color varies by status
  const actionButtonColor = lesson.status === 'completed' ? '$success' : '$primary';

  return (
    <Card
      backgroundColor="$surface"
      borderRadius={12}
      padding="$4"
      borderLeftWidth={4}
      borderLeftColor={statusBorderColor[lesson.status]}
      borderTopWidth={1}
      borderRightWidth={1}
      borderBottomWidth={1}
      borderTopColor="$borderLight"
      borderRightColor="$borderLight"
      borderBottomColor="$borderLight"
      opacity={cardOpacity}
      animation="quick"
      pressStyle={canExpand ? { opacity: 0.95 * cardOpacity } : undefined}
      onPress={canExpand ? onExpand : undefined}
      accessibilityRole={canExpand ? 'button' : undefined}
      accessibilityLabel={canExpand ? `Open lesson ${lesson.name}` : undefined}
      testID={testID}
      data-testid={testID}
      data-status={lesson.status}
      data-expanded={isExpanded ? 'true' : 'false'}>
      <YStack>
        {/* Status Label - 0.6rem per design, Inter font, animates out on expand using maxHeight */}
        <YStack
          animation="quicker"
          opacity={showAction ? 0 : 1}
          maxHeight={showAction ? 0 : 16}
          marginBottom={showAction ? 0 : '$2'}
          overflow="hidden">
          <Text
            fontSize={10}
            fontWeight="700"
            fontFamily={'Inter_600SemiBold' as any}
            letterSpacing={0.5}
            textTransform="uppercase"
            color={statusTextColor[lesson.status]}
            testID={`lesson-status-${lesson.id}`}
            data-testid={`lesson-status-${lesson.id}`}>
            {label}
          </Text>
        </YStack>

        {/* Title - text-base (15px) per design, Newsreader font */}
        <Text
          color={titleColor}
          fontSize={15}
          fontWeight="600"
          fontFamily="$heading"
          marginBottom="$2">
          {lesson.name}
        </Text>

        {/* Description - text-sm (13px) per design, 0.85 opacity for lighter appearance */}
        {lesson.description ? (
          <Paragraph color="$textMuted" fontSize={13} lineHeight={18} opacity={0.85}>
            {lesson.description}
          </Paragraph>
        ) : null}

        {/* Action Button (revealed on expand) - Ghost style per design, uses maxHeight for smooth animation */}
        {canExpand ? (
          <YStack
            animation="quicker"
            opacity={showAction ? 1 : 0}
            maxHeight={showAction ? 50 : 0}
            marginTop={showAction ? '$3' : 0}
            overflow="hidden"
            pointerEvents={showAction ? 'auto' : 'none'}
            alignItems="center">
            <Button
              unstyled
              backgroundColor="transparent"
              borderWidth={0}
              paddingHorizontal="$3"
              paddingVertical="$2"
              onPress={onNavigate}
              pressStyle={{ opacity: 0.7 }}
              accessibilityLabel={`${lesson.status === 'completed' ? 'Review' : 'Start'} lesson ${lesson.name}`}
              testID={`${lesson.status === 'completed' ? 'lesson-review-button' : 'lesson-start-button'}-${lesson.id}`}
              data-testid={`${lesson.status === 'completed' ? 'lesson-review-button' : 'lesson-start-button'}-${lesson.id}`}>
              <Text
                color={actionButtonColor}
                fontSize={13}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                fontFamily={'Inter_600SemiBold' as any}>
                {actionLabel}
              </Text>
            </Button>
          </YStack>
        ) : null}
      </YStack>
    </Card>
  );
}
