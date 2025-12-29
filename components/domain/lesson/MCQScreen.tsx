import { useState } from 'react';
import { Button, ScrollView, Stack, Text, YStack } from 'tamagui';
import { LessonProgressHeader } from './LessonProgressHeader';
import { ExerciseOption, OptionState } from './ExerciseOption';
import { FeedbackSheet } from './FeedbackSheet';

interface MCQOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface MCQScreenProps {
  question: string;
  options: MCQOption[];
  correctFeedback: string;
  incorrectFeedback: string;
  totalScreens: number;
  currentScreen: number;
  onContinue: () => void;
  onClose?: () => void;
}

export function MCQScreen({
  question,
  options,
  correctFeedback,
  incorrectFeedback,
  totalScreens,
  currentScreen,
  onContinue,
  onClose,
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
          onClose={onClose}
        />

        {/* Question */}
        <Stack marginBottom="$6" paddingHorizontal="$2">
          <Text
            fontFamily="$heading"
            fontSize={20}
            fontWeight="500"
            lineHeight={28}
            color="$textPrimary"
            data-testid="mcq-question">
            {question}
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
          onContinue={onContinue}
          testID="mcq-feedback">
          <Text
            fontSize={14}
            lineHeight={21}
            color={isCorrect ? '$successDark' : '$accentDark'}
            fontFamily="$body">
            {isCorrect ? correctFeedback : incorrectFeedback}
          </Text>
        </FeedbackSheet>
      )}
    </Stack>
  );
}
