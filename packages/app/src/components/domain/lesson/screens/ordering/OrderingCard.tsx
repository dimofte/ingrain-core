import { Check, X } from '@tamagui/lucide-icons';
import { Stack, Text, XStack, YStack } from 'tamagui';
import type { LayoutChangeEvent } from 'react-native';
import { Markdown } from '@/components/ui';
import type { OrderingMark } from './orderingLogic';

export type OrderingCardState = 'idle' | 'dragging' | 'dimmed' | OrderingMark;

export const CARD_RADIUS = 12;
const NUMERAL_SIZE = 52;
/** Leading slot: grip while ordering, ✓/✗ once resolved, empty when neutral. */
const STATUS_SLOT = 14;

interface OrderingCardProps {
  text: string;
  /** 1-indexed position shown as the watermark numeral. */
  position: number;
  state: OrderingCardState;
  onLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
}

/** The 2×3 dot grip on the leading edge — an affordance, not a hit target. */
function Grip() {
  return (
    <XStack width={9} gap={3} flexShrink={0}>
      {[0, 1].map((column) => (
        <YStack key={column} gap={3}>
          {[0, 1, 2].map((row) => (
            <Stack
              key={row}
              width={3}
              height={3}
              borderRadius={50}
              backgroundColor="$textTertiary"
            />
          ))}
        </YStack>
      ))}
    </XStack>
  );
}

export function OrderingCard({ text, position, state, onLayout, testID }: OrderingCardProps) {
  const borderColor =
    state === 'right'
      ? '$successLight'
      : state === 'wrong'
        ? '$accentPale'
        : state === 'dragging'
          ? '$primaryPale'
          : '$border';

  const numeralColor =
    state === 'right'
      ? '$success'
      : state === 'wrong'
        ? '$accent'
        : state === 'neutral'
          ? '$textTertiary'
          : '$primary';
  const numeralOpacity = state === 'right' ? 0.16 : state === 'wrong' ? 0.15 : 0.13;

  const isDragging = state === 'dragging';
  const isResolved = state === 'right' || state === 'wrong' || state === 'neutral';

  return (
    <XStack
      onLayout={onLayout}
      position="relative"
      overflow="hidden"
      alignItems="center"
      gap="$3"
      paddingVertical="$3"
      paddingHorizontal="$4"
      backgroundColor="$surface"
      borderWidth={1}
      borderColor={borderColor}
      borderRadius={CARD_RADIUS}
      opacity={state === 'dimmed' ? 0.5 : 1}
      shadowColor="$textPrimary"
      shadowOpacity={isDragging ? 0.1 : 0.04}
      shadowRadius={isDragging ? 16 : 2}
      shadowOffset={{ width: 0, height: isDragging ? 8 : 1 }}
      data-testid={testID}
      testID={testID}>
      {/* Oversized position watermark, bled off the trailing edge, behind the text.
          Hidden while in flight — the slot below carries the numeral instead. */}
      {!isDragging && (
        <Stack
          position="absolute"
          right={10}
          top={0}
          bottom={0}
          justifyContent="center"
          pointerEvents="none">
          <Text
            fontFamily="$heading"
            fontSize={NUMERAL_SIZE}
            lineHeight={NUMERAL_SIZE}
            fontWeight="500"
            color={numeralColor}
            opacity={numeralOpacity}>
            {position}
          </Text>
        </Stack>
      )}

      {/* Status slot: the grip becomes the ✓/✗ once the screen resolves. Fixed
          width, and left empty for neutral cards, so the text stays on one line
          down the stack whatever each card resolved to. */}
      <Stack width={STATUS_SLOT} flexShrink={0} alignItems="center" justifyContent="center">
        {!isResolved && <Grip />}
        {state === 'right' && <Check size={STATUS_SLOT} color="$success" strokeWidth={3.5} />}
        {state === 'wrong' && <X size={STATUS_SLOT} color="$accent" strokeWidth={3.5} />}
      </Stack>

      <Stack flex={1} paddingRight="$6" zIndex={1}>
        <Markdown
          variant="inline"
          fontSize={15}
          lineHeight={22.5}
          color="$textPrimary"
          fontFamily="$body">
          {text}
        </Markdown>
      </Stack>
    </XStack>
  );
}

interface OrderingSlotProps {
  /** 1-indexed position the dragged card will land on. */
  position: number;
  height: number;
}

/** The opening a dragged card will fall into: dashed outline holding the numeral. */
export function OrderingSlot({ position, height }: OrderingSlotProps) {
  return (
    <Stack
      height={height}
      borderWidth={1}
      borderStyle="dashed"
      borderColor="$primaryPale"
      borderRadius={CARD_RADIUS}
      backgroundColor="$primaryBg"
      overflow="hidden"
      justifyContent="center"
      data-testid="ordering-slot">
      <Stack position="absolute" right={10} top={0} bottom={0} justifyContent="center">
        <Text
          fontFamily="$heading"
          fontSize={NUMERAL_SIZE}
          lineHeight={NUMERAL_SIZE}
          fontWeight="500"
          color="$primary"
          opacity={0.28}>
          {position}
        </Text>
      </Stack>
    </Stack>
  );
}
