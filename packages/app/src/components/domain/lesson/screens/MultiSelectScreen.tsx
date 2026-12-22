import { useState } from 'react';
import { Button, ScrollView, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import { LessonProgressHeader } from '../LessonProgressHeader';
import { ExerciseOption, OptionState } from './ExerciseOption';
import { FeedbackSheet } from '../sheets';

interface MultiSelectOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback?: string;
}

interface MultiSelectScreenProps {
  question: string;
  hint?: string;
  options: MultiSelectOption[];
  correctFeedback: string;
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  onComplete: (isCorrect: boolean) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

export function MultiSelectScreen({
  question,
  hint = 'Select all that apply',
  options,
  correctFeedback,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: MultiSelectScreenProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showFeedback, setShowFeedback] = useState(false);
  const [isAllCorrect, setIsAllCorrect] = useState(false);

  const toggleOption = (id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleCheck = () => {
    if (selectedIds.size === 0) return;

    // Check if all selected are correct and all correct are selected
    const correctIds = new Set(options.filter((opt) => opt.isCorrect).map((opt) => opt.id));
    const allCorrectSelected = Array.from(correctIds).every((id) => selectedIds.has(id));
    const noIncorrectSelected = Array.from(selectedIds).every((id) => correctIds.has(id));

    setIsAllCorrect(allCorrectSelected && noIncorrectSelected);
    setShowFeedback(true);
  };

  const getOptionState = (option: MultiSelectOption): OptionState => {
    if (!showFeedback) {
      return selectedIds.has(option.id) ? 'selected' : 'default';
    }

    const isSelected = selectedIds.has(option.id);

    if (isSelected && option.isCorrect) {
      return 'correct';
    }

    if (isSelected && !option.isCorrect) {
      return 'incorrect';
    }

    if (!isSelected && option.isCorrect) {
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
          <Stack marginBottom="$2">
            <Markdown
              variant="inline"
              testID="multiselect-question"
              fontFamily="$heading"
              fontSize={20}
              fontWeight="500"
              lineHeight={28}
              color="$textPrimary">
              {question}
            </Markdown>
          </Stack>
          <Text
            fontSize={13}
            color="$textTertiary"
            fontFamily="$body"
            data-testid="multiselect-hint">
            {hint}
          </Text>
        </Stack>

        {/* Options */}
        <ScrollView flex={1} showsVerticalScrollIndicator={false}>
          <YStack gap="$3" marginBottom="$6" paddingHorizontal="$2">
            {options.map((option) => (
              <ExerciseOption
                key={option.id}
                text={option.text}
                state={getOptionState(option)}
                multiSelect
                onPress={() => !showFeedback && toggleOption(option.id)}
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
              disabled={selectedIds.size === 0}
              opacity={selectedIds.size > 0 ? 1 : 0.5}
              hoverStyle={
                selectedIds.size > 0
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              pressStyle={
                selectedIds.size > 0
                  ? {
                      backgroundColor: '$primaryDark',
                    }
                  : {}
              }
              accessibilityLabel="Check your answers"
              data-testid="multiselect-check-button">
              Check
            </Button>
          </Stack>
        )}
      </Stack>

      {/* Feedback Sheet */}
      {showFeedback && (
        <FeedbackSheet
          type={isAllCorrect ? 'success' : 'error'}
          onContinue={() => onComplete(isAllCorrect)}
          testID="multiselect-feedback">
          {isAllCorrect ? (
            <Markdown
              variant="block"
              fontSize={14}
              lineHeight={21}
              color="$successDark"
              fontFamily="$body">
              {correctFeedback}
            </Markdown>
          ) : (
            <YStack gap="$2">
              {/* Show feedback for missed correct options */}
              {options
                .filter((opt) => opt.isCorrect && !selectedIds.has(opt.id))
                .map((opt) => (
                  <XStack key={opt.id} gap="$1.5" alignItems="flex-start">
                    <Text fontSize={13} lineHeight={20} color="$accentDark" fontFamily="$body">
                      •
                    </Text>
                    <Markdown
                      variant="block"
                      flex={1}
                      fontSize={13}
                      lineHeight={20}
                      color="$accentDark"
                      fontFamily="$body">
                      {opt.feedback || `"${opt.text}" should be selected`}
                    </Markdown>
                  </XStack>
                ))}
              {/* Show feedback for incorrectly selected options */}
              {options
                .filter((opt) => !opt.isCorrect && selectedIds.has(opt.id))
                .map((opt) => (
                  <XStack key={opt.id} gap="$1.5" alignItems="flex-start">
                    <Text fontSize={13} lineHeight={20} color="$accentDark" fontFamily="$body">
                      •
                    </Text>
                    <Markdown
                      variant="block"
                      flex={1}
                      fontSize={13}
                      lineHeight={20}
                      color="$accentDark"
                      fontFamily="$body">
                      {opt.feedback || `"${opt.text}" is not correct`}
                    </Markdown>
                  </XStack>
                ))}
            </YStack>
          )}
        </FeedbackSheet>
      )}
    </Stack>
  );
}
