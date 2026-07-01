import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XStack, YStack, Stack, Text } from 'tamagui';
import { Sprout, ChevronRight, ArrowUp } from '@tamagui/lucide-icons';
import type { UserQuestView } from '@/types/quest';
import { QuestCard } from './QuestCard';
import { QuestDetailSheet } from './QuestDetailSheet';

interface DashboardQuestsSectionProps {
  quests: UserQuestView[];
  /** Count of newly-unlocked, unseen quests (drives the Add-button badge). */
  newCount: number;
  /** Whether the user has any unlocked quests yet (else it's the first-run state). */
  canAdd: boolean;
  onAddPress: () => void;
  onStartLesson: () => void;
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
  canAdd,
  onAddPress,
  onStartLesson,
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
        <Sprout size={26} color="$success" style={{ marginTop: -3 }} />
        <Text fontFamily="$heading" fontSize={19} fontWeight="600" color="$color">
          {t('dashboard.quests.title', 'Daily Practice')}
        </Text>
      </XStack>

      {quests.length === 0 ? (
        <YStack
          backgroundColor="$surface"
          borderWidth={1}
          borderColor="$border"
          borderRadius={12}
          padding="$5"
          gap="$1"
          alignItems="center"
          testID="dashboard-quests-empty"
          {...{ 'data-testid': 'dashboard-quests-empty' }}>
          <Text
            fontFamily="$body"
            fontSize={15}
            fontWeight="600"
            color="$color"
            textAlign="center">
            {t('dashboard.quests.emptyTitle', 'Nothing in motion yet')}
          </Text>
          <Text
            fontFamily="$body"
            fontSize={13}
            color="$textMuted"
            lineHeight={20}
            textAlign="center">
            {t(
              'dashboard.quests.emptySub',
              'What you learn in lessons becomes skills to practice in real situations.'
            )}
          </Text>
          {!canAdd && (
            <XStack
              onPress={onStartLesson}
              cursor="pointer"
              alignItems="center"
              gap={5}
              marginTop="$3"
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.quests.startFirstLesson', 'Start your first lesson')}
              testID="start-first-lesson"
              {...{ 'data-testid': 'start-first-lesson' }}>
              <ArrowUp size={14} color="$primary" />
              <Text fontFamily="$body" fontSize={13} fontWeight="600" color="$primary">
                {t('dashboard.quests.startFirstLesson', 'Start your first lesson')}
              </Text>
            </XStack>
          )}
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
        onPress={canAdd ? onAddPress : undefined}
        cursor={canAdd ? 'pointer' : 'not-allowed'}
        opacity={canAdd ? 1 : 0.5}
        flexDirection="row"
        alignItems="center"
        gap="$3"
        padding="$4"
        borderRadius={12}
        borderWidth={1}
        borderColor="$border"
        backgroundColor="$surface"
        pressStyle={canAdd ? { borderColor: '$textTertiary' } : undefined}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canAdd }}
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
          borderStyle="dotted"
          borderColor={canAdd ? '$success' : '$textTertiary'}>
          <Sprout size={16} color={canAdd ? '$success' : '$textTertiary'} />
        </Stack>
        <Text
          flex={1}
          fontFamily="$body"
          fontSize={15}
          fontWeight="500"
          color={canAdd ? '$textMuted' : '$textTertiary'}>
          {t('dashboard.quests.addButton', 'Add a skill to practice')}
        </Text>
        {canAdd && newCount > 0 && (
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
