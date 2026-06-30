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
  /** Add to practice / Unarchive / Repeat (re-activate). */
  onAdd: (id: string) => void;
  onPause: (id: string) => void;
  onArchive: (id: string) => void;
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
 * list. Collapsed it shows a left accent rail, the quest title and a chevron;
 * tapping the header toggles expansion (TopicCard-style animated max-height).
 * Expanded it reveals the description, one tip, the dot track and a tab-aware
 * action row. Purely presentational: props in, callbacks out.
 */
export function QuestCatalogRow({
  quest,
  tab,
  expanded,
  onToggle,
  isNew,
  onAdd,
  onPause,
  onArchive,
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

  const actions = renderActions();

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
        borderBottomWidth={1}
        borderBottomColor="$borderLight">
        {/* Left accent rail */}
        <View
          width={3}
          borderRadius={2}
          alignSelf="stretch"
          backgroundColor={railColor(tab, complete)}
        />

        <YStack flex={1} gap={0}>
          {/* Header: title + meta on the left, chevron on the right */}
          <XStack gap="$2" alignItems="flex-start">
            <YStack flex={1} gap={2}>
              <XStack alignItems="center" gap="$2" flexWrap="wrap">
                <Text
                  fontFamily="$body"
                  fontWeight="600"
                  fontSize={expanded ? 16 : 15}
                  lineHeight={20}
                  color="$color"
                  animation={EXPAND_ANIMATION}>
                  {quest.title}
                </Text>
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
              {quest.timesCompleted > 0 && (
                <Text fontFamily="$body" fontSize={12} color="$textTertiary" lineHeight={16}>
                  {t('quests.completedCount', 'Completed {{count}} times', {
                    count: quest.timesCompleted,
                  })}
                </Text>
              )}
            </YStack>

            <View animation={EXPAND_ANIMATION} rotate={expanded ? '180deg' : '0deg'} marginTop={3}>
              <ChevronDown size={18} color="$textTertiary" strokeWidth={2.2} />
            </View>
          </XStack>

          {/* Expandable body */}
          <YStack
            animation={EXPAND_ANIMATION}
            overflow="hidden"
            maxHeight={expanded ? bodyHeight || 600 : 0}
            opacity={expanded ? 1 : 0}
            marginTop={expanded ? 12 : 0}
            paddingTop={expanded ? 12 : 0}
            borderTopWidth={expanded ? 1 : 0}
            borderTopColor="$borderLight"
            pointerEvents={expanded ? 'auto' : 'none'}>
            <YStack gap="$4" onLayout={onBodyLayout}>
              {!!quest.description && (
                <Text fontFamily="$body" fontSize={14} color="$textMuted" lineHeight={22}>
                  {quest.description}
                </Text>
              )}

              {!!tip && (
                <XStack
                  gap="$2"
                  backgroundColor="$backgroundCard"
                  borderWidth={1}
                  borderColor="$border"
                  borderRadius="$3"
                  padding={12}>
                  <Lightbulb size={16} color="$accent" strokeWidth={2} />
                  <Text flex={1} fontFamily="$body" fontSize={14} color="$textMuted" lineHeight={20}>
                    {tip}
                  </Text>
                </XStack>
              )}

              <XStack justifyContent="center">
                <QuestDots
                  progress={quest.progressReps}
                  target={quest.targetReps}
                  testID={`quest-row-dots-${quest.questId}`}
                />
              </XStack>

              {actions}
            </YStack>
          </YStack>
        </YStack>
      </XStack>
    </Pressable>
  );

  function renderActions() {
    if (tab === 'archived') {
      const repeatLabel = quest.timesCompleted > 0;
      return (
        <PrimaryButton
          fullWidth
          variant="outline"
          icon={
            repeatLabel ? (
              <RotateCcw size={16} color="$primary" strokeWidth={2.2} />
            ) : (
              <ArchiveRestore size={16} color="$primary" strokeWidth={2.2} />
            )
          }
          label={repeatLabel ? t('quests.action.repeat', 'Repeat') : t('quests.action.unarchive', 'Unarchive')}
          onPress={() => onAdd(quest.questId)}
          testID={`quest-row-add-${quest.questId}`}
        />
      );
    }

    if (tab === 'available') {
      return (
        <XStack gap="$3">
          <PrimaryButton
            variant="fill"
            icon={<Plus size={16} color="white" strokeWidth={2.2} />}
            label={t('quests.action.add', 'Add to practice')}
            onPress={() => onAdd(quest.questId)}
            testID={`quest-row-add-${quest.questId}`}
          />
          <IconButton
            icon={<Archive size={19} color="$textMuted" strokeWidth={2} />}
            label={t('quests.action.archive', 'Archive')}
            onPress={() => onArchive(quest.questId)}
            testID={`quest-row-archive-${quest.questId}`}
          />
        </XStack>
      );
    }

    // tab === 'active'
    if (complete) {
      return (
        <XStack gap="$3">
          <PrimaryButton
            variant="success"
            icon={<Archive size={16} color="white" strokeWidth={2.2} />}
            label={t('quests.action.archive', 'Archive')}
            onPress={() => onArchive(quest.questId)}
            testID={`quest-row-archive-${quest.questId}`}
          />
          <IconButton
            icon={<RotateCcw size={19} color="$textMuted" strokeWidth={2} />}
            label={t('quests.action.repeat', 'Repeat')}
            onPress={() => onRepeat(quest.questId)}
            testID={`quest-row-repeat-${quest.questId}`}
          />
        </XStack>
      );
    }

    return (
      <XStack gap="$3">
        <PrimaryButton
          variant="pause"
          icon={<Pause size={20} color="$textMuted" strokeWidth={2.2} />}
          label={t('quests.action.pause', 'Pause')}
          onPress={() => onPause(quest.questId)}
          testID={`quest-row-pause-${quest.questId}`}
        />
        <IconButton
          icon={<Archive size={19} color="$textMuted" strokeWidth={2} />}
          label={t('quests.action.archive', 'Archive')}
          onPress={() => onArchive(quest.questId)}
          testID={`quest-row-archive-${quest.questId}`}
        />
      </XStack>
    );
  }
}

type PrimaryVariant = 'fill' | 'success' | 'outline' | 'pause';

const PRIMARY_VARIANTS: Record<
  PrimaryVariant,
  { background: string; color: string; borderColor: string }
> = {
  fill: { background: '$primary', color: 'white', borderColor: '$primary' },
  success: { background: '$success', color: 'white', borderColor: '$success' },
  outline: { background: 'transparent', color: '$primary', borderColor: '$primary' },
  pause: { background: 'transparent', color: '$textMuted', borderColor: '$border' },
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
      minHeight={44}
      backgroundColor={v.background}
      color={v.color}
      borderWidth={1.5}
      borderColor={v.borderColor}
      borderRadius="$3"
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

interface IconButtonProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  testID: string;
}

function IconButton({ icon, label, onPress, testID }: IconButtonProps) {
  return (
    <Button
      width={48}
      minHeight={44}
      backgroundColor="transparent"
      borderWidth={1.5}
      borderColor="$border"
      borderRadius="$3"
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      hoverStyle={{ backgroundColor: '$borderLight' }}
      pressStyle={{ backgroundColor: '$borderLight' }}
      testID={testID}
      {...{ 'data-testid': testID }}>
      {icon}
    </Button>
  );
}
