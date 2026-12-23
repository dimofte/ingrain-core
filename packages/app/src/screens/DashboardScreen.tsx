import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, Stack, YStack } from 'tamagui';
import {
  DashboardHero,
  DashboardQuestsSection,
  DashboardFooter,
  CourseProgressBar,
  QuestDetailSheet,
  // WelcomeSection,
} from '@/components/domain';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import { TriangleAlert } from '@tamagui/lucide-icons';
import type { UserQuestView } from '@/types/quest';
import { useDashboard } from '@/hooks/useDashboard';
import {
  useQuestCatalog,
  useLogQuestRep,
  useArchiveQuest,
  usePauseQuest,
  useUndoLastRep,
  useRepeatQuest,
} from '@/hooks/useQuests';
import { useUserStore } from '@/stores/useUserStore';
import { useSeenQuestsStore, newQuestCount } from '@/stores/useSeenQuestsStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { appOptions } from '@/configureApp';
import { TAB_ROUTES } from '@/constants/routes';

export default function DashboardScreen() {
  const router = useRouter();
  const { course } = appOptions();
  const { data, isPending, isError, refetch } = useDashboard(course.id);

  const userId = useUserStore((s) => s.user?.id);
  const { data: catalog } = useQuestCatalog();
  const seenIds = useSeenQuestsStore((s) => s.seenIds);
  const logRep = useLogQuestRep();
  const archive = useArchiveQuest();
  const pause = usePauseQuest();
  const undo = useUndoLastRep();
  const repeat = useRepeatQuest();

  const unlockedIds = (catalog ?? []).map((q) => q.questId);
  const newCount = newQuestCount(unlockedIds, new Set(seenIds));
  const run = (mutate: (v: { userId: string; questId: string }) => void) => (questId: string) => {
    if (userId) mutate({ userId, questId });
  };

  // Detail sheet is rendered at the screen root (below) so its backdrop covers
  // the whole screen — not clipped inside the dashboard ScrollView.
  const [detailQuest, setDetailQuest] = useState<UserQuestView | null>(null);

  // The hero shows the topic teaser only once the user knows what tapping it
  // does; until then it keeps the "tap to start/continue" prompt. The tap flag
  // is device-local, so a user arriving on a new device would lose it — having
  // finished the first section counts as engagement too and latches the flag.
  // That status is already in the dashboard's course-structure query, so this
  // costs no extra request.
  const hasEngagedWithHero = useSettingsStore((s) => s.hasEngagedWithHero);
  const setHeroEngaged = useSettingsStore((s) => s.setHeroEngaged);
  const firstSectionComplete = data?.sectionProgress[0]?.status === 'complete';

  useEffect(() => {
    if (firstSectionComplete && !hasEngagedWithHero) setHeroEngaged();
  }, [firstSectionComplete, hasEngagedWithHero, setHeroEngaged]);

  if (isPending) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        gap="$4"
        testID="dashboard-container"
        data-testid="dashboard-container">
        <YStack paddingTop="$6" gap="$2">
          <LoadingSkeleton size="sm" />
          <LoadingSkeleton size="lg" />
        </YStack>
        <LoadingSkeleton size="card" />
        <LoadingSkeleton size="card" />
        <LoadingSkeleton size="lg" />
      </YStack>
    );
  }

  if (isError || !data) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        gap="$4"
        testID="dashboard-container"
        data-testid="dashboard-container">
        <EmptyState
          message="Unable to load dashboard"
          description="Please try again."
          icon={TriangleAlert}
        />
        <Button
          onPress={refetch}
          backgroundColor="$primary"
          color="$textInverse"
          accessibilityLabel="Retry loading dashboard"
          testID="dashboard-retry-button"
          data-testid="dashboard-retry-button">
          Retry
        </Button>
      </YStack>
    );
  }

  // The hero looks backwards ('Latest topic') once the day's primer is anchored — not
  // the moment the primer itself ends, while its anchor is still the obvious next step.
  // The exempt opening arc never counts, so finishing 1.1 leaves the forward card too.
  const showLatestTopic = data.primersToday > 0 && !data.anchorPending && !!data.lastCompletedTopic;

  return (
    <Stack flex={1}>
      <ScrollView
        style={{ flex: 1, backgroundColor: '#fffcf9' }}
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }}
        showsHorizontalScrollIndicator={false}
        testID="dashboard-scroll"
        data-testid="dashboard-scroll">
        <YStack
          flex={1}
          backgroundColor="$background"
          padding="$5"
          paddingTop="$8"
          paddingBottom="$6"
          gap="$6"
          width="100%"
          maxWidth={768}
          testID="dashboard-container"
          data-testid="dashboard-container">
          {/* For now, hidding away the welcome section */}
          {/* {data.isFirstTimeUser && <WelcomeSection testID="welcome-section" />} */}

          {/* Hero and progress grouped with tighter spacing */}
          <YStack gap="$3">
            <DashboardHero
              lesson={data.currentLesson}
              topic={showLatestTopic ? data.lastCompletedTopic : data.currentTopic}
              variant={showLatestTopic ? 'latestTopic' : 'next'}
              atHardLimit={data.atHardLimit}
              onPress={() => {
                setHeroEngaged();
                router.push(TAB_ROUTES.LESSON_LIST as Href);
              }}
              isFirstTime={data.isFirstTimeUser}
              showTeaser={hasEngagedWithHero}
              testID="dashboard-hero-card"
            />

            {data.sectionProgress.length > 0 && (
              <CourseProgressBar
                courseName={course.title}
                progressPercent={data.stats.completionPercentage}
                sections={data.sectionProgress}
                currentSectionProgress={data.currentSectionProgress}
                testID="dashboard-progress-bar"
              />
            )}
          </YStack>

          <DashboardQuestsSection
            quests={data.activeQuests}
            newCount={newCount}
            canAdd={unlockedIds.length > 0}
            onAddPress={() => router.push(TAB_ROUTES.QUESTS as Href)}
            onStartLesson={() => router.push(TAB_ROUTES.LESSON_LIST as Href)}
            onLog={run(logRep.mutate)}
            onArchive={run(archive.mutate)}
            onOpenDetail={setDetailQuest}
            testID="dashboard-quests"
          />

          <DashboardFooter
            activeDays={data.activeDays}
            onSettingsPress={() => router.push('/settings' as Href)}
            testID="dashboard-footer"
          />
        </YStack>
      </ScrollView>

      <QuestDetailSheet
        quest={detailQuest}
        onClose={() => setDetailQuest(null)}
        onUndo={run(undo.mutate)}
        onPause={run(pause.mutate)}
        onArchive={run(archive.mutate)}
        onRepeat={run(repeat.mutate)}
      />
    </Stack>
  );
}
