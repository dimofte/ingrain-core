import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XStack, YStack, Stack, Text } from 'tamagui';
import { Sprout, ChevronRight } from '@tamagui/lucide-icons';
import type { UserQuestView } from '@/types/quest';
import { QuestCard } from './QuestCard';
import { QuestDetailSheet } from './QuestDetailSheet';

interface DashboardQuestsSectionProps {
  quests: UserQuestView[];
  /** Count of newly-unlocked, unseen quests (drives the Add-button badge). */
  newCount: number;
  onAddPress: () => void;
  onLog: (questId: string) => void;
  onArchive: (questId: string) => void;
  onPause: (questId: string) => void;
  onUndo: (questId: string) => void;
  testID?: string;
}

/**
 * Dashboard "Daily Practice" section: header, active quest cards (or empty
 * state), the Add button with an unlock badge, and the detail sheet. UI state
 * (which quest's detail sheet is open) is local; all writes flow through props.
 */
export function DashboardQuestsSection({
  quests,
  newCount,
  onAddPress,
  onLog,
  onArchive,
  onPause,
  onUndo,
  testID = 'dashboard-quests',
}: DashboardQuestsSectionProps) {
  const { t } = useTranslation();
  const [detailQuest, setDetailQuest] = useState<UserQuestView | null>(null);

  return (
    <YStack gap="$3" testID={testID} {...{ 'data-testid': testID }}>
      <XStack alignItems="center" gap="$2">
        <Text fontFamily="$heading" fontSize={19} fontWeight="600" color="$color">
          {t('dashboard.quests.title', 'Daily Practice')}
        </Text>
        <Sprout size={18} color="$success" />
      </XStack>

      {quests.length === 0 ? (
        <YStack
          backgroundColor="$backgroundCard"
          borderWidth={1}
          borderColor="$border"
          borderRadius={12}
          padding="$5"
          gap="$1"
          testID="dashboard-quests-empty"
          {...{ 'data-testid': 'dashboard-quests-empty' }}>
          <Text fontFamily="$body" fontSize={15} fontWeight="600" color="$color">
            {t('dashboard.quests.emptyTitle', 'Nothing in motion yet')}
          </Text>
          <Text fontFamily="$body" fontSize={13} color="$textMuted" lineHeight={20}>
            {t(
              'dashboard.quests.emptySub',
              'What you learn in lessons becomes skills to practice in real situations.'
            )}
          </Text>
        </YStack>
      ) : (
        <YStack>
          {quests.map((q) => (
            <QuestCard
              key={q.questId}
              quest={q}
              onLog={onLog}
              onArchive={onArchive}
              onOpenDetail={setDetailQuest}
            />
          ))}
        </YStack>
      )}

      <Stack
        onPress={onAddPress}
        cursor="pointer"
        flexDirection="row"
        alignItems="center"
        gap="$3"
        padding="$4"
        borderRadius={12}
        borderWidth={1}
        borderColor="$border"
        backgroundColor="$backgroundCard"
        pressStyle={{ borderColor: '$textTertiary' }}
        accessibilityRole="button"
        accessibilityLabel={t('dashboard.quests.addAccessibility', 'Add a skill to practice')}
        testID="add-quest-button"
        {...{ 'data-testid': 'add-quest-button' }}>
        <Stack
          width={35}
          height={35}
          borderRadius={999}
          alignItems="center"
          justifyContent="center"
          borderWidth={2}
          borderColor="$success"
          borderStyle="dashed">
          <Sprout size={16} color="$success" />
        </Stack>
        <Text flex={1} fontFamily="$body" fontSize={15} fontWeight="500" color="$textMuted">
          {t('dashboard.quests.addButton', 'Add a skill to practice')}
        </Text>
        {newCount > 0 && (
          <Stack
            backgroundColor="$accent"
            borderRadius={999}
            paddingHorizontal={8}
            paddingVertical={2}
            testID="quest-unlock-badge"
            {...{ 'data-testid': 'quest-unlock-badge' }}>
            <Text fontFamily="$body" fontSize={11} fontWeight="700" color="white">
              {t('dashboard.quests.newBadge', { count: newCount, defaultValue: '{{count}} new' })}
            </Text>
          </Stack>
        )}
        <ChevronRight size={18} color="$textTertiary" />
      </Stack>

      <QuestDetailSheet
        quest={detailQuest}
        onClose={() => setDetailQuest(null)}
        onUndo={onUndo}
        onPause={onPause}
        onArchive={onArchive}
      />
    </YStack>
  );
}
