import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { XStack, YStack, Stack, Text } from 'tamagui';
import { ChevronLeft, ClipboardPenLine, Compass, Archive } from '@tamagui/lucide-icons';
import { SegmentedControl, type SegmentOption, EmptyState, LoadingSkeleton } from '@/components/ui';
import { QuestCatalogRow } from '@/components/domain';
import { CONTENT_MAX_WIDTH } from '@/constants/layout';
import { ICON_BUTTON_PRESS_STYLE, SUBTLE_ICON_SHADOW } from '@/constants/shadows';
import {
  useQuestCatalog,
  useAddQuest,
  usePauseQuest,
  useArchiveQuest,
  useUnarchiveQuest,
  useRepeatQuest,
} from '@/hooks/useQuests';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSeenQuestsStore } from '@/stores/useSeenQuestsStore';
import type { UserQuestView } from '@/types/quest';

type QuestTab = 'available' | 'active' | 'archived';

const EMPTY_ICON: Record<QuestTab, typeof ClipboardPenLine> = {
  available: Compass,
  active: ClipboardPenLine,
  archived: Archive,
};

function sortRecentFirst(a: UserQuestView, b: UserQuestView): number {
  const ka = a.currentAddedAt ?? a.unlockedAt ?? '';
  const kb = b.currentAddedAt ?? b.unlockedAt ?? '';
  return kb.localeCompare(ka);
}

export default function QuestsCatalogScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.user?.id);
  const { data: catalog, isPending } = useQuestCatalog();
  const markSeen = useSeenQuestsStore((s) => s.markSeen);
  const seenIds = useSeenQuestsStore((s) => s.seenIds);
  const seen = useMemo(() => new Set(seenIds), [seenIds]);

  const [tab, setTab] = useState<QuestTab>('available');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Expanding a row acknowledges that quest: mark it seen (persisted), which
  // clears its NEW badge here and decrements the dashboard unlock badge. The
  // badge only clears once every new quest has been opened at least once.
  const toggleRow = (id: string) => {
    const willExpand = expandedId !== id;
    setExpandedId(willExpand ? id : null);
    if (willExpand) markSeen([id]);
  };

  const addQuest = useAddQuest();
  const pauseQuest = usePauseQuest();
  const archiveQuest = useArchiveQuest();
  const unarchiveQuest = useUnarchiveQuest();
  const repeatQuest = useRepeatQuest();
  const run = (mutate: (v: { userId: string; questId: string }) => void) => (questId: string) => {
    if (userId) mutate({ userId, questId });
  };

  const rows = useMemo(
    () => (catalog ?? []).filter((q) => q.status === tab).sort(sortRecentFirst),
    [catalog, tab]
  );

  const options: SegmentOption<QuestTab>[] = [
    { value: 'available', label: t('quests.filter.available', 'Available') },
    { value: 'active', label: t('quests.filter.active', 'Active') },
    { value: 'archived', label: t('quests.filter.archived', 'Archived') },
  ];

  // NEW until the user opens (expands) the row, which marks it seen.
  const isNew = (q: UserQuestView) => tab === 'available' && !seen.has(q.questId);

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      testID="quests-catalog-container"
      {...{ 'data-testid': 'quests-catalog-container' }}>
      {/* Header caps to the content width so it stays aligned with the list below. */}
      <YStack
        width="100%"
        maxWidth={CONTENT_MAX_WIDTH}
        alignSelf="center"
        paddingTop="$8"
        paddingHorizontal="$5"
        paddingBottom="$3"
        gap="$4">
        <XStack alignItems="center" gap="$3">
          <Stack
            onPress={() => router.back()}
            cursor="pointer"
            width={40}
            height={40}
            marginLeft={-6}
            borderRadius={999}
            backgroundColor="rgba(78,138,150,0.12)"
            alignItems="center"
            justifyContent="center"
            {...SUBTLE_ICON_SHADOW}
            hoverStyle={{ backgroundColor: 'rgba(78,138,150,0.18)' }}
            pressStyle={ICON_BUTTON_PRESS_STYLE}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            testID="quests-back-button"
            {...{ 'data-testid': 'quests-back-button' }}>
            <ChevronLeft size={22} color="$primary" />
          </Stack>
          <Text fontFamily="$heading" fontSize={22} fontWeight="600" color="$color">
            {t('quests.catalog.title', 'Daily Practice')}
          </Text>
        </XStack>
        <SegmentedControl options={options} value={tab} onChange={setTab} testID="quests-segment" />
      </YStack>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ alignItems: 'center', paddingBottom: 32 }}
        testID="quests-list"
        data-testid="quests-list">
        {/* Padding sits inside the cap so the rows line up with the header above,
            which insets its own content by the same $5 within its 768 box. */}
        <YStack width="100%" maxWidth={CONTENT_MAX_WIDTH} paddingHorizontal="$5">
          {isPending ? (
            <YStack gap="$3" paddingTop="$3">
              <LoadingSkeleton size="card" />
              <LoadingSkeleton size="card" />
            </YStack>
          ) : rows.length === 0 ? (
            <EmptyState
              message={t(`quests.empty.${tab}`, 'Nothing here yet.')}
              icon={EMPTY_ICON[tab]}
              compact
            />
          ) : (
            rows.map((q, i) => (
              <QuestCatalogRow
                key={q.questId}
                quest={q}
                tab={tab}
                expanded={expandedId === q.questId}
                onToggle={toggleRow}
                isNew={isNew(q)}
                isLast={i === rows.length - 1}
                onAdd={run(addQuest.mutate)}
                onPause={run(pauseQuest.mutate)}
                onArchive={run(archiveQuest.mutate)}
                onUnarchive={run(unarchiveQuest.mutate)}
                onRepeat={run(repeatQuest.mutate)}
              />
            ))
          )}
        </YStack>
      </ScrollView>
    </YStack>
  );
}
