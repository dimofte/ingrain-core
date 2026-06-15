import { useState, useMemo } from 'react';
import { Pressable } from 'react-native';
import { Button, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { LessonProgressHeader } from '../LessonProgressHeader';
import { FeedbackSheet } from '../sheets';

/**
 * Fisher-Yates shuffle algorithm for randomizing array order.
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

interface OrderingPhrase {
  id: string;
  text: string;
  correctOrder: number;
}

interface OrderingScreenProps {
  question: string;
  phrases: OrderingPhrase[];
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  onComplete: (isCorrect: boolean) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

export function OrderingScreen({
  question,
  phrases,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: OrderingScreenProps) {
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  // Randomize phrase order on mount (stable across re-renders)
  const shuffledPhrases = useMemo(() => shuffleArray(phrases), [phrases]);

  const handlePhraseClick = (id: string) => {
    if (showFeedback) return;

    setSelectedOrder((prev) => {
      if (prev.includes(id)) {
        // Remove only this fragment
        return prev.filter((phraseId) => phraseId !== id);
      } else {
        // Add to order
        return [...prev, id];
      }
    });
  };

  const handleCheck = () => {
    // Check if order is correct
    const sortedPhrases = [...phrases].sort((a, b) => a.correctOrder - b.correctOrder);
    const correctOrder = sortedPhrases.map((p) => p.id);

    const correct =
      selectedOrder.length === correctOrder.length &&
      selectedOrder.every((id, index) => id === correctOrder[index]);

    setIsCorrect(correct);
    setShowFeedback(true);
  };

  const getOrderNumber = (phraseId: string): number | null => {
    const index = selectedOrder.indexOf(phraseId);
    return index >= 0 ? index + 1 : null;
  };

  const isUsed = (phraseId: string) => selectedOrder.includes(phraseId);

  const canCheck = selectedOrder.length === phrases.length;

  return (
    <Stack flex={1} backgroundColor="$background" position="relative">
      <Stack flex={1} padding="$5" paddingTop="$8" paddingBottom={showFeedback ? 0 : '$5'}>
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
            testID="ordering-question"
            fontFamily="$heading"
            fontSize={20}
            fontWeight="500"
            lineHeight={28}
            color="$textPrimary">
            {question}
          </Markdown>
        </Stack>

        <YStack flex={1} gap="$5" paddingHorizontal="$2">
          {/* Answer Area - Notebook ruled lines */}
          <Stack>
            <Text
              fontSize={12}
              fontWeight="500"
              color="$textTertiary"
              textTransform="uppercase"
              letterSpacing={0.6}
              marginBottom="$2"
              fontFamily="$body">
              Your answer
            </Text>
            {/* Notebook lined area - cross-platform using Stack borders */}
            <Stack
              minHeight={100}
              padding="$4"
              paddingLeft="$5"
              position="relative"
              backgroundColor="$background">
              {/* Ruled lines - rendered as absolute-positioned horizontal lines */}
              {[0, 1, 2, 3].map((lineIndex) => (
                <Stack
                  key={lineIndex}
                  position="absolute"
                  left={0}
                  right={0}
                  height={1}
                  backgroundColor="$borderLight"
                  top={14 + lineIndex * 27}
                />
              ))}
              <Text
                fontFamily="$heading"
                fontStyle="italic"
                fontSize={16}
                lineHeight={27}
                color="$textPrimary"
                data-testid="ordering-answer">
                {selectedOrder.map((id, index) => {
                  const phrase = phrases.find((p) => p.id === id);
                  return (
                    <Text
                      key={id}
                      fontFamily="$heading"
                      fontStyle="italic"
                      fontSize={16}
                      lineHeight={27}
                      color="$textPrimary"
                      cursor="pointer"
                      hoverStyle={{ backgroundColor: '$primaryPale' }}
                      borderRadius={2}
                      onPress={() => handlePhraseClick(id)}>
                      <Markdown
                        variant="inline"
                        fontFamily="$heading"
                        fontStyle="italic"
                        fontSize={16}
                        lineHeight={27}
                        color="$textPrimary">
                        {phrase?.text ?? ''}
                      </Markdown>
                      {index < selectedOrder.length - 1 ? ' ' : ''}
                    </Text>
                  );
                })}
              </Text>
            </Stack>
          </Stack>

          {/* Word Bank - shuffled to randomize initial order */}
          <XStack flexWrap="wrap" gap="$2" justifyContent="center">
            {shuffledPhrases.map((phrase) => {
              const orderNum = getOrderNumber(phrase.id);
              const used = isUsed(phrase.id);

              return (
                <Pressable
                  key={phrase.id}
                  onPress={() => handlePhraseClick(phrase.id)}
                  disabled={showFeedback}
                  accessibilityLabel={`Phrase: ${phrase.text}. ${isUsed(phrase.id) ? `Selected as number ${getOrderNumber(phrase.id)}` : 'Not selected'}`}
                  accessibilityRole="button">
                  <Stack
                    paddingVertical="$2"
                    paddingHorizontal="$3"
                    backgroundColor={used ? '$borderLight' : '$surface'}
                    borderWidth={1}
                    borderColor={used ? '$border' : '$borderStrong'}
                    borderRadius="$3"
                    position="relative"
                    hoverStyle={
                      !used && !showFeedback
                        ? {
                            borderColor: '$primaryPale',
                            shadowColor: '$textPrimary',
                            shadowOpacity: 0.04,
                            shadowRadius: 2,
                            shadowOffset: { width: 0, height: 1 },
                          }
                        : {}
                    }
                    data-testid={`phrase-${phrase.id}`}>
                    <Markdown
                      variant="inline"
                      fontSize={14}
                      color={used ? '$textTertiary' : '$textPrimary'}
                      fontFamily="$body"
                      userSelect="none">
                      {phrase.text}
                    </Markdown>

                    {/* Order badge */}
                    {orderNum && (
                      <Stack
                        position="absolute"
                        top={-8}
                        right={-8}
                        width={20}
                        height={20}
                        backgroundColor="$primary"
                        borderRadius={50}
                        alignItems="center"
                        justifyContent="center">
                        <Text fontSize={11} fontWeight="600" color="white" fontFamily="$body">
                          {orderNum}
                        </Text>
                      </Stack>
                    )}
                  </Stack>
                </Pressable>
              );
            })}
          </XStack>
        </YStack>

        {/* Check Button */}
        {!showFeedback && (
          <Stack paddingTop="$4">
            <Button
              backgroundColor={canCheck ? '$primary' : '$border'}
              color={canCheck ? 'white' : '$textTertiary'}
              fontSize={15}
              fontWeight="600"
              fontFamily="$body"
              paddingVertical="$4"
              borderRadius="$3"
              onPress={handleCheck}
              disabled={!canCheck}
              cursor={canCheck ? 'pointer' : 'default'}
              hoverStyle={
                canCheck
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              pressStyle={
                canCheck
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              accessibilityLabel="Check the order"
              data-testid="ordering-check-button">
              Check
            </Button>
          </Stack>
        )}
      </Stack>

      {/* Feedback Sheet */}
      {showFeedback && (
        <FeedbackSheet
          type={isCorrect ? 'success' : 'error'}
          onContinue={() => onComplete(isCorrect)}
          testID="ordering-feedback">
          {isCorrect ? (
            <Text fontSize={16} fontWeight="600" color="$successDark" fontFamily="$body">
              Correct!
            </Text>
          ) : (
            <YStack gap="$2">
              <Text fontSize={14} fontWeight="600" color="$accentDark" fontFamily="$body">
                The correct order is:
              </Text>
              <YStack gap="$2" marginTop="$2">
                {[...phrases]
                  .sort((a, b) => a.correctOrder - b.correctOrder)
                  .map((phrase, index) => (
                    <XStack
                      key={phrase.id}
                      gap="$2"
                      alignItems="flex-start"
                      paddingVertical="$2"
                      borderBottomWidth={index < phrases.length - 1 ? 1 : 0}
                      borderBottomColor="rgba(212, 99, 73, 0.15)">
                      <Stack
                        width={20}
                        height={20}
                        backgroundColor="$accent"
                        borderRadius={50}
                        alignItems="center"
                        justifyContent="center">
                        <Text fontSize={11} fontWeight="600" color="white" fontFamily="$body">
                          {index + 1}
                        </Text>
                      </Stack>
                      <Markdown
                        variant="inline"
                        flex={1}
                        fontSize={13}
                        color="$accentDark"
                        fontFamily="$body"
                        lineHeight={20}>
                        {phrase.text}
                      </Markdown>
                    </XStack>
                  ))}
              </YStack>
            </YStack>
          )}
        </FeedbackSheet>
      )}
    </Stack>
  );
}
