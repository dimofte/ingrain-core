import { useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Stack, Text, View, XStack, YStack } from 'tamagui';
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  Lightbulb,
  Pause,
  Plus,
  RotateCcw,
} from '@tamagui/lucide-icons';
import { Markdown } from '@/components/ui';
import { QuestDots } from './QuestDots';
import { isQuestComplete, type UserQuestView } from '@/types/quest';

// Expand/collapse timing — match TopicCard (built-in `quicker` key, ~close to the
// design's 320ms material curve, applies on both web and native).
const EXPAND_ANIMATION = 'quicker' as const;

type QuestTab = 'available' | 'active' | 'archived';

interface QuestCatalogRowProps {
  quest: UserQuestView;
  tab: QuestTab;
  expanded: boolean;
  onToggle: (questId: string) => void;
  /** Show the NEW badge (available tab). */
  isNew?: boolean;
  /** Last row in its list — drop the bottom separator. */
  isLast?: boolean;
  /** Practice (available → active). */
  onAdd: (id: string) => void;
  onPause: (id: string) => void;
  onArchive: (id: string) => void;
  /** Unarchive (archived → available). */
  onUnarchive: (id: string) => void;
  /** Repeat in place (active + complete). */
  onRepeat: (id: string) => void;
}

// Left rail colour by tab + completeness (design.html .dp-rail r-*):
// available → primary pale; active in-progress → accent pale; completed/archived → success light.
function railColor(tab: QuestTab, complete: boolean): string {
  if (tab === 'archived') return '$successLight';
  if (tab === 'available') return '$primaryPale';
  return complete ? '$successLight' : '$accentPale';
}

/**
 * QuestCatalogRow — an expandable catalog row in the quests ("daily practice")
 * list. Collapsed it shows a left rail, the lesson eyebrow + quest title and a
 * chevron; tapping the header toggles expansion. Expanded it reveals a "completed
 * N times" line (green), the description, one tip, the dot track (countable only)
 * and a tab-aware action row. Purely presentational: props in, callbacks out.
 */
