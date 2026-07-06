import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { XStack, YStack, Stack, Text } from 'tamagui';
import { ChevronLeft, ClipboardPenLine, Compass, Archive } from '@tamagui/lucide-icons';
import { SegmentedControl, type SegmentOption, EmptyState, LoadingSkeleton } from '@/components/ui';
import { QuestCatalogRow } from '@/components/domain';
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

  const [tab, setTab] = useState<QuestTab>('available');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Rows whose NEW badge has been cleared by expanding them this session.
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  // Snapshot the seen set on first load so NEW badges stay visible this visit,
  // then mark everything currently unlocked as seen (clears the dashboard badge).
  const seenSnapshot = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!catalog || seenSnapshot.current !== null) return;
    seenSnapshot.current = new Set(useSeenQuestsStore.getState().seenIds);
    markSeen(catalog.map((q) => q.questId));
  }, [catalog, markSeen]);

  const toggleRow = (id: string) => {
    setExpandedId((cur) => (cur === id ? null : id));
    setOpenedIds((cur) => (cur.has(id) ? cur : new Set(cur).add(id)));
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

  // NEW until the user opens (expands) the row.
  const isNew = (q: UserQuestView) =>
    tab === 'available' &&
    seenSnapshot.current !== null &&
    !seenSnapshot.current.has(q.questId) &&
    !openedIds.has(q.questId);

  return (
    <YStack
      flex={1}
      backgroundColor="$background"
      testID="quests-catalog-container"
      {...{ 'data-testid': 'quests-catalog-container' }}>
      <YStack paddingTop="$8" paddingHorizontal="$5" paddingBottom="$3" gap="$4">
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
            hoverStyle={{ backgroundColor: 'rgba(78,138,150,0.18)' }}
            pressStyle={{ scale: 0.92 }}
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
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        testID="quests-list"
        data-testid="quests-list">
        {isPending ? (
          <YStack gap="$3" paddingTop="$3">
            <LoadingSkeleton size="card" />
            <LoadingSkeleton size="card" />
          </YStack>
        ) : rows.length === 0 ? (
          <EmptyState message={t(`quests.empty.${tab}`, 'Nothing here yet.')} icon={EMPTY_ICON[tab]} compact />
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
      </ScrollView>
    </YStack>
  );
}
