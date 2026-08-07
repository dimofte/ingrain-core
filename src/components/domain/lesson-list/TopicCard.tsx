import { useEffect, useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text, View, XStack, YStack } from 'tamagui';
import { ChevronDown, Lock } from '@tamagui/lucide-icons';
import { StatusDots } from './StatusDots';
import { LessonStepStrip } from './LessonStepStrip';
import { PacingNote } from './PacingNote';
import type { TopicWithLessons, TopicStatus } from '@/types';

// Expand/collapse timing for the lesson rows. Uses the built-in `quicker` key (300ms smooth
// bezier) — the closest applied curve to the design's 320ms material easing. See the note in
// tamagui.config.ts for why custom animation keys can't be added here.
const EXPAND_ANIMATION = 'quicker' as const;

interface TopicCardProps {
  topic: TopicWithLessons;
  onLessonPress?: (lessonId: string) => void;
  /** Suppresses the bottom divider on the last row of a section. */
  isLast?: boolean;
  /**
   * Open this row on arrival without waiting for a tap — used for the topic the
   * pacing note points back at. Only ever opens: once the user collapses the row it
   * stays closed, and the row is otherwise an ordinary collapsible one.
   */
  autoExpand?: boolean;
  testID?: string;
}

// Phrase-case source strings; the tag is visually uppercased via textTransform.
const statusLabels: Record<TopicStatus, { key: string; default: string }> = {
  completed: { key: 'topicCard.status.completed', default: 'Completed' },
  active: { key: 'topicCard.status.inProgress', default: 'In progress' },
  locked: { key: 'topicCard.status.locked', default: 'Locked' },
};

// Active but not started yet → "Up next" instead of "In progress".
const upNextLabel = { key: 'topicCard.status.upNext', default: 'Up next' };

const tagColors: Record<TopicStatus, string> = {
  completed: '$success',
  active: '$primary',
  locked: '$textTertiary',
};

// Left accent stripe colour (design.html .v2-card::before states).
const stripeColors: Record<TopicStatus, string> = {
  completed: '$success',
  active: '$primary',
  locked: '$border',
};

const titleColors: Record<TopicStatus, string> = {
  completed: '$color',
  active: '$color',
  locked: '$textMuted',
};

/**
 * TopicCard — a single lesson row in the cardless lesson list.
 *
 * Layout follows docs/design/design.html (.v2-card): a 3px left accent stripe,
 * a bottom divider, and three status-driven shapes:
 *  - locked: title + lock icon on one line, not expandable.
 *  - active: always expanded — tag, dots, description and the lesson step strip.
 *  - completed: collapses to a single line (title sharing its line with the dots +
 *    chevron) and expands on press. The tag, the dots/chevron position, the title
 *    size and the body all animate together (320ms) so the dots+chevron glide into
 *    place rather than jumping — matching the design's expand/collapse feel.
 */
