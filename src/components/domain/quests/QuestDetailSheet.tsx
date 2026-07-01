import { Archive, Check, Lightbulb, Pause, Undo2 } from '@tamagui/lucide-icons';
import { useTranslation } from 'react-i18next';
import { Stack, Text, XStack, YStack } from 'tamagui';
import { isQuestComplete, type UserQuestView } from '@/types/quest';
import { QuestDots } from './QuestDots';

interface QuestDetailSheetProps {
  /** null => render nothing (sheet hidden). */
  quest: UserQuestView | null;
  onClose: () => void;
  onUndo: (questId: string) => void;
  onPause: (questId: string) => void;
  onArchive: (questId: string) => void;
}

/**
 * Presentational quest detail bottom sheet (design §6, `.bs-*`).
 * Custom backdrop + bottom-anchored sheet — same idiom as ExitConfirmationSheet
 * (there is no sheet library in this repo). Each action calls its prop then onClose.
 */
export function QuestDetailSheet({
  quest,
  onClose,
  onUndo,
  onPause,
  onArchive,
}: QuestDetailSheetProps) {
  const { t } = useTranslation();

  if (quest === null) return null;

  const { questId, lessonName, title, description, guidance, tips, questType, progressReps, targetReps } =
    quest;
  const complete = isQuestComplete(quest);
  const isOneTime = questType === 'one_time';
  const oneTimeDone = isOneTime && progressReps > 0;

  const handle = (fn: (id: string) => void) => () => {
    fn(questId);
    onClose();
  };

  return (
    <>
      {/* Backdrop — tap dismisses. */}
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.4)"
        cursor="pointer"
        onPress={onClose}
        accessibilityLabel={t('quests.detail.dismiss', 'Dismiss quest details')}
        testID="quest-detail-close"
        {...{ 'data-testid': 'quest-detail-close' }}
      />

      {/* Sheet content. */}
      <Stack
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$surface"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        paddingTop="$5"
        paddingBottom="$6"
        paddingHorizontal="$5"
        shadowColor="$textPrimary"
        shadowOpacity={0.18}
        shadowRadius={24}
        shadowOffset={{ width: 0, height: -4 }}
        gap="$4"
        testID="quest-detail-sheet"
        {...{ 'data-testid': 'quest-detail-sheet' }}>
        {/* Header: accent rail + lesson eyebrow + title. */}
        <XStack gap="$3">
          <Stack width={3} borderRadius={2} backgroundColor="$accentPale" alignSelf="stretch" />
          <YStack flex={1} gap={2}>
            {!!lessonName && (
              <Text fontFamily="$body" fontSize={12} fontWeight="400" color="$textTertiary" lineHeight={16}>
                {lessonName}
              </Text>
            )}
            <Text fontFamily="$body" fontSize={17} fontWeight="700" lineHeight={22} color="$color">
              {title}
            </Text>
          </YStack>
        </XStack>

        {description ? (
          <Text fontFamily="$body" fontSize={13} lineHeight={21} color="$textMuted">
            {description}
          </Text>
        ) : null}

        {guidance ? (
          <Text fontFamily="$body" fontSize={13} lineHeight={21} color="$textMuted">
            {guidance}
          </Text>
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
            <Text flex={1} fontFamily="$body" fontSize={13} lineHeight={20} color="$textMuted">
              {tip}
            </Text>
          </XStack>
        ))}

        {/* Footer. */}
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
              {/* Undo only makes sense once it's been marked done. */}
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
              ) : null}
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
            {complete ? (
              <FooterButton
                icon={<Archive size={19} color="$textMuted" />}
                label={t('quests.action.archive', 'Archive')}
                color="$textMuted"
                borderColor="$border"
                onPress={handle(onArchive)}
                testID="quest-detail-archive"
                accessibilityLabel={t('quests.action.archive', 'Archive')}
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
          </YStack>
        )}
      </Stack>
    </>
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