export function QuestCatalogRow({
  quest,
  tab,
  expanded,
  onToggle,
  isNew,
  isLast,
  onAdd,
  onPause,
  onArchive,
  onUnarchive,
  onRepeat,
}: QuestCatalogRowProps) {
  const { t } = useTranslation();
  const complete = isQuestComplete(quest);
  const tip = quest.tips[0];

  // Measured natural height so the collapse animates to/from the real content height.
  const [bodyHeight, setBodyHeight] = useState(0);
  const onBodyLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== bodyHeight) setBodyHeight(h);
  };

  return (
    <Pressable
      onPress={() => onToggle(quest.questId)}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      testID={`quest-row-${quest.questId}`}
      {...{ 'data-testid': `quest-row-${quest.questId}` }}>
      <XStack
        gap="$3"
        paddingVertical="$3"
        borderBottomWidth={isLast ? 0 : 1}
        borderBottomColor="$borderLight">
        {/* Left accent rail */}
        <View
          width={3}
          borderRadius={2}
          alignSelf="stretch"
          backgroundColor={railColor(tab, complete)}
        />

        <YStack flex={1} gap={0} alignItems="flex-start">
          {/* Header: eyebrow + title on the left, chevron on the right */}
          <XStack gap="$2" alignItems="flex-start" width="100%">
            <YStack flex={1} gap={2}>
              {!!quest.lessonName && (
                <Text
                  fontFamily="$body"
                  fontSize={12}
                  fontWeight="400"
                  color="$textTertiary"
                  lineHeight={16}
                  textAlign="left">
                  {quest.lessonName}
                </Text>
              )}
              <XStack alignItems="center" gap="$2" flexWrap="wrap">
                <Markdown
                  variant="inline"
                  fontFamily="$body"
                  fontWeight="500"
                  fontSize={expanded ? 16 : 15}
                  lineHeight={21}
                  color="$color"
                  textAlign="left"
                  animation={EXPAND_ANIMATION}>
                  {quest.title}
                </Markdown>
                {isNew && (
                  <Stack
                    paddingHorizontal={6}
                    paddingVertical={2}
                    borderRadius={4}
                    backgroundColor="$primaryBg">
                    <Text
                      fontFamily="$body"
                      fontSize={9}
                      fontWeight="700"
                      letterSpacing={0.5}
                      textTransform="uppercase"
                      color="$primaryDark">
                      {t('quests.new', 'NEW')}
                    </Text>
                  </Stack>
                )}
              </XStack>
            </YStack>

            <View animation={EXPAND_ANIMATION} rotate={expanded ? '180deg' : '0deg'} marginTop={3}>
              <ChevronDown size={18} color="$textTertiary" strokeWidth={2.2} />
            </View>
          </XStack>

          {/* Expandable body */}
          <YStack
            width="100%"
            animation={EXPAND_ANIMATION}
            overflow="hidden"
            maxHeight={expanded ? (bodyHeight ? bodyHeight + 16 : 600) : 0}
            opacity={expanded ? 1 : 0}
            marginTop={expanded ? 12 : 0}
            paddingTop={expanded ? 12 : 0}
            borderTopWidth={expanded ? 1 : 0}
            borderTopColor="$borderLight"
            pointerEvents={expanded ? 'auto' : 'none'}>
            <YStack gap="$4" alignItems="flex-start" onLayout={onBodyLayout}>
              {quest.timesCompleted > 0 && (
                <Text
                  fontFamily="$body"
                  fontSize={13}
                  fontWeight="600"
                  color="$success"
                  textAlign="left">
                  {t('quests.completedCount', 'Completed {{count}} times', {
                    count: quest.timesCompleted,
                  })}
                </Text>
              )}

              {!!quest.description && (
                // Descriptions are multi-paragraph markdown — `block` stacks them
                // with real spacing instead of a literal blank line.
                <YStack width="100%">
                  <Markdown
                    variant="block"
                    fontFamily="$body"
                    fontSize={14}
                    color="$textMuted"
                    lineHeight={22}
                    textAlign="left">
                    {quest.description}
                  </Markdown>
                </YStack>
              )}

              {!!tip && (
                <XStack
                  gap="$2"
                  width="100%"
                  backgroundColor="$surface"
                  borderWidth={1}
                  borderColor="$border"
                  borderRadius="$3"
                  padding={12}>
                  <Lightbulb size={16} color="$accent" strokeWidth={2} />
                  <Markdown
                    variant="inline"
                    flex={1}
                    fontFamily="$body"
                    fontSize={14}
                    color="$textMuted"
                    lineHeight={20}
                    textAlign="left">
                    {tip}
                  </Markdown>
                </XStack>
              )}

              {quest.questType === 'countable' && (
                <XStack width="100%" justifyContent="flex-start">
                  <QuestDots
                    progress={quest.progressReps}
                    target={quest.targetReps}
                    testID={`quest-row-dots-${quest.questId}`}
                  />
                </XStack>
              )}

              {renderActions()}
            </YStack>
          </YStack>
        </YStack>
      </XStack>
    </Pressable>
  );

  function renderActions() {
    if (tab === 'archived') {
      return (
        <PrimaryButton
          fullWidth
          variant="outline"
          icon={<ArchiveRestore size={18} color="$primary" strokeWidth={2.2} />}
          label={t('quests.action.unarchive', 'Unarchive')}
          onPress={() => onUnarchive(quest.questId)}
          testID={`quest-row-unarchive-${quest.questId}`}
        />
      );
    }

    const archiveButton = (
      <PrimaryButton
        variant="neutral"
        icon={<Archive size={20} color="$textMuted" strokeWidth={2} />}
        label={t('quests.action.archive', 'Archive')}
        onPress={() => onArchive(quest.questId)}
        testID={`quest-row-archive-${quest.questId}`}
      />
    );

    if (tab === 'available') {
      return (
        <XStack gap="$3" width="100%">
          <PrimaryButton
            variant="fill"
            icon={<Plus size={20} color="white" strokeWidth={2.4} />}
            label={t('quests.action.practice', 'Practice')}
            onPress={() => onAdd(quest.questId)}
            testID={`quest-row-add-${quest.questId}`}
          />
          {archiveButton}
        </XStack>
      );
    }

    // tab === 'active'
    if (complete) {
      return (
        <XStack gap="$3" width="100%">
          <PrimaryButton
            variant="success"
            icon={<Archive size={20} color="white" strokeWidth={2.2} />}
            label={t('quests.action.archive', 'Archive')}
            onPress={() => onArchive(quest.questId)}
            testID={`quest-row-archive-${quest.questId}`}
          />
          <PrimaryButton
            variant="outline"
            icon={<RotateCcw size={20} color="$primary" strokeWidth={2.2} />}
            label={t('quests.action.repeat', 'Repeat')}
            onPress={() => onRepeat(quest.questId)}
            testID={`quest-row-repeat-${quest.questId}`}
          />
        </XStack>
      );
    }

    return (
      <XStack gap="$3" width="100%">
        <PrimaryButton
          variant="pause"
          icon={<Pause size={20} color="$textMuted" strokeWidth={2.2} />}
          label={t('quests.action.pause', 'Pause')}
          onPress={() => onPause(quest.questId)}
          testID={`quest-row-pause-${quest.questId}`}
        />
        {archiveButton}
      </XStack>
    );
  }
}

