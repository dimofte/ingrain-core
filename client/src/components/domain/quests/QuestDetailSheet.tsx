import { Archive, Check, Lightbulb, Pause, RotateCcw, Undo2 } from '@tamagui/lucide-icons';
import { useTranslation } from 'react-i18next';
import { Stack, Text, XStack, YStack } from 'tamagui';
import { BottomSheet, Markdown } from '@/components/ui';
import { isQuestComplete, type UserQuestView } from '@/types/quest';
import { QuestDots } from './QuestDots';

interface QuestDetailSheetProps {
  /** null => render nothing (sheet hidden). */
  quest: UserQuestView | null;
  onClose: () => void;
  onUndo: (questId: string) => void;
  onPause: (questId: string) => void;
  onArchive: (questId: string) => void;
  onRepeat: (questId: string) => void;
}

/**
 * Presentational quest detail bottom sheet (design §6, `.bs-*`).
 * Uses the shared `BottomSheet` primitive (backdrop + responsive width).
 * Each action calls its prop then onClose.
 */
export function QuestDetailSheet({
  quest,
  onClose,
  onUndo,
  onPause,
  onArchive,
  onRepeat,
}: QuestDetailSheetProps) {
  const { t } = useTranslation();

  if (quest === null) return null;

  const {
    questId,
    lessonName,
    title,
    description,
    guidance,
    tips,
    questType,
    progressReps,
    targetReps,
  } = quest;
  const complete = isQuestComplete(quest);
  const isOneTime = questType === 'one_time';
  const oneTimeDone = isOneTime && progressReps > 0;

  const handle = (fn: (id: string) => void) => () => {
    fn(questId);
    onClose();
  };

  return (
    <BottomSheet
      onDismiss={onClose}
      backdropTestID="quest-detail-close"
      backdropA11yLabel={t('quests.detail.dismiss', 'Dismiss quest details')}
      backgroundColor="$surface"
      paddingTop="$5"
      paddingBottom="$6"
      paddingHorizontal="$5"
      gap="$4"
      testID="quest-detail-sheet"
      {...{ 'data-testid': 'quest-detail-sheet' }}>
      {/* Header: accent rail + lesson eyebrow + title. */}
      <XStack gap="$3">
        <Stack width={3} borderRadius={2} backgroundColor="$accentPale" alignSelf="stretch" />
        <YStack flex={1} gap={2}>
          {!!lessonName && (
            <Text
              fontFamily="$body"
              fontSize={12}
              fontWeight="400"
              color="$textTertiary"
              lineHeight={16}>
              {lessonName}
            </Text>
          )}
          <Markdown
            variant="inline"
            fontFamily="$body"
            fontSize={17}
            fontWeight="700"
            lineHeight={22}
            color="$color">
            {title}
          </Markdown>
        </YStack>
      </XStack>

      {/* Description and guidance are multi-paragraph markdown — `block` stacks
          their paragraphs with real spacing instead of a literal blank line. */}
      {description ? (
        <Markdown
          variant="block"
          fontFamily="$body"
          fontSize={13}
          lineHeight={21}
          color="$textMuted">
          {description}
        </Markdown>
      ) : null}

      {guidance ? (
        <Markdown
          variant="block"
          fontFamily="$body"
          fontSize={13}
          lineHeight={21}
          color="$textMuted">
          {guidance}
        </Markdown>
      ) : null}

      {tips.map((tip, i) => (
        <XStack
          key={i}
          gap={10}
          backgroundColor="$surface"
          borderWidth={1}
          borderColor="$border"
          borderRadius="$4"
          padding={12}>
          <Lightbulb size={16} color="$accent" marginTop={1} flexShrink={0} />
          <Markdown
            variant="inline"
            flex={1}
            fontFamily="$body"
            fontSize={13}
            lineHeight={20}
            color="$textMuted">
            {tip}
          </Markdown>
        </XStack>
      ))}

      {/* Footer — always two action buttons, mirroring the catalog's active row. */}
      {isOneTime ? (
        <YStack gap="$3" marginTop="$2">
          {oneTimeDone ? (
            <XStack alignItems="center" gap={6}>
              <Check size={15} color="$success" />
              <Text fontFamily="$body" fontSize={13} color="$textTertiary">
                {t('quests.detail.markedDone', 'Marked done')}
              </Text>
            </XStack>
          ) : null}
          <XStack gap={10}>
            {/* Done → Undo (reverse the mark); not done → Pause (back to available). */}
            {oneTimeDone ? (
              <FooterButton
                icon={<Undo2 size={19} color="$primary" />}
                label={t('quests.action.undo', 'Undo')}
                color="$primary"
                borderColor="$primary"
                onPress={handle(onUndo)}
                testID="quest-detail-undo"
                accessibilityLabel={t('quests.action.undo', 'Undo')}
              />
            ) : (
              <FooterButton
                icon={<Pause size={19} color="$textMuted" />}
                label={t('quests.action.pause', 'Pause')}
                color="$textMuted"
                borderColor="$border"
                onPress={handle(onPause)}
                testID="quest-detail-pause"
                accessibilityLabel={t('quests.action.pause', 'Pause')}
              />
            )}
            <FooterButton
              icon={<Archive size={19} color="$textMuted" />}
              label={t('quests.action.archive', 'Archive')}
              color="$textMuted"
              borderColor="$border"
              onPress={handle(onArchive)}
              testID="quest-detail-archive"
              accessibilityLabel={t('quests.action.archive', 'Archive')}
            />
          </XStack>
        </YStack>
      ) : (
        <YStack gap="$3" marginTop="$2">
          <XStack alignItems="center" justifyContent="space-between">
            <QuestDots progress={progressReps} target={targetReps} />
            <XStack
              alignItems="center"
              gap={6}
              paddingVertical={6}
              paddingHorizontal={8}
              borderRadius="$2"
              opacity={progressReps === 0 ? 0.38 : 1}
              cursor={progressReps === 0 ? 'default' : 'pointer'}
              disabled={progressReps === 0}
              onPress={progressReps === 0 ? undefined : handle(onUndo)}
              accessibilityRole="button"
              accessibilityState={{ disabled: progressReps === 0 }}
              accessibilityLabel={t('quests.action.undoLast', 'Undo last')}
              testID="quest-detail-undo"
              {...{ 'data-testid': 'quest-detail-undo' }}>
              <Undo2 size={17} color="$primary" />
              <Text fontFamily="$body" fontSize={13} fontWeight="600" color="$primary">
                {t('quests.action.undoLast', 'Undo last')}
              </Text>
            </XStack>
          </XStack>
          {/* Complete → Archive + Repeat; in progress → Pause + Archive. */}
          <XStack gap={10}>
            {complete ? (
              <>
                <FooterButton
                  icon={<Archive size={19} color="$textMuted" />}
                  label={t('quests.action.archive', 'Archive')}
                  color="$textMuted"
                  borderColor="$border"
                  onPress={handle(onArchive)}
                  testID="quest-detail-archive"
                  accessibilityLabel={t('quests.action.archive', 'Archive')}
                />
                <FooterButton
                  icon={<RotateCcw size={19} color="$primary" />}
                  label={t('quests.action.repeat', 'Repeat')}
                  color="$primary"
                  borderColor="$primary"
                  onPress={handle(onRepeat)}
                  testID="quest-detail-repeat"
                  accessibilityLabel={t('quests.action.repeat', 'Repeat')}
                />
              </>
            ) : (
              <>
                <FooterButton
                  icon={<Pause size={19} color="$textMuted" />}
                  label={t('quests.action.pause', 'Pause')}
                  color="$textMuted"
                  borderColor="$border"
                  onPress={handle(onPause)}
                  testID="quest-detail-pause"
                  accessibilityLabel={t('quests.action.pause', 'Pause')}
                />
                <FooterButton
                  icon={<Archive size={19} color="$textMuted" />}
                  label={t('quests.action.archive', 'Archive')}
                  color="$textMuted"
                  borderColor="$border"
                  onPress={handle(onArchive)}
                  testID="quest-detail-archive"
                  accessibilityLabel={t('quests.action.archive', 'Archive')}
                />
              </>
            )}
          </XStack>
        </YStack>
      )}
    </BottomSheet>
  );
}

interface FooterButtonProps {
  icon: React.ReactNode;
  label: string;
  color: string;
  borderColor: string;
  onPress: () => void;
  testID: string;
  accessibilityLabel: string;
}

function FooterButton({
  icon,
  label,
  color,
  borderColor,
  onPress,
  testID,
  accessibilityLabel,
}: FooterButtonProps) {
  return (
    <XStack
      flex={1}
      minHeight={44}
      paddingVertical={13}
      paddingHorizontal="$3"
      borderRadius="$4"
      borderWidth={1.5}
      borderColor={borderColor}
      backgroundColor="transparent"
      alignItems="center"
      justifyContent="center"
      gap={8}
      cursor="pointer"
      pressStyle={{ backgroundColor: '$borderLight' }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      {...{ 'data-testid': testID }}>
      {icon}
      <Text fontFamily="$body" fontSize={13} fontWeight="600" color={color}>
        {label}
      </Text>
    </XStack>
  );
}
