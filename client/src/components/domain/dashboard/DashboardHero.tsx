import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import Svg, { Polygon } from 'react-native-svg';
import { Card, Text, YStack } from 'tamagui';
import type { DashboardLesson } from '@/types/dashboard';
import type { Topic } from '@/types';

/**
 * `next` — the original card: points forward at the topic the user is about to start.
 * `latestTopic` — on a day the user has already spent a primer (i.e. once the soft limit
 * starts to bite): points *backwards* at the last topic they opened, so the dashboard
 * invites letting it settle rather than pushing on. Deep teal and compact
 * (pacing-design.html §3). Both variants tap through to the lesson list.
 */
export type DashboardHeroVariant = 'next' | 'latestTopic';

const TEAL_GRADIENT = ['#3d7582', '#4e8a96'] as const;
const CORAL_GRADIENT = ['#e85d4c', '#f4978e'] as const;

interface DashboardHeroProps {
  lesson: DashboardLesson | null;
  /** Optional topic for displaying topic name and description */
  topic?: Topic | null;
  onPress: () => void;
  isFirstTime?: boolean;
  /**
   * Show the topic teaser instead of the generic prompt. Reserved for users who
   * already know what tapping the card does (see `DashboardScreen`). Ignored in the
   * `latestTopic` variant, where the teaser is the point of the card.
   */
  showTeaser?: boolean;
  variant?: DashboardHeroVariant;
  /**
   * `latestTopic` only: the day's two-topic primer budget is spent, so a topic with no
   * teaser falls back to "Let it settle." instead of the generic "tap to continue".
   */
  atHardLimit?: boolean;
  testID?: string;
}

export function DashboardHero({
  lesson,
  topic,
  onPress,
  isFirstTime = false,
  showTeaser = false,
  variant = 'next',
  atHardLimit = false,
  testID,
}: DashboardHeroProps) {
  const { t } = useTranslation();
  const isLatestTopic = variant === 'latestTopic';

  // Use topic info when available, show placeholder if topic is missing (per FR-020: never show lesson names)
  const title = topic?.name ?? t('dashboard.hero.title.default', 'Continue Learning');
  const genericPrompt = isFirstTime
    ? t('dashboard.hero.description.startJourney', 'Tap to start your learning journey.')
    : t('dashboard.hero.description.continueJourney', 'Tap to continue your learning journey.');
  const description = isLatestTopic
    ? (topic?.description ??
      (atHardLimit ? t('dashboard.hero.description.letItSettle', 'Let it settle.') : genericPrompt))
    : ((showTeaser ? topic?.description : null) ?? genericPrompt);
  const label = isLatestTopic
    ? t('dashboard.hero.label.latestTopic', 'Latest topic')
    : isFirstTime
      ? t('dashboard.hero.label.firstLesson', 'First Lesson')
      : t('dashboard.hero.label.continueLearning', 'Continue Learning');

  return (
    <Card
      backgroundColor="$primary"
      borderRadius={18}
      padding={isLatestTopic ? '$5' : '$6'}
      minHeight={isLatestTopic ? 112 : 160}
      overflow="hidden"
      position="relative"
      justifyContent="flex-end"
      // RNW renders the Card as a div, which would otherwise show a text caret.
      cursor="pointer"
      pressStyle={{ opacity: 0.92 }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        isLatestTopic
          ? t('dashboard.hero.accessibilityLabelLatestTopic', 'Latest topic: {{name}}', {
              name: title,
            })
          : t('dashboard.hero.accessibilityLabel', 'Continue Learning')
      }
      data-variant={variant}
      testID={testID}
      data-testid={testID}>
      <LinearGradient
        colors={[...(isLatestTopic ? TEAL_GRADIENT : CORAL_GRADIENT)]}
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
      {/* Outer Bookmark Decoration — scaled down on the compact card */}
      <YStack position="absolute" top={0} right={isLatestTopic ? 18 : 22} pointerEvents="none">
        <Svg
          height={isLatestTopic ? '44' : '58'}
          width={isLatestTopic ? '26' : '34'}
          viewBox="0 0 34 58">
          <Polygon points="0,0 34,0 34,58 17,49.3 0,58" fill="white" fillOpacity="0.12" />
        </Svg>
      </YStack>

      {/* Inner Bookmark Decoration */}
      <YStack position="absolute" top={0} right={isLatestTopic ? 22 : 28} pointerEvents="none">
        <Svg
          height={isLatestTopic ? '34' : '46'}
          width={isLatestTopic ? '17' : '22'}
          viewBox="0 0 22 46">
          <Polygon points="0,0 22,0 22,46 11,37.7 0,46" fill="white" fillOpacity="0.18" />
        </Svg>
      </YStack>

      {/* Corner Fold Decoration */}
      <YStack position="absolute" bottom={0} left={0} pointerEvents="none">
        <Svg
          height={isLatestTopic ? '36' : '50'}
          width={isLatestTopic ? '36' : '50'}
          viewBox="0 0 50 50">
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
        {/* Title - 24px per design; 19px on the compact 'Latest topic' card */}
        <Text
          color="$textInverse"
          fontSize={isLatestTopic ? 19 : 24}
          fontWeight="600"
          fontFamily="$heading"
          letterSpacing={-0.2}
          lineHeight={isLatestTopic ? 24 : 29}>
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