type PrimaryVariant = 'fill' | 'success' | 'outline' | 'pause' | 'neutral';

const PRIMARY_VARIANTS: Record<
  PrimaryVariant,
  { background: string; color: string; borderColor: string; hoverBg: string; hoverBorder: string }
> = {
  fill: {
    background: '$primary',
    color: 'white',
    borderColor: '$primary',
    hoverBg: '$primaryDark',
    hoverBorder: '$primaryDark',
  },
  success: {
    background: '$success',
    color: 'white',
    borderColor: '$success',
    hoverBg: '$successDark',
    hoverBorder: '$successDark',
  },
  outline: {
    background: 'transparent',
    color: '$primary',
    borderColor: '$primary',
    hoverBg: '$primaryBg',
    hoverBorder: '$primary',
  },
  pause: {
    background: 'transparent',
    color: '$textMuted',
    borderColor: '$border',
    hoverBg: '$borderLight',
    hoverBorder: '$textTertiary',
  },
  neutral: {
    background: 'transparent',
    color: '$textMuted',
    borderColor: '$border',
    hoverBg: '$borderLight',
    hoverBorder: '$textTertiary',
  },
};

interface PrimaryButtonProps {
  label: string;
  icon: React.ReactNode;
  variant: PrimaryVariant;
  onPress: () => void;
  testID: string;
  fullWidth?: boolean;
}

function PrimaryButton({ label, icon, variant, onPress, testID, fullWidth }: PrimaryButtonProps) {
  const v = PRIMARY_VARIANTS[variant];
  return (
    <Button
      flex={fullWidth ? undefined : 1}
      width={fullWidth ? '100%' : undefined}
      minHeight={46}
      backgroundColor={v.background}
      color={v.color}
      borderWidth={1.5}
      borderColor={v.borderColor}
      borderRadius="$3"
      // Explicit hover/press so the theme's default (pale bg + white text) never
      // makes filled buttons unreadable.
      hoverStyle={{ backgroundColor: v.hoverBg, borderColor: v.hoverBorder }}
      pressStyle={{ backgroundColor: v.hoverBg, borderColor: v.hoverBorder }}
      onPress={onPress}
      accessibilityLabel={label}
      testID={testID}
      {...{ 'data-testid': testID }}>
      <XStack alignItems="center" justifyContent="center" gap={7}>
        {icon}
        <Text fontFamily="$body" fontWeight="600" fontSize={16} color={v.color}>
          {label}
        </Text>
      </XStack>
    </Button>
  );
}
