import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import Svg, { Polygon } from 'react-native-svg';
import { Card, Text, YStack } from 'tamagui';
import type { DashboardLesson } from '@/types/dashboard';
import type { Topic } from '@/types';

interface DashboardHeroProps {
  lesson: DashboardLesson | null;
  /** Optional topic for displaying topic name and description */
  topic?: Topic | null;
  onPress: () => void;
  isFirstTime?: boolean;
  /**
   * Show the topic teaser instead of the generic prompt. Reserved for users who
   * already know what tapping the card does (see `DashboardScreen`).
   */
  showTeaser?: boolean;
  testID?: string;
}

export function DashboardHero({
  lesson,
  topic,
  onPress,
  isFirstTime = false,
  showTeaser = false,
  testID,
}: DashboardHeroProps) {
  const { t } = useTranslation();

  // Use topic info when available, show placeholder if topic is missing (per FR-020: never show lesson names)
  const title = topic?.name ?? t('dashboard.hero.title.default', 'Continue Learning');
  const description =
    (showTeaser ? topic?.description : null) ??
    (isFirstTime
      ? t('dashboard.hero.description.startJourney', 'Tap to start your learning journey.')
      : t('dashboard.hero.description.continueJourney', 'Tap to continue your learning journey.'));
  const label = isFirstTime
    ? t('dashboard.hero.label.firstLesson', 'First Lesson')
    : t('dashboard.hero.label.continueLearning', 'Continue Learning');

  return (
    <Card
      backgroundColor="$primary"
      borderRadius={18}
      padding="$6"
      minHeight={160}
      overflow="hidden"
      position="relative"
      justifyContent="flex-end"
      pressStyle={{ opacity: 0.92 }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('dashboard.hero.accessibilityLabel', 'Continue Learning')}
      testID={testID}
      data-testid={testID}>
      <LinearGradient
        colors={['#e85d4c', '#f4978e']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        pointerEvents="none"
      />
      {/* Outer Bookmark Decoration */}
      <YStack position="absolute" top={0} right={22} pointerEvents="none">
        <Svg height="58" width="34" viewBox="0 0 34 58">
          <Polygon points="0,0 34,0 34,58 17,49.3 0,58" fill="white" fillOpacity="0.12" />
        </Svg>
      </YStack>

      {/* Inner Bookmark Decoration */}
      <YStack position="absolute" top={0} right={28} pointerEvents="none">
        <Svg height="46" width="22" viewBox="0 0 22 46">
          <Polygon points="0,0 22,0 22,46 11,37.7 0,46" fill="white" fillOpacity="0.18" />
        </Svg>
      </YStack>

      {/* Corner Fold Decoration */}
      <YStack position="absolute" bottom={0} left={0} pointerEvents="none">
        <Svg height="50" width="50" viewBox="0 0 50 50">
          <Polygon points="0,0 50,0 0,50" fill="white" fillOpacity="0.1" />
        </Svg>
      </YStack>

      <YStack gap="$2">
        {/* Label - text-xs (11px) per design, Inter font */}
        <Text
          color="$textInverse"
          fontSize={11}
          fontWeight="600"
          fontFamily="$body"
          letterSpacing={1.3}
          textTransform="uppercase"
          opacity={0.85}>
          {label}
        </Text>
        {/* Title - text-2xl (24px) per design, Newsreader font */}
        <Text
          color="$textInverse"
          fontSize={24}
          fontWeight="600"
          fontFamily="$heading"
          letterSpacing={-0.2}
          lineHeight={29}>
          {title}
        </Text>
        {/* Description - text-sm (13px) per design, Inter font */}
        <Text color="$textInverse" fontSize={13} fontFamily="$body" opacity={0.85}>
          {description}
        </Text>
      </YStack>
    </Card>
  );
}
