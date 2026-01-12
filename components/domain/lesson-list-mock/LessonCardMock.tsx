import { useState } from 'react';
import { Pressable } from 'react-native';
import { Button, Card, Text, XStack, YStack } from 'tamagui';
import { Play } from '@tamagui/lucide-icons';
import { StatusDots } from './StatusDots';
import { SubLessonItem } from './SubLessonItem';
import type { Lesson, LessonStatus } from './mockData';

interface LessonCardMockProps {
  lesson: Lesson;
  testID?: string;
}

const statusLabels: Record<LessonStatus, string> = {
  completed: 'Completed',
  active: 'Up Next',
  locked: 'Locked',
};

const tagColors: Record<LessonStatus, string> = {
  completed: '$successDark',
  active: '$primary', // Changed from accent to primary (V)
  locked: '$textTertiary',
};

const borderColors: Record<LessonStatus, string> = {
  completed: '$success',
  active: '$primary', // Changed from accent to primary (V)
  locked: '$border',
};

const titleColors: Record<LessonStatus, string> = {
  completed: '$color',
  active: '$primary', // Changed from accent to primary (V)
  locked: '$color',
};

/**
 * LessonCardMock - Expandable lesson card with dots and sub-lessons
 * - Active cards are always expanded and don't show the top row
 * - Other cards expand/collapse when the top section (title/description) is clicked
 * - Clicking on sub-lessons does not collapse the card
 */
export function LessonCardMock({ lesson, testID }: LessonCardMockProps) {
  const canExpand = lesson.status !== 'locked';
  const isActive = lesson.status === 'active';
  const [isExpanded, setIsExpanded] = useState(false);

  // Active cards are always expanded and never show top row
  const showTopRow = !isActive && !isExpanded;
  const showExpandedContent = isActive || isExpanded;
  const showContinueButton = isActive;

  const handlePress = () => {
    // Active cards stay expanded, locked cards can't expand
    if (!isActive && canExpand) {
      setIsExpanded((prev) => !prev);
    }
  };

  const subLessonStatuses = lesson.subLessons.map((sl) => sl.status);

  return (
    <Card
      backgroundColor="$surface"
      borderRadius={12}
      padding="$4"
      borderLeftWidth={3}
      borderLeftColor={borderColors[lesson.status]}
      borderTopWidth={1}
      borderRightWidth={1}
      borderBottomWidth={1}
      borderTopColor="$borderLight"
      borderRightColor="$borderLight"
      borderBottomColor="$borderLight"
      opacity={lesson.status === 'completed' ? 0.8 : 1}
      testID={testID}
      data-testid={testID}
      data-status={lesson.status}
      data-expanded={showExpandedContent ? 'true' : 'false'}>
      <YStack>
        {/* Pressable top section for expand/collapse */}
        <Pressable
          onPress={handlePress}
          disabled={!canExpand || isActive}
          accessibilityRole={canExpand && !isActive ? 'button' : undefined}
          accessibilityLabel={
            canExpand && !isActive
              ? `${isExpanded ? 'Collapse' : 'Expand'} lesson ${lesson.title}`
              : undefined
          }
          style={({ pressed }) => ({
            opacity: pressed && canExpand && !isActive ? (lesson.status === 'completed' ? 0.75 : 0.95) : 1,
            textAlign: 'left',
          })}>
          {/* Top row: tag + dots - hidden for active cards, animates out when expanded (II: more spacing) */}
          {!isActive && (
            <XStack
              alignItems="center"
              justifyContent="space-between"
              marginBottom={showTopRow ? 8 : 0}
              animation="quickest"
              opacity={showTopRow ? 1 : 0}
              maxHeight={showTopRow ? 20 : 0}
              overflow="hidden">
              <Text
                fontFamily="$body"
                fontSize={10}
                fontWeight="700"
                letterSpacing={0.5}
                textTransform="uppercase"
                color={tagColors[lesson.status]}>
                {statusLabels[lesson.status]}
              </Text>
              <StatusDots statuses={subLessonStatuses} />
            </XStack>
          )}

          {/* Title */}
          <Text
            fontFamily="$heading"
            fontSize={15}
            fontWeight="600"
            color={titleColors[lesson.status]}
            marginBottom={4}>
            {lesson.title}
          </Text>

          {/* Description (I: font family) */}
          <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={18}>
            {lesson.description}
          </Text>
        </Pressable>

        {/* Expanded content - animates in when expanded */}
        {canExpand && (
          <YStack
            animation="quicker"
            // opacity={showExpandedContent ? 1 : 0}
            maxHeight={showExpandedContent ? 500 : 0}
            marginTop={showExpandedContent ? 12 : 0}
            paddingTop={showExpandedContent ? 12 : 0}
            borderTopWidth={showExpandedContent ? 1 : 0}
            borderTopColor="$borderLight"
            overflow="hidden"
            pointerEvents={showExpandedContent ? 'auto' : 'none'}>
            {/* Sub-lesson list */}
            <YStack gap={4}>
              {lesson.subLessons.map((subLesson) => (
                <SubLessonItem
                  key={subLesson.id}
                  label={subLesson.label}
                  status={subLesson.status}
                  testID={`sublesson-${subLesson.id}`}
                />
              ))}
            </YStack>

            {/* Continue button - only for active lessons */}
            {showContinueButton && (
              <YStack
                marginTop={12}
                paddingTop={12}
                borderTopWidth={1}
                borderTopColor="$borderLight">
                <Button
                  backgroundColor="$primary"
                  borderRadius={8}
                  paddingVertical={12}
                  paddingHorizontal={16}
                  pressStyle={{ opacity: 0.9 }}
                  accessibilityLabel="Continue lesson"
                  testID="continue-button"
                  data-testid="continue-button">
                  <XStack alignItems="center" justifyContent="center" gap={8}>
                    <Play size={16} color="white" strokeWidth={3} />
                    <Text fontFamily="$body" color="white" fontSize={13} fontWeight="600">
                      Continue
                    </Text>
                  </XStack>
                </Button>
              </YStack>
            )}
          </YStack>
        )}
      </YStack>
    </Card>
  );
}
