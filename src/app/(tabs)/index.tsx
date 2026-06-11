import { ScrollView } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Button, YStack } from 'tamagui';
import {
  DashboardHero,
  PracticeCard,
  DashboardFooter,
  CourseProgressBar,
  // WelcomeSection,
} from '@/components/domain';
import { EmptyState, LoadingSkeleton } from '@/components/ui';
import { useDashboard } from '@/hooks/useDashboard';
import { ACTIVE_LISTENING_COURSE_ID, ACTIVE_LISTENING_COURSE_TITLE } from '@/constants/courses';
import { TAB_ROUTES } from '@/constants/routes';

export default function DashboardScreen() {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useDashboard(ACTIVE_LISTENING_COURSE_ID);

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
              courseName={ACTIVE_LISTENING_COURSE_TITLE}
              progressPercent={data.stats.completionPercentage}
              sections={data.sectionProgress}
              currentSectionProgress={data.currentSectionProgress}
              testID="dashboard-progress-bar"
            />
          )}
        </YStack>

        <PracticeCard
          practice={data.currentPractice}
          isFirstTime={data.isFirstTimeUser}
          testID="practice-card"
        />

        <DashboardFooter
          activeDays={data.activeDays}
          onSettingsPress={() => router.push('/settings' as Href)}
          testID="dashboard-footer"
        />
      </YStack>
    </ScrollView>
  );
}
