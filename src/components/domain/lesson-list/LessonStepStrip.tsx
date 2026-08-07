import { Fragment, useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text, View, XStack, YStack } from 'tamagui';
import {
  Anchor,
  BadgeHelp,
  ChevronRight,
  Hourglass,
  Lightbulb,
  Map,
  RotateCw,
  Split,
  Waypoints,
} from '@tamagui/lucide-icons';
import { SUBTLE_ICON_SHADOW } from '@/constants/shadows';
import { lessonKind, lessonKindLabel, type LessonKind } from '@/lib/utils/lessonLabel';
import type { LessonStatus, LessonWithStatus } from '@/types';

interface LessonStepStripProps {
  lessons: LessonWithStatus[];
  onLessonPress?: (lessonId: string) => void;
  /** Soft-limited lesson whose explanation is currently expanded (drives the focus ring). */
  openPacingLessonId?: string | null;
  testID?: string;
}

const KIND_ICON: Record<LessonKind, typeof Anchor> = {
  discover: Lightbulb,
  anchor: Anchor,
  refresh: RotateCw,
  reconnect: Waypoints,
};

/**
 * Icons a lesson's content-authored `icon` may name (see the topic info.yaml `lessons:`
 * block in docs/specs/content-seeding/content-source-contract.md). Deliberately an
 * allowlist of named imports rather than a namespace import: `import * as` from
 * @tamagui/lucide-icons defeats tree-shaking and drags the whole icon set into the bundle.
 * Adding a new content icon = one line here; until then it falls back to the kind-default.
 */
const ICON_REGISTRY: Record<string, typeof Anchor> = {
  Anchor,
  BadgeHelp,
  Lightbulb,
  Map,
  RotateCw,
  Split,
  Waypoints,
};

/** The lesson's authored icon if it resolves, else the kind-default. */
function resolveLessonIcon(lesson: LessonWithStatus): typeof Anchor {
  return (lesson.icon ? ICON_REGISTRY[lesson.icon] : undefined) ?? KIND_ICON[lessonKind(lesson)];
}

/**
 * Visual state of a step chip. The three lesson statuses plus the two daily-pacing
 * states, which replace `current` on a primer the user should not take on today
 * (see pacing-design.html §1).
 */
type StepVisual = LessonStatus | 'soft' | 'hard';

// Chip border/icon/background per visual state (matches pacing-design.html .d1-chip states).
const chipBorderColor: Record<StepVisual, string> = {
  complete: '$successLight',
  current: '$primary',
  locked: '$border',
  soft: '$primary',
  hard: '$textTertiary',
};
const chipIconColor: Record<StepVisual, string> = {
  complete: '$success',
  current: '#ffffff',
  locked: '$textTertiary',
  soft: '$primary',
  hard: '$textTertiary',
};
const chipBackground: Record<StepVisual, string> = {
  complete: 'rgba(124, 148, 115, 0.08)',
  current: '$primary',
  locked: '$surface',
  soft: '$surface',
  hard: '$surface',
};
const nameColor: Record<StepVisual, string> = {
  complete: '$success',
  current: '$primaryDark',
  locked: '$textTertiary',
  soft: '$primaryDark',
  hard: '$textTertiary',
};

/** `current` unless the lesson is pacing-limited, in which case pacing wins. */
function stepVisual(lesson: LessonWithStatus): StepVisual {
  return lesson.status === 'current' && lesson.pacing !== 'none' ? lesson.pacing : lesson.status;
}

/**
 * LessonStepStrip — horizontal strip of lesson "steps" inside an expanded topic card.
 * Each step is a labelled chip (Discover · Anchor · Refresh · Reconnect) coloured by
 * status. The single `current` step is magnified and acts as the start affordance;
 * complete and current steps are pressable to (re)open the lesson, locked ones are not.
 */
