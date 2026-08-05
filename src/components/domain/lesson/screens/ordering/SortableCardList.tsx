import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { Stack, YStack } from 'tamagui';
import { OrderingSlot } from './OrderingCard';

const DEFAULT_GAP = 12;
const SPRING = { damping: 20, stiffness: 220, mass: 0.6 };
/** Cards bleed past the list edges while in flight, as in the design. */
const FLIGHT_BLEED = 4;
const FLIGHT_LIFT = 6;
/**
 * Tie tolerance for the drop comparison, in px. Absorbs the rounding in measured
 * heights (a 50.5px row is reported as 51) without moving the decision boundary
 * anywhere near where a person actually aims — the boundary is a card's centre,
 * ~25px from the nearest slot edge.
 */
const CENTRE_EPSILON = 4;

export interface SortableRenderArgs {
  id: string;
  /** 1-indexed position the row currently occupies on screen. */
  position: number;
  isDragging: boolean;
  isDimmed: boolean;
}

interface SortableCardListProps {
  /** Ordered ids. The parent owns this state; the list never mutates it. */
  order: string[];
  onReorder: (order: string[]) => void;
  disabled?: boolean;
  gap?: number;
  renderItem: (args: SortableRenderArgs) => ReactNode;
}

/**
 * Where a row sits on screen once the dragged row (`from`) moves to `to`.
 * Shared by worklets and the JS render, so it stays dependency-free.
 */
function visualIndex(index: number, from: number, to: number): number {
  'worklet';
  if (from < 0 || to < 0) return index;
  if (index === from) return to;
  if (index > from && index <= to) return index - 1;
  if (index < from && index >= to) return index + 1;
  return index;
}

/**
 * A drag-to-reorder stack. Press and move anywhere on a card to pick it up.
 *
 * Rows stay in normal flow — flexbox owns the layout, so it is correct whatever
 * the measurements say. A drag only adds transforms on top: the dragged row
 * follows the finger, and the rows it passes shift by exactly its height plus the
 * gap, which closes the hole it left and opens one where it will land.
 *
 * The pan lives on the list, not on each row. Per-row gestures get stolen by
 * whichever row slides under the pointer mid-drag, which cuts the drag short.
 */
