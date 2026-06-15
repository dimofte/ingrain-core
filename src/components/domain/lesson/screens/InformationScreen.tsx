import { useState } from 'react';
import { Button, ScrollView, Stack, Text, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { LessonProgressHeader } from '../LessonProgressHeader';

interface InformationScreenProps {
  /** Optional title - some screens have no title (FR-002) */
  title?: string;
  paragraphs: string[];
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  onContinue: () => void;
  onClose?: () => void;
}

export function InformationScreen({
  title,
  paragraphs,
  totalScreens,
  currentScreen,
  screenResults,
  onContinue,
  onClose,
}: InformationScreenProps) {
  const [revealedCount, setRevealedCount] = useState(1);

  const handleTap = () => {
    if (revealedCount < paragraphs.length) {
      setRevealedCount((prev) => prev + 1);
    }
  };

  const allRevealed = revealedCount >= paragraphs.length;

  return (
    <Stack flex={1} backgroundColor="$background" padding="$5" paddingTop="$8">
      {/* Progress Header */}
      <LessonProgressHeader
        totalScreens={totalScreens}
        currentScreen={currentScreen}
        screenResults={screenResults}
        onClose={onClose}
      />

      <YStack
        flex={1}
        gap="$4"
        onPress={allRevealed ? undefined : handleTap}
        cursor={allRevealed ? 'default' : 'pointer'}
        accessibilityLabel={allRevealed ? undefined : 'Tap to reveal next paragraph'}
        data-testid="info-screen-pressable">
        {/* Title - conditionally rendered per FR-002 */}
        {title && (
          <Text
            fontFamily="$heading"
            fontSize={24}
            fontWeight="600"
            lineHeight={31.2}
            color="$textPrimary"
            letterSpacing={-0.48}
            marginBottom="$5"
            paddingHorizontal="$2"
            data-testid="info-screen-title">
            {title}
          </Text>
        )}

        {/* Paragraphs */}
        <ScrollView flex={1} showsVerticalScrollIndicator={false}>
          <YStack gap="$4" paddingHorizontal="$2">
            {paragraphs.map((paragraph, index) => {
              const isRevealed = index < revealedCount;
              const isCurrent = index === revealedCount - 1;

              return (
                <YStack
                  key={index}
                  paddingLeft="$3"
                  borderLeftWidth={3}
                  borderLeftColor={isCurrent ? '$primary' : 'transparent'}
                  opacity={isRevealed ? 1 : 0}
                  animation="quick"
                  data-testid={`info-paragraph-${index}`}>
                  <Markdown
                    variant="block"
                    fontSize={15}
                    lineHeight={25.5}
                    color="$textSecondary"
                    fontFamily="$body">
                    {paragraph}
                  </Markdown>
                </YStack>
              );
            })}
          </YStack>
        </ScrollView>

        {/* Navigation Footer */}
        <YStack gap="$3" paddingTop="$4">
          {!allRevealed && (
            <Text
              fontSize={13}
              color="$textTertiary"
              textAlign="center"
              paddingVertical="$2"
              letterSpacing={0.13}
              fontFamily="$body"
              data-testid="tap-hint">
              Tap anywhere to continue reading
            </Text>
          )}
          <Button
            backgroundColor={allRevealed ? '$primary' : '$border'}
            color={allRevealed ? 'white' : '$textTertiary'}
            fontSize={15}
            fontWeight="600"
            fontFamily="$body"
            paddingVertical="$4"
            borderRadius="$3"
            onPress={onContinue}
            disabled={!allRevealed}
            cursor={allRevealed ? 'pointer' : 'default'}
            hoverStyle={
              allRevealed
                ? {
                    backgroundColor: '$primaryDark',
                  }
                : {}
            }
            pressStyle={
              allRevealed
                ? {
                    backgroundColor: '$primaryDark',
                  }
                : {}
            }
            data-testid="info-continue-button">
            Continue
          </Button>
        </YStack>
      </YStack>
    </Stack>
  );
}