export function LessonStepStrip({
  lessons,
  onLessonPress,
  openPacingLessonId,
  testID,
}: LessonStepStripProps) {
  const { t } = useTranslation();
  // When a row contains the magnified current step, every step uses a larger
  // chip→label gap so the labels stay aligned across the (taller) current chip.
  // A pacing-limited step is *not* magnified, so it doesn't widen the gap.
  const rowHasCurrent = lessons.some((l) => stepVisual(l) === 'current');
  const labelGap = rowHasCurrent ? 12 : 5;

  // Steps are centred (not spread to the edges) with a gap of 3% of the strip width
  // between each step and chevron, matching design.html .d1-strip (gap: 3%).
  const [stripWidth, setStripWidth] = useState(0);
  const columnGap = stripWidth ? Math.round(stripWidth * 0.03) : 10;
  const onStripLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== stripWidth) setStripWidth(w);
  };

  return (
    <XStack
      alignItems="flex-start"
      justifyContent="center"
      flexWrap="wrap"
      rowGap={20}
      columnGap={columnGap}
      borderTopWidth={1}
      borderTopColor="$borderLight"
      paddingTop="$4"
      onLayout={onStripLayout}
      testID={testID}
      data-testid={testID}>
      {lessons.map((lesson, index) => {
        const visual = stepVisual(lesson);
        const isCurrent = visual === 'current';
        const isLocked = visual === 'locked';
        const isHard = visual === 'hard';
        const isSoft = visual === 'soft';
        // A held primer drops its kind identity for the one thing the user needs:
        // when it comes back.
        const Icon = isHard ? Hourglass : resolveLessonIcon(lesson);
        const label = isHard
          ? t('topicCard.pacing.tomorrow', 'Tomorrow')
          : lessonKindLabel(lesson, t);
        const chipSize = isCurrent ? 46 : 34;
        const iconSize = isCurrent ? 22 : 17;

        // While pressed the chip shrinks and drops its shadow (see ICON_BUTTON_PRESS_STYLE).
        const renderStep = (pressed: boolean) => (
          <YStack
            alignItems="center"
            gap={labelGap}
            opacity={isLocked ? 0.5 : 1}
            scale={pressed ? 0.92 : 1}>
            <View
              width={chipSize}
              height={chipSize}
              borderRadius={999}
              alignItems="center"
              justifyContent="center"
              borderWidth={1.5}
              // Dashed ring = "temporarily closed". Deliberately not grey-at-0.5 like
              // `locked`, which means "you haven't earned this yet".
              borderStyle={isHard ? 'dashed' : 'solid'}
              borderColor={chipBorderColor[visual]}
              backgroundColor={chipBackground[visual]}
              marginTop={isCurrent ? -6 : 0}
              {...(isCurrent
                ? {
                    // Do NOT add Tamagui's `elevation` prop: on web it overrides these
                    // explicit shadow props with a near-invisible ~1% black shadow.
                    shadowColor: '#4e8a96',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: pressed ? 0 : 0.35,
                    shadowRadius: 12,
                  }
                : isSoft && openPacingLessonId === lesson.id
                  ? {
                      // Focus ring while its explanation is expanded below.
                      shadowColor: '#4e8a96',
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: pressed ? 0 : 0.45,
                      shadowRadius: 8,
                    }
                  : {
                      // Subtle elevation so the chip reads as tappable (design `.d1-chip`).
                      // Locked steps inherit the parent YStack's 0.5 opacity, dimming it.
                      ...SUBTLE_ICON_SHADOW,
                      shadowOpacity: pressed ? 0 : 1,
                    })}>
              <Icon size={iconSize} color={chipIconColor[visual]} strokeWidth={2} />
            </View>
            <Text
              fontFamily="$body"
              fontSize={8.5}
              fontWeight="600"
              letterSpacing={0.17}
              textTransform="uppercase"
              color={nameColor[visual]}
              marginTop={isCurrent ? -6 : 0}>
              {label}
            </Text>
          </YStack>
        );

        // A hard-limited step is inert: no tap, no actions — the note below the strip
        // already answers the only question it raises.
        const canPress = !isLocked && !isHard && onLessonPress;

        return (
          <Fragment key={lesson.id}>
            {index > 0 && (
              <View marginTop={10} flexShrink={0}>
                <ChevronRight size={12} color="$border" strokeWidth={2.5} />
              </View>
            )}
            <View testID={`lesson-${lesson.id}`} data-testid={`lesson-${lesson.id}`}>
              {canPress ? (
                <Pressable
                  onPress={() => onLessonPress(lesson.id)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSoft
                      ? t('topicCard.pacing.softStepA11y', {
                          name: label,
                          defaultValue: 'Lesson {{name}} — tap for a note about pacing',
                        })
                      : t('topicCard.openStepA11y', {
                          name: label,
                          defaultValue: 'Open lesson {{name}}',
                        })
                  }
                  testID={`lesson-${lesson.id}-button`}
                  data-testid={`lesson-${lesson.id}-button`}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                  {({ pressed }) => renderStep(pressed)}
                </Pressable>
              ) : (
                renderStep(false)
              )}
            </View>
          </Fragment>
        );
      })}
    </XStack>
  );
}
