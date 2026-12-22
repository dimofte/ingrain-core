import type { LayoutChangeEvent } from 'react-native';
import { Stack } from 'tamagui';
import { Markdown } from '@/components/ui';

export type MatchCardState = 'idle' | 'selected' | 'error' | 'matched';

export const MATCH_CARD_RADIUS = 12;
/** Padding (12 top + 12 bottom) plus the 1px borders: text height → card height. */
export const MATCH_CARD_CHROME = 26;

const RAIL_REST = 3;
const RAIL_ACTIVE = 4;
/** Distance from the card's inner edge to the rail. */
const RAIL_INSET = 8;

interface MatchCardProps {
  text: string;
  /** Which column the card is in. Decides text alignment and the rail's edge. */
  side: 'left' | 'right';
  state: MatchCardState;
  onPress: () => void;
  /**
   * Layout of the text block — which, unlike the card, is never stretched to the
   * row height. `MatchingGrid` turns it into the card's intrinsic height.
   */
  onTextLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
}

const STATE_LABEL: Record<MatchCardState, string> = {
  idle: 'Not selected',
  selected: 'Selected',
  error: 'Incorrect match',
  matched: 'Matched',
};

/**
 * One card of the matching grid. The rail sits on the card's inner edge, so a
 * row's two rails face each other across the gutter and the row reads as a pair.
 *
 * Two Stacks on purpose: `hoverStyle` and `animation` on the same Tamagui Stack
 * crash the jest-expo native animation driver, so hover lives on the outer one
 * and the animated colours on the inner one.
 */
export function MatchCard({ text, side, state, onPress, onTextLayout, testID }: MatchCardProps) {
  const isLeft = side === 'left';
  const interactive = state === 'idle' || state === 'selected';

  const backgroundColor =
    state === 'error' ? '$accentBg' : state === 'matched' ? '$successBg' : '$surface';

  const borderColor =
    state === 'error' ? '$accent' : state === 'selected' ? '$textSecondary' : '$border';

  const railColor =
    state === 'error'
      ? '$accent'
      : state === 'matched'
        ? '$success'
        : state === 'selected'
          ? '$primary'
          : '$borderStrong';

  const railWidth = state === 'idle' ? RAIL_REST : RAIL_ACTIVE;

  const textColor =
    state === 'error' ? '$accentDark' : state === 'matched' ? '$textSecondary' : '$textPrimary';

  return (
    <Stack
      flex={1}
      borderRadius={MATCH_CARD_RADIUS}
      onPress={interactive ? onPress : undefined}
      cursor={interactive ? 'pointer' : 'default'}
      // Web-only polish; the rail and the border carry the state everywhere.
      hoverStyle={
        interactive
          ? {
              shadowColor: '$textPrimary',
              shadowOpacity: 0.06,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
            }
          : {}
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: !interactive }}
      accessibilityLabel={`Match item: ${text}. ${STATE_LABEL[state]}`}
      data-testid={testID}
      testID={testID}>
      <Stack
        flex={1}
        position="relative"
        justifyContent="center"
        padding="$3"
        paddingLeft={isLeft ? '$3' : '$5'}
        paddingRight={isLeft ? '$5' : '$3'}
        backgroundColor={backgroundColor}
        borderWidth={1}
        borderColor={borderColor}
        borderRadius={MATCH_CARD_RADIUS}
        animation="quick">
        <Stack
          position="absolute"
          top="$2"
          bottom="$2"
          left={isLeft ? undefined : RAIL_INSET}
          right={isLeft ? RAIL_INSET : undefined}
          width={railWidth}
          borderRadius={2}
          backgroundColor={railColor}
          pointerEvents="none"
          animation="quick"
        />

        <Stack
          onLayout={onTextLayout}
          data-testid={testID && `${testID}-text`}
          testID={testID && `${testID}-text`}>
          <Markdown
            variant="inline"
            fontSize={14}
            lineHeight={19.6}
            fontFamily="$body"
            color={textColor}
            fontWeight={state === 'selected' ? '600' : '400'}
            textAlign={isLeft ? 'right' : 'left'}
            userSelect="none">
            {text}
          </Markdown>
        </Stack>
      </Stack>
    </Stack>
  );
}
