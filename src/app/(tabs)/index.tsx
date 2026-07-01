import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, YStack } from 'tamagui';
import {
  DashboardHero,
  DashboardQuestsSection,
  DashboardFooter,
  CourseProgressBar,
  QuestUnlockedModal,
  // WelcomeSection,
} from '@/components/domain';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import { useDashboard } from '@/hooks/useDashboard';
import {
  useQuestCatalog,
  useLogQuestRep,
  useArchiveQuest,
  usePauseQuest,
  useUndoLastRep,
} from '@/hooks/useQuests';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSeenQuestsStore, newQuestCount } from '@/stores/useSeenQuestsStore';
import { useQuestAnnounceStore } from '@/stores/useQuestAnnounceStore';
import { COURSE_ID, COURSE_TITLE } from '@/constants/courses';
import { TAB_ROUTES } from '@/constants/routes';

export default function DashboardScreen() {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useDashboard(COURSE_ID);

  const userId = useAuthStore((s) => s.user?.id);
  const { data: catalog } = useQuestCatalog();
  const seenIds = useSeenQuestsStore((s) => s.seenIds);
  const logRep = useLogQuestRep();
  const archive = useArchiveQuest();
  const pause = usePauseQuest();
  const undo = useUndoLastRep();

  const unlockedIds = (catalog ?? []).map((q) => q.questId);
  const newCount = newQuestCount(unlockedIds, new Set(seenIds));
  const run = (mutate: (v: { userId: string; questId: string }) => void) => (questId: string) => {
    if (userId) mutate({ userId, questId });
  };

  // Post-lesson unlock modal: shown only after a lesson completion that left
  // newly-unlocked unseen quests. "Check it out" → catalog (marks them seen);
  // "Not now" keeps the badge.
  const pendingUnlock = useQuestAnnounceStore((s) => s.pendingUnlock);
  const setPendingUnlock = useQuestAnnounceStore((s) => s.setPendingUnlock);
  const [unlockModalVisible, setUnlockModalVisible] = useState(false);
  useEffect(() => {
    if (pendingUnlock && newCount > 0) {
      setUnlockModalVisible(true);
      setPendingUnlock(false);
    } else if (pendingUnlock) {
      // Completion left nothing new to show — clear the flag without a modal.
      setPendingUnlock(false);
    }
  }, [pendingUnlock, newCount, setPendingUnlock]);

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
        <EmptyState message="Unable to load dashboard" description="Please try again." />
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

  return (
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
            topic={data.currentTopic}
            onPress={() => router.push(TAB_ROUTES.LESSON_LIST as Href)}
            isFirstTime={data.isFirstTimeUser}
            testID="dashboard-hero-card"
          />

          {data.sectionProgress.length > 0 && (
            <CourseProgressBar
              courseName={COURSE_TITLE}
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
          onPause={run(pause.mutate)}
          onUndo={run(undo.mutate)}
          testID="dashboard-quests"
        />

        <DashboardFooter
          activeDays={data.activeDays}
          onSettingsPress={() => router.push('/settings' as Href)}
          testID="dashboard-footer"
        />
      </YStack>

      <QuestUnlockedModal
        visible={unlockModalVisible}
        questCount={newCount}
        onView={() => {
          setUnlockModalVisible(false);
          router.push(TAB_ROUTES.QUESTS as Href);
        }}
        onDismiss={() => setUnlockModalVisible(false)}
      />
    </ScrollView>
  );
}
