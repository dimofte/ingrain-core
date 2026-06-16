import { useState } from 'react';
import { Button, ScrollView, Stack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { LessonProgressHeader } from '../LessonProgressHeader';
import { ExerciseOption, OptionState } from './ExerciseOption';
import { FeedbackSheet } from '../sheets';

interface MCQOption {
  id: string;
  text: string;
  isCorrect: boolean;
  /** Feedback shown when this option is selected incorrectly (FR-025) */
  feedback?: string;
}

interface MCQScreenProps {
  question: string;
  options: MCQOption[];
  correctFeedback: string;
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  /** Called when user continues from feedback. Passes correctness and selected option ID. */
  onComplete: (isCorrect: boolean, selectedAnswer?: unknown) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

export function MCQScreen({
  question,
  options,
  correctFeedback,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: MCQScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const handleCheck = () => {
    if (!selectedId) return;

    const selected = options.find((opt) => opt.id === selectedId);
    if (selected) {
      setIsCorrect(selected.isCorrect);
      setShowFeedback(true);
    }
  };

  const getOptionState = (option: MCQOption): OptionState => {
    if (!showFeedback) {
      return option.id === selectedId ? 'selected' : 'default';
    }

    if (option.id === selectedId) {
      return option.isCorrect ? 'correct' : 'incorrect';
    }

    if (!isCorrect && option.isCorrect) {
      return 'show-correct';
    }

    return 'default';
  };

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
            testID="mcq-question"
            fontFamily="$heading"
            fontSize={20}
            fontWeight="500"
            lineHeight={28}
            color="$textPrimary">
            {question}
          </Markdown>
        </Stack>

        {/* Options */}
        <ScrollView flex={1} showsVerticalScrollIndicator={false}>
          <YStack gap="$3" marginBottom="$6" paddingHorizontal="$2">
            {options.map((option) => (
              <ExerciseOption
                key={option.id}
                text={option.text}
                state={getOptionState(option)}
                onPress={() => !showFeedback && setSelectedId(option.id)}
                testID={`option-${option.id}`}
                disabled={showFeedback}
              />
            ))}
          </YStack>
        </ScrollView>

        {/* Check Button (only visible before feedback) */}
        {!showFeedback && (
          <Stack paddingTop="$4">
            <Button
              backgroundColor="$primary"
              color="white"
              fontSize={15}
              fontWeight="600"
              fontFamily="$body"
              paddingVertical="$4"
              borderRadius="$3"
              onPress={handleCheck}
              disabled={!selectedId}
              opacity={selectedId ? 1 : 0.5}
              hoverStyle={
                selectedId
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              pressStyle={
                selectedId
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              accessibilityLabel="Check your answer"
              data-testid="mcq-check-button">
              Check
            </Button>
          </Stack>
        )}
      </Stack>

      {/* Feedback Sheet */}
      {showFeedback && (
        <FeedbackSheet
          type={isCorrect ? 'success' : 'error'}
          onContinue={() => onComplete(isCorrect, selectedId)}
          testID="mcq-feedback">
          <Markdown
            variant="block"
            fontSize={14}
            lineHeight={21}
            color={isCorrect ? '$successDark' : '$accentDark'}
            fontFamily="$body">
            {isCorrect
              ? correctFeedback
              : (options.find((opt) => opt.id === selectedId)?.feedback ?? 'Try again!')}
          </Markdown>
        </FeedbackSheet>
      )}
    </Stack>
  );
}