export function SortableCardList({
  order,
  onReorder,
  disabled = false,
  gap = DEFAULT_GAP,
  renderItem,
}: SortableCardListProps) {
  // Only heights are measured; row tops are derived from them and the gap.
  // Measured offsets cannot be used: RN Web reports `layout.y` against the
  // nearest positioned ancestor, and its onLayout only fires on size changes, so
  // the offsets go stale the moment a reorder moves a row.
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [activeIndex, setActiveIndex] = useState(-1);
  const [targetIndex, setTargetIndex] = useState(-1);

  const dragTranslate = useSharedValue(0);
  const activeIndexShared = useSharedValue(-1);
  const targetIndexShared = useSharedValue(-1);
  /** Height of the dragged row plus the gap: the distance the others shift by. */
  const shiftAmount = useSharedValue(0);
  /** The just-dropped row and how far it still is from its slot. */
  const landingId = useSharedValue('');
  const landingOffset = useSharedValue(0);
  /** Set by onEnd so onFinalize can tell a drop from a cancelled pan. */
  const ended = useSharedValue(false);

  // Latest committed values, readable from gesture callbacks without re-arming them.
  const orderRef = useRef(order);
  orderRef.current = order;
  const heightsRef = useRef(heights);
  heightsRef.current = heights;
  const activeIndexRef = useRef(-1);

  const handleLayout = useCallback((id: string) => {
    return (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      if (height <= 0) return;
      setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    };
  }, []);

  /** Row tops within the list, derived from the measured heights and the gap. */
  const topsOf = useCallback(
    (ids: string[], measured: Record<string, number>) => {
      let y = 0;
      return ids.map((id) => {
        const top = y;
        y += (measured[id] ?? 0) + gap;
        return top;
      });
    },
    [gap]
  );

  /** The row under a touch at `y` (list coordinates), or -1 between rows. */
  const rowAt = useCallback(
    (y: number) => {
      const ids = orderRef.current;
      const measured = heightsRef.current;
      const tops = topsOf(ids, measured);
      return ids.findIndex((id, index) => {
        const height = measured[id];
        return height !== undefined && y >= tops[index] && y <= tops[index] + height;
      });
    },
    [topsOf]
  );

  /**
   * Which slot the dragged row would land in: the number of other rows whose
   * centre sits above its own. Rows below it slide up into the hole it leaves,
   * so they are compared at the position they actually end up in — otherwise the
   * two directions are asymmetric and a drop aimed at a card's middle lands
   * a slot short.
   */
  const resolveTarget = useCallback(
    (fromIndex: number, translation: number) => {
      const ids = orderRef.current;
      const measured = heightsRef.current;
      const tops = topsOf(ids, measured);
      const draggedHeight = measured[ids[fromIndex]];
      if (draggedHeight === undefined) return fromIndex;

      const centre = tops[fromIndex] + translation + draggedHeight / 2;
      const shift = draggedHeight + gap;
      let above = 0;
      ids.forEach((id, index) => {
        if (index === fromIndex) return;
        const height = measured[id] ?? 0;
        const rowCentre = tops[index] + height / 2 - (index > fromIndex ? shift : 0);
        // A drop aimed at a card's middle is a tie; resolve it toward that card's
        // own slot rather than letting sub-pixel noise decide.
        if (rowCentre < centre - CENTRE_EPSILON) above++;
      });
      return above;
    },
    [gap, topsOf]
  );

  const beginDrag = useCallback(
    (touchY: number) => {
      const index = rowAt(touchY);
      activeIndexRef.current = index;
      activeIndexShared.value = index;
      targetIndexShared.value = index;
      dragTranslate.value = 0;
      setActiveIndex(index);
      setTargetIndex(index);
      if (index >= 0) {
        shiftAmount.value = (heightsRef.current[orderRef.current[index]] ?? 0) + gap;
      }
    },
    [rowAt, gap, activeIndexShared, targetIndexShared, dragTranslate, shiftAmount]
  );

  const updateTarget = useCallback(
    (translation: number) => {
      const from = activeIndexRef.current;
      if (from < 0) return;
      const to = resolveTarget(from, translation);
      if (to === targetIndexShared.value) return;
      targetIndexShared.value = to;
      setTargetIndex(to);
    },
    [resolveTarget, targetIndexShared]
  );

  const endDrag = useCallback(
    (translation: number | null) => {
      const from = activeIndexRef.current;
      activeIndexRef.current = -1;

      const finish = () => {
        activeIndexShared.value = -1;
        targetIndexShared.value = -1;
        dragTranslate.value = 0;
        setActiveIndex(-1);
        setTargetIndex(-1);
      };

      if (from < 0 || translation === null) {
        finish();
        return;
      }

      const ids = orderRef.current;
      const measured = heightsRef.current;
      const droppedId = ids[from];
      const to = resolveTarget(from, translation);

      const next = [...ids];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);

      // The displaced rows are already sitting where the new order puts them, so
      // they simply stop being offset. Only the dropped card still has ground to
      // cover: hand it the gap between the finger and its slot, and let it pull
      // itself in on the same spring the displacement used.
      const tops = topsOf(ids, measured);
      const topsAfter = topsOf(next, measured);
      landingId.value = droppedId;
      landingOffset.value = tops[from] + translation - FLIGHT_LIFT - topsAfter[to];

      finish();
      if (to !== from) onReorder(next);

      landingOffset.value = withSpring(0, SPRING, (finished) => {
        'worklet';
        if (finished && landingId.value === droppedId) landingId.value = '';
      });
    },
    [
      onReorder,
      resolveTarget,
      topsOf,
      landingId,
      landingOffset,
      activeIndexShared,
      targetIndexShared,
      dragTranslate,
    ]
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        // Activate on the first movement. With the default threshold the pan
        // starts late and `translationY` misses that first stretch, so the card
        // trails the finger and lands a slot short.
        .minDistance(0)
        .onStart((event) => {
          'worklet';
          runOnJS(beginDrag)(event.y);
        })
        .onUpdate((event) => {
          'worklet';
          dragTranslate.value = event.translationY;
          runOnJS(updateTarget)(event.translationY);
        })
        .onEnd((event) => {
          'worklet';
          ended.value = true;
          // Everything is torn down on the JS thread, in the same tick as the
          // reorder: resetting here would blank the card's transform a frame
          // before React moves it, which shows up as a flicker. The drop slot is
          // resolved there too — reading the shared target here would race the
          // queued `updateTarget` from the last onUpdate.
          runOnJS(endDrag)(event.translationY);
        })
        .onFinalize(() => {
          'worklet';
          // Cancelled pans never reach onEnd; put the row back where it was.
          if (!ended.value && activeIndexShared.value >= 0) {
            runOnJS(endDrag)(null);
          }
          ended.value = false;
        }),
    [disabled, beginDrag, updateTarget, endDrag, activeIndexShared, dragTranslate, ended]
  );

  const slotTop = useMemo(() => {
    if (activeIndex < 0 || targetIndex < 0) return null;
    const tops = topsOf(order, heights);
    const draggedHeight = heights[order[activeIndex]];
    const targetHeight = heights[order[targetIndex]];
    if (draggedHeight === undefined || targetHeight === undefined) return null;
    // Landing below its old slot, everything in between has shifted up by its height.
    return targetIndex > activeIndex
      ? tops[targetIndex] + targetHeight - draggedHeight
      : tops[targetIndex];
  }, [activeIndex, targetIndex, order, heights, topsOf]);

  return (
    <GestureDetector gesture={pan}>
      <Stack position="relative">
        {slotTop !== null && (
          <Stack position="absolute" left={0} right={0} top={slotTop}>
            <OrderingSlot position={targetIndex + 1} height={heights[order[activeIndex]] ?? 0} />
          </Stack>
        )}

        <YStack gap={gap}>
          {order.map((id, index) => (
            <SortableRow
              key={id}
              id={id}
              index={index}
              activeIndexShared={activeIndexShared}
              targetIndexShared={targetIndexShared}
              dragTranslate={dragTranslate}
              shiftAmount={shiftAmount}
              landingId={landingId}
              landingOffset={landingOffset}
              isActive={activeIndex === index}
              isDimmed={activeIndex >= 0 && activeIndex !== index}
              visualPosition={visualIndex(index, activeIndex, targetIndex) + 1}
              renderItem={renderItem}
              onLayout={handleLayout(id)}
            />
          ))}
        </YStack>
      </Stack>
    </GestureDetector>
  );
}

