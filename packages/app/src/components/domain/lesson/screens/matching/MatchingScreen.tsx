import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Link2 } from '@tamagui/lucide-icons';
import { Button, ScrollView, Stack, Text, XStack, YStack } from 'tamagui';
import { Markdown } from '@/components/ui';
import type { MatchingPair } from '@/types/screen-content';
import { LessonProgressHeader } from '../../LessonProgressHeader';
import { MatchingGrid } from './MatchingGrid';
import type { MatchCardState } from './MatchCard';
import {
  MISTAKE_LIMIT,
  buildRows,
  dealMatching,
  isCorrect,
  isCorrectPair,
  type SolvedPair,
} from './matchingLogic';

/** How long a wrong pair stays terracotta, with input locked. */
const ERROR_FLASH_MS = 1000;

interface MatchingState {
  solved: SolvedPair[];
  selectedLeft: string | null;
  selectedRight: string | null;
  /** The pair currently flashing terracotta. Input is locked while it is set. */
  errorPair: SolvedPair | null;
  mistakes: number;
}

type MatchingAction = { type: 'press'; id: string; isLeft: boolean } | { type: 'clearError' };

const INITIAL_STATE: MatchingState = {
  solved: [],
  selectedLeft: null,
  selectedRight: null,
  errorPair: null,
  mistakes: 0,
};

/**
 * Every press is resolved against the state at the time it lands, not against
 * whatever the last render captured. Two taps inside one batch — a quick tap-tap
 * across the columns — would otherwise both read an empty selection and leave a
 * card selected on each side without ever submitting the pair.
 */
function reduce(
  pairs: MatchingPair[],
  state: MatchingState,
  action: MatchingAction
): MatchingState {
  if (action.type === 'clearError') {
    return state.errorPair ? { ...state, errorPair: null } : state;
  }

  const { id, isLeft } = action;
  const isMatched = state.solved.some(([leftId, rightId]) => leftId === id || rightId === id);
  if (state.errorPair || isMatched) return state;

  const own = isLeft ? state.selectedLeft : state.selectedRight;
  const other = isLeft ? state.selectedRight : state.selectedLeft;

  // Tapping the selected card again clears it.
  if (own === id) {
    return isLeft ? { ...state, selectedLeft: null } : { ...state, selectedRight: null };
  }

  if (other === null) {
    return isLeft ? { ...state, selectedLeft: id } : { ...state, selectedRight: id };
  }

  const pair: SolvedPair = isLeft ? [id, other] : [other, id];
  const cleared = { ...state, selectedLeft: null, selectedRight: null };

  return isCorrectPair(pairs, pair[0], pair[1])
    ? { ...cleared, solved: [...state.solved, pair] }
    : { ...cleared, errorPair: pair, mistakes: state.mistakes + 1 };
}

interface MatchingScreenProps {
  question: string;
  pairs: MatchingPair[];
  totalScreens: number;
  currentScreen: number;
  screenResults?: (import('@/types/lesson-player').ScreenResult | null)[];
  /** `false` once the user has spent MISTAKE_LIMIT wrong matches. */
  onComplete: (isCorrect: boolean) => void;
  onClose?: () => void;
  /** Optional retry indicator shown below progress header */
  retryIndicator?: React.ReactNode;
}

/**
 * Match each item on the left with its pair on the right, by tapping one then the
 * other. A solved pair goes sage and sinks to its own row at the bottom; a wrong
 * pair flashes terracotta and locks input for a beat. The second wrong match
 * costs the screen, and says so straight away by reddening the current pill.
 */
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
  // Dealt once per mount; both columns shuffled, never fully pre-aligned.
  const [deal] = useState(() => dealMatching(pairs));
  const [state, dispatch] = useReducer(
    useCallback(
      (current: MatchingState, action: MatchingAction) => reduce(pairs, current, action),
      [pairs]
    ),
    INITIAL_STATE
  );
  const { solved, selectedLeft, selectedRight, errorPair, mistakes } = state;

  // The flash clears itself; the pair stays terracotta and input stays locked
  // until it does.
  useEffect(() => {
    if (!errorPair) return;
    const timer = setTimeout(() => dispatch({ type: 'clearError' }), ERROR_FLASH_MS);
    return () => clearTimeout(timer);
  }, [errorPair]);

  const leftIds = useMemo(() => new Set(deal.left.map((item) => item.id)), [deal]);
  const textById = useMemo(
    () => new Map([...deal.left, ...deal.right].map((item) => [item.id, item.text])),
    [deal]
  );
  const rows = useMemo(() => buildRows(deal.left, deal.right, solved), [deal, solved]);
  const matchedIds = useMemo(() => new Set(solved.flat()), [solved]);

  const allMatched = solved.length === pairs.length;
  const lost = mistakes >= MISTAKE_LIMIT;

  const handlePress = useCallback(
    (id: string) => dispatch({ type: 'press', id, isLeft: leftIds.has(id) }),
    [leftIds]
  );

  const stateOf = useCallback(
    (id: string): MatchCardState => {
      if (matchedIds.has(id)) return 'matched';
      if (errorPair?.includes(id)) return 'error';
      if (id === selectedLeft || id === selectedRight) return 'selected';
      return 'idle';
    },
    [matchedIds, errorPair, selectedLeft, selectedRight]
  );

  const textOf = useCallback((id: string) => textById.get(id) ?? '', [textById]);

  return (
    <Stack flex={1} backgroundColor="$background" padding="$5" paddingTop="$8">
      <LessonProgressHeader
        totalScreens={totalScreens}
        currentScreen={currentScreen}
        screenResults={screenResults}
        liveResult={lost ? 'incorrect' : undefined}
        onClose={onClose}
      />

      {retryIndicator}

      <Stack marginBottom="$3" paddingHorizontal="$2">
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

      <YStack flex={1} paddingHorizontal="$2">
        <XStack alignItems="center" gap="$2" marginBottom="$5" data-testid="matching-hint">
          <Link2 size={14} color="$textTertiary" />
          <Text fontSize={13} color="$textTertiary" fontFamily="$body">
            Tap an item, then tap its pair
          </Text>
        </XStack>

        {/* Scrolls only when it has to. Re-pairing on reflow changes which cards
            share a row, so the grid's total height grows when a tall card ends up
            beside a short one — with wordy pairs that can outrun the screen. */}
        <ScrollView
          flex={1}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 4 }}>
          <MatchingGrid rows={rows} textOf={textOf} stateOf={stateOf} onPressItem={handlePress} />
        </ScrollView>
      </YStack>

      <Stack paddingTop="$4">
        <Button
          backgroundColor={allMatched ? '$primary' : '$border'}
          color={allMatched ? 'white' : '$textTertiary'}
          fontSize={15}
          fontWeight="600"
          fontFamily="$body"
          paddingVertical="$4"
          borderRadius="$3"
          onPress={() => onComplete(isCorrect(mistakes))}
          disabled={!allMatched}
          cursor={allMatched ? 'pointer' : 'default'}
          hoverStyle={allMatched ? { backgroundColor: '$primaryDark' } : {}}
          pressStyle={allMatched ? { backgroundColor: '$primaryDark' } : {}}
          accessibilityLabel="Continue to next screen"
          data-testid="matching-continue-button"
          testID="matching-continue-button">
          Continue
        </Button>
      </Stack>
    </Stack>
  );
}
