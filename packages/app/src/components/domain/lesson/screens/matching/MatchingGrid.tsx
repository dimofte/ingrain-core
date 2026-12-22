import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { XStack, YStack } from 'tamagui';
import { MATCH_CARD_CHROME, MatchCard, type MatchCardState } from './MatchCard';
import type { MatchingRow } from './matchingLogic';

const DEFAULT_GAP = 12;
const SPRING = { damping: 22, stiffness: 240, mass: 0.7 };
const SHAKE_PX = 3;
const SHAKE_STEP_MS = 70;

interface MatchingGridProps {
  /** Current rows, top to bottom. The parent owns them; the grid never mutates. */
  rows: MatchingRow[];
  textOf: (id: string) => string;
  stateOf: (id: string) => MatchCardState;
  onPressItem: (id: string) => void;
  gap?: number;
}

/**
 * The two columns interleaved into one grid: every row is an XStack whose two
 * cells stretch, so a row is as tall as its taller card and the columns stay
 * level however the text wraps.
 *
 * Rows stay in normal flow in their current order — flexbox owns the layout, so
 * it is right whatever the measurements say. A reflow only adds a transform on
 * top: each card starts at the distance its row just moved and springs back to
 * zero, which reads as the card gliding into its new row.
 *
 * Row tops are derived, never measured. RN Web reports `layout.y` against the
 * nearest positioned ancestor and only fires `onLayout` on size changes, so
 * measured offsets go stale the moment the grid re-lays-out. What is measured is
 * each card's text block — which is not stretched — and a card's intrinsic height
 * is that plus the card's fixed chrome. Column width never changes here, so those
 * measurements stay valid for the life of the screen.
 */
export function MatchingGrid({
  rows,
  textOf,
  stateOf,
  onPressItem,
  gap = DEFAULT_GAP,
}: MatchingGridProps) {
  const [textHeights, setTextHeights] = useState<Record<string, number>>({});
  /** Bumped on every reflow; tells the cells a fresh offset is waiting. */
  const [moveToken, setMoveToken] = useState(0);
  const offsetsRef = useRef<Record<string, number>>({});
  const previousRowsRef = useRef<MatchingRow[]>(rows);
  const textHeightsRef = useRef(textHeights);
  textHeightsRef.current = textHeights;

  const handleTextLayout = useCallback(
    (id: string) => (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      if (height <= 0) return;
      setTextHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    },
    []
  );

  /** Each card's top within the grid, derived from the rows above it. */
  const topsOf = useCallback(
    (source: MatchingRow[], heights: Record<string, number>) => {
      const tops: Record<string, number> = {};
      let y = 0;
      source.forEach((row) => {
        const height = Math.max(
          (heights[row.leftId] ?? 0) + MATCH_CARD_CHROME,
          (heights[row.rightId] ?? 0) + MATCH_CARD_CHROME
        );
        tops[row.leftId] = y;
        tops[row.rightId] = y;
        y += height + gap;
      });
      return tops;
    },
    [gap]
  );

  // A reflow has landed: React has already put every row in its new flow
  // position, so all that is left is to start each card from where it used to be.
  useEffect(() => {
    const previous = previousRowsRef.current;
    previousRowsRef.current = rows;
    if (previous === rows) return;

    const heights = textHeightsRef.current;
    const before = topsOf(previous, heights);
    const after = topsOf(rows, heights);
    const offsets: Record<string, number> = {};
    let moved = false;

    Object.keys(after).forEach((id) => {
      const delta = (before[id] ?? after[id]) - after[id];
      offsets[id] = delta;
      if (delta !== 0) moved = true;
    });

    if (!moved) return;
    offsetsRef.current = offsets;
    setMoveToken((token) => token + 1);
  }, [rows, topsOf]);

  const cells = useMemo(
    () =>
      rows.map((row) => ({
        key: `${row.leftId}:${row.rightId}`,
        pair: [row.leftId, row.rightId] as const,
      })),
    [rows]
  );

  return (
    <YStack gap={gap} data-testid="matching-grid">
      {cells.map((row) => (
        <XStack key={row.key} gap={gap} alignItems="stretch">
          {row.pair.map((id, index) => (
            <GridCell
              key={id}
              id={id}
              side={index === 0 ? 'left' : 'right'}
              text={textOf(id)}
              state={stateOf(id)}
              onPress={onPressItem}
              onTextLayout={handleTextLayout(id)}
              offset={offsetsRef.current[id] ?? 0}
              moveToken={moveToken}
            />
          ))}
        </XStack>
      ))}
    </YStack>
  );
}

interface GridCellProps {
  id: string;
  side: 'left' | 'right';
  text: string;
  state: MatchCardState;
  onPress: (id: string) => void;
  onTextLayout: (event: LayoutChangeEvent) => void;
  /** How far this card has to travel from its old row, in px. */
  offset: number;
  moveToken: number;
}

function GridCell({
  id,
  side,
  text,
  state,
  onPress,
  onTextLayout,
  offset,
  moveToken,
}: GridCellProps) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;

  // Glide: start at the old position, spring to the new one. Keyed on the token,
  // not the offset — two reflows can move a card by the same distance.
  useEffect(() => {
    if (moveToken === 0) return;
    const distance = offsetRef.current;
    if (distance === 0 || reducedMotion) {
      translateY.value = 0;
      return;
    }
    translateY.value = distance;
    translateY.value = withSpring(0, SPRING);
  }, [moveToken, reducedMotion, translateY]);

  // Shake, once, when the pair comes back wrong.
  const isError = state === 'error';
  useEffect(() => {
    if (!isError || reducedMotion) return;
    translateX.value = withSequence(
      withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
      withTiming(0, { duration: SHAKE_STEP_MS })
    );
  }, [isError, reducedMotion, translateX]);

  const style = useAnimatedStyle(() => ({
    flex: 1,
    transform: [{ translateY: translateY.value }, { translateX: translateX.value }],
  }));

  return (
    <Animated.View style={style}>
      <MatchCard
        text={text}
        side={side}
        state={state}
        onPress={() => onPress(id)}
        onTextLayout={onTextLayout}
        testID={`match-card-${id}`}
      />
    </Animated.View>
  );
}
