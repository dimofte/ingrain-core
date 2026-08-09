import { Archive, Check, MoreHorizontal, Plus } from '@tamagui/lucide-icons';
import { useTranslation } from 'react-i18next';
import { Card, Text, XStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { ICON_BUTTON_PRESS_STYLE, SUBTLE_ICON_SHADOW } from '@/constants/shadows';
import { QUEST_DOT_CAP } from '@/lib/utils/questDots';
import { isQuestComplete, type UserQuestView } from '@/types/quest';
import { QuestDots } from './QuestDots';

interface QuestCardProps {
  quest: UserQuestView;
  /** + button (countable) / check (one-time). */
  onLog: (questId: string) => void;
  /** trash button. */
  onArchive: (questId: string) => void;
  /** ••• button. */
  onOpenDetail: (quest: UserQuestView) => void;
}

const ICON_SIZE = 35;

/**
 * Presentational daily-quest card (design §6, `.dp-task`). Props in, callbacks out.
 * Switches its footer on `questType` + completion state.
 */
export function QuestCard({ quest, onLog, onArchive, onOpenDetail }: QuestCardProps) {
  const { t } = useTranslation();
  const { questId, title, questType, progressReps } = quest;
  const complete = isQuestComplete(quest);
  const atCap = progressReps >= QUEST_DOT_CAP;
  const isOneTime = questType === 'one_time';
  const oneTimeDone = isOneTime && progressReps > 0;

  // ••• menu button — opens the detail sheet. Circular aegean tint disc (design .dp-help).
  const menuButton = (
    <XStack
      width={ICON_SIZE}
      height={ICON_SIZE}
      borderRadius={999}
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      backgroundColor="rgba(78,138,150,0.13)"
      {...SUBTLE_ICON_SHADOW}
      cursor="pointer"
      pressStyle={{ ...ICON_BUTTON_PRESS_STYLE, backgroundColor: 'rgba(78,138,150,0.22)' }}
      hoverStyle={{ backgroundColor: 'rgba(78,138,150,0.22)' }}
      onPress={() => onOpenDetail(quest)}
      accessibilityRole="button"
      accessibilityLabel={t('quests.action.options', 'Quest options')}
      testID={`quest-menu-${questId}`}
      {...{ 'data-testid': `quest-menu-${questId}` }}>
      <MoreHorizontal size={20} color="$primaryDark" />
    </XStack>
  );

  // Right-aligned action group: archive (when present) sits next to the ••• menu.
  const rightGroup = (showArchive: boolean) => (
    <XStack marginLeft="auto" alignItems="center" gap="$2" flexShrink={0}>
      {showArchive ? archiveButton : null}
      {menuButton}
    </XStack>
  );

  // archive button — circular neutral warm tint disc (design .dp-remove).
  const archiveButton = (
    <XStack
      width={ICON_SIZE}
      height={ICON_SIZE}
      borderRadius={999}
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      backgroundColor="rgba(122,106,95,0.12)"
      {...SUBTLE_ICON_SHADOW}
      cursor="pointer"
      pressStyle={{ ...ICON_BUTTON_PRESS_STYLE, backgroundColor: 'rgba(122,106,95,0.2)' }}
      hoverStyle={{ backgroundColor: 'rgba(122,106,95,0.2)' }}
      onPress={() => onArchive(questId)}
      accessibilityRole="button"
      accessibilityLabel={t('quests.action.archive', 'Archive')}
      testID={`quest-archive-${questId}`}
      {...{ 'data-testid': `quest-archive-${questId}` }}>
      <Archive size={16} color="$textSecondary" />
    </XStack>
  );

  return (
    <Card
      backgroundColor="$surface"
      borderRadius={12}
      padding="$4"
      borderWidth={1}
      borderColor="$border"
      marginBottom="$3"
      shadowColor="$textPrimary"
      shadowOpacity={0.05}
      shadowRadius={8}
      shadowOffset={{ width: 0, height: 2 }}
      testID={`quest-card-${questId}`}
      {...{ 'data-testid': `quest-card-${questId}` }}>
      <Markdown
        variant="inline"
        color="$color"
        fontSize={13}
        fontWeight="500"
        fontFamily="$body"
        lineHeight={20}>
        {title}
      </Markdown>

      <XStack alignItems="center" gap="$3" marginTop="$3">
        {isOneTime ? (
          <>
            <XStack
              width={ICON_SIZE}
              height={ICON_SIZE}
              borderRadius={999}
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              backgroundColor="$success"
              {...SUBTLE_ICON_SHADOW}
              opacity={oneTimeDone ? 0.38 : 1}
              cursor={oneTimeDone ? 'default' : 'pointer'}
              pressStyle={
                oneTimeDone
                  ? undefined
                  : { ...ICON_BUTTON_PRESS_STYLE, backgroundColor: '$successDark' }
              }
              disabled={oneTimeDone}
              onPress={oneTimeDone ? undefined : () => onLog(questId)}
              accessibilityRole="button"
              accessibilityState={{ disabled: oneTimeDone }}
              accessibilityLabel={t('quests.oneTime.markDone', 'Mark done')}
              testID={`quest-log-${questId}`}
              {...{ 'data-testid': `quest-log-${questId}` }}>
              <Check size={16} color="white" />
            </XStack>
            <Text
              fontSize={11}
              fontWeight="600"
              fontFamily="$body"
              letterSpacing={0.5}
              textTransform="uppercase"
              color={oneTimeDone ? '$successLight' : '$successDark'}>
              {oneTimeDone
                ? t('quests.oneTime.done', 'Nailed it')
                : t('quests.oneTime.todo', 'Your move')}
            </Text>
            {rightGroup(oneTimeDone)}
          </>
        ) : (
          <>
            <XStack
              width={ICON_SIZE}
              height={ICON_SIZE}
              borderRadius={999}
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              backgroundColor="$success"
              {...SUBTLE_ICON_SHADOW}
              opacity={atCap ? 0.38 : 1}
              cursor={atCap ? 'default' : 'pointer'}
              pressStyle={
                atCap ? undefined : { ...ICON_BUTTON_PRESS_STYLE, backgroundColor: '$successDark' }
              }
              disabled={atCap}
              onPress={atCap ? undefined : () => onLog(questId)}
              accessibilityRole="button"
              accessibilityState={{ disabled: atCap }}
              accessibilityLabel={t('quests.action.log', 'Log one rep')}
              testID={`quest-log-${questId}`}
              {...{ 'data-testid': `quest-log-${questId}` }}>
              <Plus size={20} color="white" />
            </XStack>
            <QuestDots progress={progressReps} target={quest.targetReps} />
            {rightGroup(complete)}
          </>
        )}
      </XStack>
    </Card>
  );
}