export function TopicCard({
  topic,
  onLessonPress,
  isLast,
  autoExpand = false,
  testID,
}: TopicCardProps) {
  const { t } = useTranslation();
  const isActive = topic.status === 'active';
  const isLocked = topic.status === 'locked';
  const isCompleted = topic.status === 'completed';

  // The topic's next primer, when the daily pacing limit applies to it. At most one
  // lesson in the whole course can be in this state (see @/lib/utils/pacing).
  const limitedLesson = topic.lessons.find((l) => l.status === 'current' && l.pacing !== 'none');
  const pacing = limitedLesson?.pacing ?? 'none';

  const [isExpanded, setIsExpanded] = useState(autoExpand);
  // Soft-limited chip the user tapped: its note + actions are expanded.
  const [isNoteOpen, setIsNoteOpen] = useState(false);

  // The pacing query resolves after the structure does, so `autoExpand` can arrive a
  // frame or two after mount. Opening on the transition (rather than only from the
  // initial state) covers that without re-opening a row the user has since collapsed.
  useEffect(() => {
    if (autoExpand) setIsExpanded(true);
  }, [autoExpand]);

  // Active rows are normally always open — but a pacing-limited one starts collapsed
  // so the day's held lesson isn't the first thing shouting on screen. It stays
  // expandable. Completed rows toggle; locked rows never open.
  const isCollapsible = isCompleted || (isActive && pacing !== 'none');
  const expanded = isCollapsible ? isExpanded : isActive;

  // Measured natural height of the body, so the collapse animates exactly to/from
  // the real content height (no dead-zone from an over-sized fixed max-height).
  const [bodyHeight, setBodyHeight] = useState(0);
  const onBodyLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== bodyHeight) setBodyHeight(h);
  };

  const handlePress = () => {
    if (isCollapsible) setIsExpanded((prev) => !prev);
  };

  // Tapping a soft-limited chip expands its explanation in place instead of opening
  // the lesson; "Continue now" inside the note is what actually navigates.
  const handleLessonPress = (lessonId: string) => {
    if (pacing === 'soft' && lessonId === limitedLesson?.id) {
      setIsNoteOpen((prev) => !prev);
      return;
    }
    onLessonPress?.(lessonId);
  };

  const lessonStatuses = topic.lessons.map((l) => l.status);
  const hasStartedTopic = topic.lessons.some((l) => l.status === 'complete');
  const statusTag = isActive && !hasStartedTopic ? upNextLabel : statusLabels[topic.status];

  const stripe = (
    <View
      position="absolute"
      left={6}
      top={14}
      bottom={14}
      width={3}
      borderRadius={3}
      backgroundColor={stripeColors[topic.status]}
      testID="topic-stripe"
      {...{ 'data-testid': 'topic-stripe' }}
    />
  );

  const title = (
    <Text
      fontFamily="$heading"
      fontWeight="600"
      color={titleColors[topic.status]}
      // Completed rows are wrapped in a Pressable (RNW <button>) whose UA `text-align: center`
      // would otherwise be inherited; pin the text left.
      textAlign="left"
      animation={EXPAND_ANIMATION}
      fontSize={expanded ? 17 : 15}
      marginBottom={expanded ? 4 : 0}
      // On a collapsed completed row the dots+chevron share the title's line, so
      // reserve space on the right and nudge the title down to centre against them.
      paddingTop={!expanded ? 5 : 0}
      paddingBottom={!expanded ? 2 : 0}
      paddingRight={isCollapsible && !expanded ? 84 : isLocked ? 34 : 0}>
      {topic.name}
    </Text>
  );

  const body = (
    <YStack
      animation={EXPAND_ANIMATION}
      overflow="hidden"
      maxHeight={expanded ? bodyHeight || 320 : 0}
      opacity={expanded ? 1 : 0}
      pointerEvents={expanded ? 'auto' : 'none'}>
      <YStack gap="$4" onLayout={onBodyLayout}>
        {!!topic.description && (
          <Text
            fontFamily="$body"
            fontSize={13}
            color="$textMuted"
            lineHeight={20}
            textAlign="left">
            {topic.description}
          </Text>
        )}
        <YStack>
          <LessonStepStrip
            lessons={topic.lessons}
            onLessonPress={handleLessonPress}
            openPacingLessonId={isNoteOpen ? limitedLesson?.id : null}
            testID={testID ? `${testID}-steps` : undefined}
          />
          <PacingNote
            pacing={pacing}
            isOpen={isNoteOpen}
            onContinueNow={() => limitedLesson && onLessonPress?.(limitedLesson.id)}
            onContinueTomorrow={() => setIsNoteOpen(false)}
            testID={testID ? `${testID}-pacing` : undefined}
          />
        </YStack>
      </YStack>
    </YStack>
  );

  const row = (
    <YStack
      position="relative"
      paddingVertical={14}
      paddingLeft={22}
      paddingRight={8}
      borderBottomWidth={isLast ? 0 : 1}
      borderBottomColor="$borderLight"
      opacity={isCompleted ? 0.9 : 1}
      testID={testID}
      data-testid={testID}
      data-status={topic.status}
      data-expanded={expanded ? 'true' : 'false'}>
      {stripe}

      {isLocked ? (
        // Locked: single line, title + lock icon, not expandable. The status tag is kept
        // in the DOM but visually hidden (matches design.html's hidden .v2-tag and lets
        // screen readers still announce the locked state).
        <XStack alignItems="center" justifyContent="space-between">
          <Text
            position="absolute"
            opacity={0}
            pointerEvents="none"
            fontFamily="$body"
            fontSize={10}
            fontWeight="700"
            textTransform="uppercase"
            color={tagColors.locked}>
            {t(statusLabels.locked.key, statusLabels.locked.default)}
          </Text>
          <View flex={1}>{title}</View>
          <Lock size={16} color="$textTertiary" strokeWidth={2} />
        </XStack>
      ) : (
        <>
          {/* Top row: status tag (left) + indicators (right). */}
          <XStack
            alignItems="center"
            justifyContent="space-between"
            animation={EXPAND_ANIMATION}
            marginBottom={expanded ? 6 : -16}>
            {/* Tag collapses away on a collapsed completed row. */}
            <YStack
              overflow="hidden"
              animation={EXPAND_ANIMATION}
              maxHeight={expanded ? 16 : 0}
              opacity={expanded ? 1 : 0}>
              <Text
                fontFamily="$body"
                fontSize={10}
                fontWeight="700"
                letterSpacing={0.5}
                textTransform="uppercase"
                textAlign="left"
                color={tagColors[topic.status]}>
                {t(statusTag.key, statusTag.default)}
              </Text>
            </YStack>

            {/* Dots (+ chevron for completed). Glides up by 5px when collapsed so it
                lands centred on the single-line title. */}
            <XStack
              alignItems="center"
              gap="$3"
              animation={EXPAND_ANIMATION}
              y={isCollapsible && !expanded ? 5 : 0}>
              <StatusDots statuses={lessonStatuses} />
              {isCollapsible && (
                <View animation={EXPAND_ANIMATION} rotate={expanded ? '180deg' : '0deg'}>
                  <ChevronDown size={16} color="$textMuted" strokeWidth={2.5} />
                </View>
              )}
            </XStack>
          </XStack>

          {title}
          {body}
        </>
      )}
    </YStack>
  );

  // Collapsible rows toggle on press; the nested step-strip buttons capture their own
  // taps (RN responder), so opening a lesson never also collapses the row.
  if (isCollapsible) {
    return (
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={t(isExpanded ? 'topicCard.collapseA11y' : 'topicCard.expandA11y', {
          name: topic.name,
          defaultValue: isExpanded ? 'Collapse topic {{name}}' : 'Expand topic {{name}}',
        })}
        testID={testID ? `${testID}-toggle` : undefined}>
        {row}
      </Pressable>
    );
  }

  return row;
}
