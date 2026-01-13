import { useState } from 'react';
import { Pressable } from 'react-native';
import { Button, Card, Text, XStack, YStack } from 'tamagui';
import { Play } from '@tamagui/lucide-icons';
import { StatusDots } from './StatusDots';
import { LessonItem } from './LessonItem';
import type { Topic, TopicStatus } from './mockData';

/**
 * @deprecated Use TopicCard instead. This component is kept for backward compatibility.
 */
interface LessonCardMockProps {
  lesson: Topic;
  testID?: string;
}

const statusLabels: Record<TopicStatus, string> = {
  completed: 'Completed',
  active: 'Up Next',
  locked: 'Locked',
};

const tagColors: Record<TopicStatus, string> = {
  completed: '$successDark',
  active: '$primary',
  locked: '$textTertiary',
};

const borderColors: Record<TopicStatus, string> = {
  completed: '$success',
  active: '$primary',
  locked: '$border',
};

const titleColors: Record<TopicStatus, string> = {
  completed: '$color',
  active: '$primary',
  locked: '$color',
};

/**
 * @deprecated Use TopicCard instead. This component is kept for backward compatibility.
 * LessonCardMock - Expandable topic card with dots and lessons
 * - Active cards are always expanded and don't show the top row
 * - Other cards expand/collapse when the top section (title/description) is clicked
 * - Clicking on lessons does not collapse the card
 */
export function LessonCardMock({ lesson, testID }: LessonCardMockProps) {
  const topic = lesson; // Alias for clarity - lesson prop is actually a Topic
  const canExpand = topic.status !== 'locked';
  const isActive = topic.status === 'active';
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

  const lessonStatuses = topic.lessons.map((l) => l.status);

  return (
    <Card
      backgroundColor="$surface"
      borderRadius={12}
      padding="$4"
      borderLeftWidth={3}
      borderLeftColor={borderColors[topic.status]}
      borderTopWidth={1}
      borderRightWidth={1}
      borderBottomWidth={1}
      borderTopColor="$borderLight"
      borderRightColor="$borderLight"
      borderBottomColor="$borderLight"
      opacity={topic.status === 'completed' ? 0.8 : 1}
      testID={testID}
      data-testid={testID}
      data-status={topic.status}
      data-expanded={showExpandedContent ? 'true' : 'false'}>
      <YStack>
        {/* Pressable top section for expand/collapse */}
        <Pressable
          onPress={handlePress}
          disabled={!canExpand || isActive}
          accessibilityRole={canExpand && !isActive ? 'button' : undefined}
          accessibilityLabel={
            canExpand && !isActive
              ? `${isExpanded ? 'Collapse' : 'Expand'} topic ${topic.title}`
              : undefined
          }
          style={({ pressed }) => ({
            opacity: pressed && canExpand && !isActive ? (topic.status === 'completed' ? 0.75 : 0.95) : 1,
            textAlign: 'left',
          })}>
          {/* Top row: tag + dots - hidden for active cards, animates out when expanded */}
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
                color={tagColors[topic.status]}>
                {statusLabels[topic.status]}
              </Text>
              <StatusDots statuses={lessonStatuses} />
            </XStack>
          )}

          {/* Title */}
          <Text
            fontFamily="$heading"
            fontSize={15}
            fontWeight="600"
            color={titleColors[topic.status]}
            marginBottom={4}>
            {topic.title}
          </Text>

          {/* Description */}
          <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={18}>
            {topic.description}
          </Text>
        </Pressable>

        {/* Expanded content - animates in when expanded */}
        {canExpand && (
          <YStack
            animation="quicker"
            maxHeight={showExpandedContent ? 500 : 0}
            marginTop={showExpandedContent ? 12 : 0}
            paddingTop={showExpandedContent ? 12 : 0}
            borderTopWidth={showExpandedContent ? 1 : 0}
            borderTopColor="$borderLight"
            overflow="hidden"
            pointerEvents={showExpandedContent ? 'auto' : 'none'}>
            {/* Lesson list */}
            <YStack gap={4}>
              {topic.lessons.map((lessonItem) => (
                <LessonItem
                  key={lessonItem.id}
                  label={lessonItem.label}
                  status={lessonItem.status}
                  testID={`lesson-${lessonItem.id}`}
                />
              ))}
            </YStack>

            {/* Continue button - only for active topics */}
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