interface SortableRowProps {
  id: string;
  index: number;
  isActive: boolean;
  isDimmed: boolean;
  visualPosition: number;
  activeIndexShared: SharedValue<number>;
  targetIndexShared: SharedValue<number>;
  dragTranslate: SharedValue<number>;
  shiftAmount: SharedValue<number>;
  landingId: SharedValue<string>;
  landingOffset: SharedValue<number>;
  renderItem: (args: SortableRenderArgs) => ReactNode;
  onLayout: (event: LayoutChangeEvent) => void;
}

function SortableRow({
  id,
  index,
  isActive,
  isDimmed,
  visualPosition,
  activeIndexShared,
  targetIndexShared,
  dragTranslate,
  shiftAmount,
  landingId,
  landingOffset,
  renderItem,
  onLayout,
}: SortableRowProps) {
  // Two layers on purpose. A worklet re-runs whenever ANY shared value it closes
  // over changes, and re-running restarts `withSpring` from the current value — so
  // a shift spring that also read `dragTranslate` would restart on every pointer
  // move and never settle. The outer layer owns the shift spring; the inner layer
  // owns the per-frame drag offset.
  const shiftStyle = useAnimatedStyle(() => {
    const from = activeIndexShared.value;
    const to = targetIndexShared.value;

    // Drag over: the reorder has already put this row's flow position where the
    // shift was holding it, so drop the offset outright. Springing back to zero
    // would animate a row that has not actually moved.
    if (from < 0 || to < 0) return { transform: [{ translateY: 0 }] };

    let shift = 0;
    if (from !== index) {
      if (index > from && index <= to) shift = -shiftAmount.value;
      else if (index < from && index >= to) shift = shiftAmount.value;
    }

    return { transform: [{ translateY: withSpring(shift, SPRING) }] };
  }, [index]);

  const flightStyle = useAnimatedStyle(() => {
    if (activeIndexShared.value === index) {
      return {
        transform: [
          { translateY: dragTranslate.value - FLIGHT_LIFT },
          { rotate: '-1.2deg' },
          { scale: 1.02 },
        ],
      };
    }
    // Just dropped: pull the card the remaining distance into its slot.
    if (landingId.value === id) {
      return { transform: [{ translateY: landingOffset.value }] };
    }
    return { transform: [] };
  }, [index, id]);

  return (
    <Animated.View
      onLayout={onLayout}
      style={[
        {
          zIndex: isActive ? 2 : 1,
          marginLeft: isActive ? -FLIGHT_BLEED : 0,
          marginRight: isActive ? -FLIGHT_BLEED : 0,
        },
        shiftStyle,
      ]}>
      <Animated.View style={flightStyle}>
        {renderItem({
          id,
          position: visualPosition,
          isDragging: isActive,
          isDimmed,
        })}
      </Animated.View>
    </Animated.View>
  );
}
