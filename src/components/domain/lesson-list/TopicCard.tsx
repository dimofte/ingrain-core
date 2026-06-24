import { useState } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Text, XStack, YStack } from 'tamagui';
import { StatusDots } from './StatusDots';
import { LessonStepStrip } from './LessonStepStrip';
import type { TopicWithLessons, TopicStatus } from '@/types';

interface TopicCardProps {
  topic: TopicWithLessons;
  onLessonPress?: (lessonId: string) => void;
  testID?: string;
}

// Phrase-case source strings; the tag is visually uppercased via CSS (textTransform).
const statusLabels: Record<TopicStatus, { key: string; default: string }> = {
  completed: { key: 'topicCard.status.completed', default: 'Completed' },
  active: { key: 'topicCard.status.inProgress', default: 'In progress' },
  locked: { key: 'topicCard.status.locked', default: 'Locked' },
};

// Active but not started yet → "Up next" instead of "In progress".
const upNextLabel = { key: 'topicCard.status.upNext', default: 'Up next' };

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
 * TopicCard - Expandable topic card with status tag, dots and a lesson step strip.
 * - The top row (status tag + dots) and title are always visible.
 * - Active cards are always expanded; completed cards expand/collapse on press;
 *   locked cards can't expand.
 * - The expanded body shows the topic description and a horizontal step strip
 *   (Discover · Anchor · Refresh · Reconnect); its current step starts the lesson.
 */
export function TopicCard({ topic, onLessonPress, testID }: TopicCardProps) {
  const { t } = useTranslation();
  const canExpand = topic.status !== 'locked';
  const isActive = topic.status === 'active';
  const [isExpanded, setIsExpanded] = useState(false);

  // Active cards are always expanded; others reveal their body when expanded.
  const showExpandedContent = isActive || isExpanded;

  const handlePress = () => {
    // Active cards stay expanded, locked cards can't expand
    if (!isActive && canExpand) {
      setIsExpanded((prev) => !prev);
    }
  };

  const lessonStatuses = topic.lessons.map((l) => l.status);

  // An active topic reads "In progress"; before any lesson is done it reads "Up next".
  const hasStartedTopic = topic.lessons.some((l) => l.status === 'complete');
  const statusTag = isActive && !hasStartedTopic ? upNextLabel : statusLabels[topic.status];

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
              ? t(isExpanded ? 'topicCard.collapseA11y' : 'topicCard.expandA11y', {
                  name: topic.name,
                  defaultValue: isExpanded ? 'Collapse topic {{name}}' : 'Expand topic {{name}}',
                })
              : undefined
          }
          testID={testID ? `${testID}-toggle` : undefined}
          style={({ pressed }) => ({
            opacity:
              pressed && canExpand && !isActive ? (topic.status === 'completed' ? 0.75 : 0.95) : 1,
            textAlign: 'left',
          })}>
          {/* Top row: tag + dots - always visible, even when expanded */}
          <XStack alignItems="center" justifyContent="space-between" marginBottom={8}>
            <Text
              fontFamily="$body"
              fontSize={10}
              fontWeight="700"
              letterSpacing={0.5}
              textTransform="uppercase"
              color={tagColors[topic.status]}>
              {t(statusTag.key, statusTag.default)}
            </Text>
            <StatusDots statuses={lessonStatuses} />
          </XStack>

          {/* Title */}
          <Text
            fontFamily="$heading"
            fontSize={15}
            fontWeight="600"
            color={titleColors[topic.status]}>
            {topic.name}
          </Text>
        </Pressable>

        {/* Expanded content - animates in when expanded */}
        {canExpand && (
          <YStack
            animation="quicker"
            maxHeight={showExpandedContent ? 500 : 0}
            marginTop={showExpandedContent ? 12 : 0}
            gap="$4"
            overflow="hidden"
            pointerEvents={showExpandedContent ? 'auto' : 'none'}>
            {/* Topic description */}
            {!!topic.description && (
              <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={20}>
                {topic.description}
              </Text>
            )}

            {/* Lesson step strip */}
            <LessonStepStrip
              lessons={topic.lessons}
              onLessonPress={onLessonPress}
              testID={testID ? `${testID}-steps` : undefined}
            />
          </YStack>
        )}
      </YStack>
    </Card>
  );
}
