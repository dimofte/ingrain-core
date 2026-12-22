import { useMemo, useState } from 'react';
import { ArrowUp, X } from '@tamagui/lucide-icons';
import { Button, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import type { OrderingPhrase } from '@/types/screen-content';
import { LessonProgressHeader } from '../../LessonProgressHeader';
import { FeedbackSheet } from '../../sheets';
import { OrderingCard, type OrderingCardState } from './OrderingCard';
import { SortableCardList } from './SortableCardList';
import { evaluateOrdering, shuffleOrdering, type OrderingEvaluation } from './orderingLogic';

interface OrderingScreenProps {
  question: string;
  phrases: OrderingPhrase[];
  /** Completion line shown when the sequence is right. Optional. */
  correctFeedback?: string;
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
  correctFeedback,
  totalScreens,
  currentScreen,
  screenResults,
  onComplete,
  onClose,
  retryIndicator,
}: OrderingScreenProps) {
  // Shuffled once per mount; never the correct order.
  const [order, setOrder] = useState<string[]>(() => shuffleOrdering(phrases));
  const [result, setResult] = useState<OrderingEvaluation | null>(null);

  const byId = useMemo(() => new Map(phrases.map((p) => [p.id, p])), [phrases]);
  const resolved = result !== null;

  const handleCheck = () => {
    setResult(evaluateOrdering(phrases, order));
  };

  return (
    <Stack flex={1} backgroundColor="$background" position="relative">
      <Stack flex={1} padding="$5" paddingTop="$8" paddingBottom={resolved ? 0 : '$5'}>
        <LessonProgressHeader
          totalScreens={totalScreens}
          currentScreen={currentScreen}
          screenResults={screenResults}
          onClose={onClose}
        />

        {retryIndicator}

        <Stack marginBottom="$3" paddingHorizontal="$2">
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

        <YStack flex={1} paddingHorizontal="$2">
          {/* Kept mounted once resolved so the cards don't jump when the sheet arrives. */}
          <XStack
            alignItems="center"
            gap="$2"
            marginBottom="$5"
            opacity={resolved ? 0 : 1}
            data-testid="ordering-hint">
            <ArrowUp size={14} color="$textTertiary" />
            <Text fontSize={13} color="$textTertiary" fontFamily="$body">
              Drag the steps into the right order
            </Text>
          </XStack>

          <SortableCardList
            order={order}
            onReorder={setOrder}
            disabled={resolved}
            renderItem={({ id, position, isDragging, isDimmed }) => {
              const mark = result?.marks[id];
              const state: OrderingCardState = mark
                ? mark
                : isDragging
                  ? 'dragging'
                  : isDimmed
                    ? 'dimmed'
                    : 'idle';
              return (
                <OrderingCard
                  text={byId.get(id)?.text ?? ''}
                  position={position}
                  state={state}
                  testID={`ordering-card-${id}`}
                />
              );
            }}
          />
        </YStack>

        {!resolved && (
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
              cursor="pointer"
              hoverStyle={{ backgroundColor: '$primaryDark' }}
              pressStyle={{ backgroundColor: '$primaryDark' }}
              accessibilityLabel="Check the order"
              data-testid="ordering-check-button">
              Check
            </Button>
          </Stack>
        )}
      </Stack>

      {result && (
        <FeedbackSheet
          type={result.isCorrect ? 'success' : 'error'}
          showIcon={result.isCorrect || result.notes.length === 0}
          onContinue={() => onComplete(result.isCorrect)}
          testID="ordering-feedback">
          {result.isCorrect ? (
            correctFeedback ? (
              <Markdown
                variant="block"
                fontSize={14}
                lineHeight={21}
                color="$successDark"
                fontFamily="$body">
                {correctFeedback}
              </Markdown>
            ) : (
              <Text
                fontSize={17}
                fontWeight="600"
                color="$successDark"
                fontFamily="$body"
                testID="ordering-verdict"
                data-testid="ordering-verdict">
                Correct
              </Text>
            )
          ) : result.notes.length > 0 ? (
            // One note per flipped seam — never the correct order.
            <YStack gap="$3">
              {result.notes.map((note, index) => (
                <XStack
                  key={index}
                  gap="$3"
                  alignItems="flex-start"
                  testID={`ordering-note-${index}`}
                  data-testid={`ordering-note-${index}`}>
                  <X size={20} color="$accentDark" strokeWidth={2.5} />
                  <Markdown
                    variant="inline"
                    flex={1}
                    fontSize={14}
                    lineHeight={21}
                    color="$accentDark"
                    fontFamily="$body">
                    {note}
                  </Markdown>
                </XStack>
              ))}
            </YStack>
          ) : (
            <Text
              fontSize={17}
              fontWeight="600"
              color="$accentDark"
              fontFamily="$body"
              testID="ordering-verdict"
              data-testid="ordering-verdict">
              Not quite
            </Text>
          )}
        </FeedbackSheet>
      )}
    </Stack>
  );
}
