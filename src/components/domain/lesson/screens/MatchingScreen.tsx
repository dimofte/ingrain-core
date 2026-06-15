import { useState, useEffect } from 'react';
import { Pressable } from 'react-native';
import { Button, Stack, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { LessonProgressHeader } from '../LessonProgressHeader';

interface MatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

interface MatchingScreenProps {
  question: string;
  pairs: MatchingPair[];
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  onComplete: () => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

type ItemState = 'default' | 'selected' | 'error-flash' | 'matched';

export function MatchingScreen({
  question,
  pairs,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: MatchingScreenProps) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(new Set());
  const [errorItems, setErrorItems] = useState<Set<string>>(new Set());

  // Shuffle right items for variety
  const [rightItems] = useState(() =>
    pairs.map((p) => ({ id: p.rightId, text: p.rightText })).sort(() => Math.random() - 0.5)
  );

  const leftItems = pairs.map((p) => ({ id: p.leftId, text: p.leftText }));

  useEffect(() => {
    if (selectedLeft && selectedRight) {
      // Check if this is a correct match
      const pair = pairs.find((p) => p.leftId === selectedLeft && p.rightId === selectedRight);

      if (pair) {
        // Correct match
        setMatchedPairs((prev) => new Set([...prev, selectedLeft, selectedRight]));
        setSelectedLeft(null);
        setSelectedRight(null);
      } else {
        // Incorrect match - show error flash
        setErrorItems(new Set([selectedLeft, selectedRight]));

        // Reset after error flash (FR-028a: ~900ms = 60% of original 1500ms)
        const ERROR_FLASH_DURATION_MS = 900;
        setTimeout(() => {
          setErrorItems(new Set());
          setSelectedLeft(null);
          setSelectedRight(null);
        }, ERROR_FLASH_DURATION_MS);
      }
    }
  }, [selectedLeft, selectedRight, pairs]);

  const handleLeftClick = (id: string) => {
    if (matchedPairs.has(id) || errorItems.size > 0) return;
    setSelectedLeft(selectedLeft === id ? null : id);
  };

  const handleRightClick = (id: string) => {
    if (matchedPairs.has(id) || errorItems.size > 0) return;
    setSelectedRight(selectedRight === id ? null : id);
  };

  const getItemState = (id: string): ItemState => {
    if (matchedPairs.has(id)) return 'matched';
    if (errorItems.has(id)) return 'error-flash';
    if (id === selectedLeft || id === selectedRight) return 'selected';
    return 'default';
  };

  const allMatched = matchedPairs.size === pairs.length * 2;

  return (
    <Stack flex={1} backgroundColor="$background" padding="$5" paddingTop="$8">
      {/* Progress Header */}
      <LessonProgressHeader
        totalScreens={totalScreens}
        currentScreen={currentScreen}
        screenResults={screenResults}
        onClose={onClose}
      />

      {/* Retry Indicator (shown during same-lesson retry) */}
      {retryIndicator}

      {/* Question */}
      <Stack marginBottom="$6" paddingHorizontal="$2">
        <Markdown
          variant="inline"
          testID="matching-question"
          fontFamily="$heading"
          fontSize={20}
          fontWeight="500"
          lineHeight={28}
          color="$textPrimary">
          {question}
        </Markdown>
      </Stack>

      {/* Matching Area */}
      <XStack flex={1} gap="$5" paddingHorizontal="$2">
        {/* Left Column */}
        <YStack flex={1} gap="$3">
          {leftItems.map((item) => (
            <MatchItem
              key={item.id}
              text={item.text}
              state={getItemState(item.id)}
              onPress={() => handleLeftClick(item.id)}
              testID={`left-${item.id}`}
            />
          ))}
        </YStack>

        {/* Right Column */}
        <YStack flex={1} gap="$3">
          {rightItems.map((item) => (
            <MatchItem
              key={item.id}
              text={item.text}
              state={getItemState(item.id)}
              onPress={() => handleRightClick(item.id)}
              testID={`right-${item.id}`}
            />
          ))}
        </YStack>
      </XStack>

      {/* Continue Button */}
      <Stack paddingTop="$4">
        <Button
          backgroundColor={allMatched ? '$primary' : '$border'}
          color={allMatched ? 'white' : '$textTertiary'}
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          onPress={onComplete}
          disabled={!allMatched}
          cursor={allMatched ? 'pointer' : 'default'}
          hoverStyle={
            allMatched
              ? {
                  backgroundColor: '$primaryDark',
                }
              : {}
          }
          pressStyle={
            allMatched
              ? {
                  backgroundColor: '$primaryDark',
                }
              : {}
          }
          accessibilityLabel="Continue to next screen"
          data-testid="matching-continue-button">
          Continue
        </Button>
      </Stack>
    </Stack>
  );
}

interface MatchItemProps {
  text: string;
  state: ItemState;
  onPress: () => void;
  testID?: string;
}

function MatchItem({ text, state, onPress, testID }: MatchItemProps) {
  const backgroundColor =
    state === 'error-flash'
      ? '$accentBg'
      : state === 'selected'
        ? '$primaryBg'
        : state === 'matched'
          ? '$successBg'
          : '$surface';

  const borderColor =
    state === 'error-flash'
      ? '$accent'
      : state === 'selected'
        ? '$primary'
        : state === 'matched'
          ? '$border'
          : '$borderStrong';

  const borderWidth = state === 'error-flash' ? 2 : 1;

  const textColor =
    state === 'error-flash'
      ? '$accentDark'
      : state === 'matched'
        ? '$textSecondary'
        : '$textPrimary';

  const textWeight = state === 'error-flash' ? '600' : '400';

  const isInteractive = state === 'default' || state === 'selected';

  // Animation config: quick to error (150ms), slow return (300ms)
  // Using 'slower' (300ms) for return, 'quickest' (150ms) for error flash
  const animationSpeed = (state === 'error-flash' ? 'quickest' : 'slower') as any;

  const stateLabel =
    state === 'matched'
      ? 'Matched'
      : state === 'selected'
        ? 'Selected'
        : state === 'error-flash'
          ? 'Incorrect match'
          : 'Not selected';

  return (
    <Pressable
      onPress={onPress}
      disabled={!isInteractive}
      accessibilityLabel={`Match item: ${text}. ${stateLabel}`}
      accessibilityRole="button">
      <Stack
        paddingVertical="$3"
        paddingHorizontal="$4"
        backgroundColor={backgroundColor}
        borderWidth={borderWidth}
        borderColor={borderColor}
        borderRadius="$3"
        hoverStyle={
          isInteractive
            ? {
                borderColor: '$primaryPale',
                shadowColor: '$textPrimary',
                shadowOpacity: 0.04,
                shadowRadius: 2,
                shadowOffset: { width: 0, height: 1 },
              }
            : {}
        }
        animation={animationSpeed}
        data-testid={testID}>
        <Markdown
          variant="inline"
          fontSize={13}
          color={textColor}
          fontWeight={textWeight}
          fontFamily="$body"
          textAlign="left"
          userSelect="none">
          {text}
        </Markdown>
      </Stack>
    </Pressable>
  );
}
