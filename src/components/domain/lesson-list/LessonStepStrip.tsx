import { Fragment, useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text, View, XStack, YStack } from 'tamagui';
import {
  Anchor,
  BadgeHelp,
  ChevronRight,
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

// Chip border/icon/background per lesson status (matches design.html .d1-chip states).
const chipBorderColor: Record<LessonStatus, string> = {
  complete: '$successLight',
  current: '$primary',
  locked: '$border',
};
const chipIconColor: Record<LessonStatus, string> = {
  complete: '$success',
  current: '#ffffff',
  locked: '$textTertiary',
};
const chipBackground: Record<LessonStatus, string> = {
  complete: 'rgba(124, 148, 115, 0.08)',
  current: '$primary',
  locked: '$surface',
};
const nameColor: Record<LessonStatus, string> = {
  complete: '$success',
  current: '$primaryDark',
  locked: '$textTertiary',
};

/**
 * LessonStepStrip — horizontal strip of lesson "steps" inside an expanded topic card.
 * Each step is a labelled chip (Discover · Anchor · Refresh · Reconnect) coloured by
 * status. The single `current` step is magnified and acts as the start affordance;
 * complete and current steps are pressable to (re)open the lesson, locked ones are not.
 */
export function LessonStepStrip({ lessons, onLessonPress, testID }: LessonStepStripProps) {
  const { t } = useTranslation();
  // When a row contains the magnified current step, every step uses a larger
  // chip→label gap so the labels stay aligned across the (taller) current chip.
  const rowHasCurrent = lessons.some((l) => l.status === 'current');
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
        const { status } = lesson;
        const Icon = resolveLessonIcon(lesson);
        const isCurrent = status === 'current';
        const isLocked = status === 'locked';
        const label = lessonKindLabel(lesson, t);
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
              borderColor={chipBorderColor[status]}
              backgroundColor={chipBackground[status]}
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
                : {
                    // Subtle elevation so the chip reads as tappable (design `.d1-chip`).
                    // Locked steps inherit the parent YStack's 0.5 opacity, dimming it.
                    ...SUBTLE_ICON_SHADOW,
                    shadowOpacity: pressed ? 0 : 1,
                  })}>
              <Icon size={iconSize} color={chipIconColor[status]} strokeWidth={2} />
            </View>
            <Text
              fontFamily="$body"
              fontSize={8.5}
              fontWeight="600"
              letterSpacing={0.17}
              textTransform="uppercase"
              color={nameColor[status]}
              marginTop={isCurrent ? -6 : 0}>
              {label}
            </Text>
          </YStack>
        );

        const canPress = !isLocked && onLessonPress;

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
                  accessibilityLabel={t('topicCard.openStepA11y', {
                    name: label,
                    defaultValue: 'Open lesson {{name}}',
                  })}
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
