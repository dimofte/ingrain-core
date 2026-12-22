import { useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text, XStack, YStack } from 'tamagui';
import type { PacingState } from '@/lib/utils/pacing';

// Matches TopicCard's expand/collapse curve, so the note and the row it sits in move
// together rather than one snapping while the other glides.
const NOTE_ANIMATION = 'quicker' as const;

interface PacingNoteProps {
  /** Which limit the topic's next primer is under. `'none'` renders nothing. */
  pacing: PacingState;
  /** Soft limit only: whether the user has tapped the chip to expand this note. */
  isOpen?: boolean;
  /** Soft limit only: open the lesson anyway. */
  onContinueNow?: () => void;
  /** Soft limit only: dismiss the note and leave the lesson for tomorrow. */
  onContinueTomorrow?: () => void;
  testID?: string;
}

/**
 * The explanation line under a topic's step strip when its next primer is
 * pacing-limited (see pacing-design.html §2).
 *
 *  - hard — always visible, muted, no actions. Nothing to decide.
 *  - soft — hidden until the chip is tapped, then near-black with two links, so
 *    the paragraph and its actions read as one block. The user is never told
 *    "no"; they're told what they'd get from waiting.
 *
 * The soft note stays mounted while collapsed and animates its measured height in
 * both directions — dismissing it via "Continue tomorrow" folds it away instead of
 * blinking out from under the row that is still gliding shut.
 */
export function PacingNote({
  pacing,
  isOpen = false,
  onContinueNow,
  onContinueTomorrow,
  testID,
}: PacingNoteProps) {
  const { t } = useTranslation();

  // Measured natural height, so the fold animates to/from the real content height.
  const [contentHeight, setContentHeight] = useState(0);
  const onContentLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== contentHeight) setContentHeight(h);
  };

  if (pacing === 'none') return null;

  const isHard = pacing === 'hard';
  // Nothing to decide at the hard limit, so that note is never folded away.
  const open = isHard || isOpen;

  return (
    <YStack
      animation={NOTE_ANIMATION}
      overflow="hidden"
      maxHeight={open ? contentHeight || 240 : 0}
      opacity={open ? 1 : 0}
      pointerEvents={open ? 'auto' : 'none'}
      aria-hidden={!open}
      testID={testID}
      data-testid={testID}
      data-pacing={pacing}
      data-open={open ? 'true' : 'false'}>
      <YStack paddingTop={14} alignItems="center" onLayout={onContentLayout}>
        <Text
          fontFamily="$body"
          fontSize={12}
          lineHeight={17}
          textAlign="center"
          maxWidth={350}
          color={isHard ? '$textTertiary' : '$textPrimary'}
          testID={testID ? `${testID}-text` : undefined}
          data-testid={testID ? `${testID}-text` : undefined}>
          {isHard
            ? t(
                'topicCard.pacing.hardNote',
                'Give today’s learning time to stick. The next topic unlocks tomorrow.'
              )
            : t(
                'topicCard.pacing.softNote',
                'Keep going if it feels right. Still, you may get more from practicing what you’ve learned.'
              )}
        </Text>

        {!isHard && (
          <XStack alignItems="center" justifyContent="center" gap="$4" marginTop="$2">
            <PacingLink
              label={t('topicCard.pacing.continueNow', 'Continue now')}
              tone="muted"
              onPress={onContinueNow}
              testID={testID ? `${testID}-continue-now` : undefined}
            />
            <Text fontFamily="$body" fontSize={13} color="$border">
              ·
            </Text>
            <PacingLink
              label={t('topicCard.pacing.continueTomorrow', 'Continue tomorrow')}
              tone="primary"
              onPress={onContinueTomorrow}
              testID={testID ? `${testID}-continue-tomorrow` : undefined}
            />
          </XStack>
        )}
      </YStack>
    </YStack>
  );
}

/**
 * Text-styled action. Reads as a link but keeps a 44px touch target via hitSlop —
 * the label itself is only ~17px tall.
 */
function PacingLink({
  label,
  tone,
  onPress,
  testID,
}: {
  label: string;
  tone: 'muted' | 'primary';
  onPress?: () => void;
  testID?: string;
}) {
  const isPrimary = tone === 'primary';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
      testID={testID}
      {...(testID ? { 'data-testid': testID } : null)}>
      {({ pressed }) => (
        <Text
          fontFamily="$body"
          fontSize={13}
          fontWeight={isPrimary ? '700' : '500'}
          color={isPrimary ? '$primaryDark' : '$textMuted'}
          opacity={pressed ? 0.6 : 1}
          textDecorationLine="underline">
          {label}
        </Text>
      )}
    </Pressable>
  );
}
