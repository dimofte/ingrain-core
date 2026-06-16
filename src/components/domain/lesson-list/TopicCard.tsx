import { useState } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text, XStack, YStack } from 'tamagui';
import { Play } from '@tamagui/lucide-icons';
import { StatusDots } from './StatusDots';
import { LessonItem } from './LessonItem';
import { lessonKindLabel } from '@/lib/utils/lessonLabel';
import type { TopicWithLessons, TopicStatus } from '@/types';

interface TopicCardProps {
  topic: TopicWithLessons;
  onContinue?: () => void;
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
 * TopicCard - Expandable topic card with dots and lessons
 * - Active cards are always expanded and don't show the top row
 * - Other cards expand/collapse when the top section (title/description) is clicked
 * - Clicking on lessons does not collapse the card
 */
export function TopicCard({ topic, onContinue, onLessonPress, testID }: TopicCardProps) {
  const { t } = useTranslation();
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
                  defaultValue: isExpanded
                    ? 'Collapse topic {{name}}'
                    : 'Expand topic {{name}}',
                })
              : undefined
          }
          testID={testID ? `${testID}-toggle` : undefined}
          style={({ pressed }) => ({
            opacity:
              pressed && canExpand && !isActive ? (topic.status === 'completed' ? 0.75 : 0.95) : 1,
            textAlign: 'left',
          })}>
          {/* Top row: tag + dots - always shown for active cards, animates out when other cards expand */}
          <XStack
            alignItems="center"
            justifyContent="space-between"
            marginBottom={isActive || showTopRow ? 8 : 0}
            animation="quickest"
            opacity={isActive || showTopRow ? 1 : 0}
            maxHeight={isActive || showTopRow ? 20 : 0}
            overflow="hidden">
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
            color={titleColors[topic.status]}
            marginBottom={4}>
            {topic.name}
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
            <YStack>
              {topic.lessons.map((lesson) => (
                <LessonItem
                  key={lesson.id}
                  label={lessonKindLabel(lesson, t)}
                  status={lesson.status}
                  onPress={onLessonPress ? () => onLessonPress(lesson.id) : undefined}
                  testID={`lesson-${lesson.id}`}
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
                  hoverStyle={{ backgroundColor: '$primary', opacity: 0.9 }}
                  pressStyle={{ backgroundColor: '$primary', opacity: 0.85 }}
                  onPress={onContinue}
                  accessibilityLabel={t('topicCard.continueA11y', 'Continue lesson')}
                  testID="continue-button"
                  data-testid="continue-button">
                  <XStack alignItems="center" justifyContent="center" gap={8}>
                    <Play size={16} color="white" strokeWidth={3} />
                    <Text fontFamily="$body" color="white" fontSize={13} fontWeight="600">
                      {t('topicCard.continue', 'Continue')}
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
