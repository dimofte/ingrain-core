import Svg, { Polyline } from 'react-native-svg';
import { Button, Card, Text, XStack, YStack } from 'tamagui';
import type { PracticeItem } from '@/types/dashboard';

interface PracticeCardProps {
  practice: PracticeItem | null;
  onDone?: () => void;
  onReplace?: () => void;
  onAdd?: () => void;
  testID?: string;
}

// Checkmark decoration component
function CheckmarkDecoration() {
  return (
    <Svg width={12} height={18} viewBox="0 0 12 18">
      <Polyline
        points="2,9 5,14 10,4"
        fill="none"
        stroke="#f5b8a8"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.5}
      />
    </Svg>
  );
}

export function PracticeCard({ practice, onDone, onReplace, onAdd, testID }: PracticeCardProps) {
  return (
    <YStack gap="$4" testID={testID} data-testid={testID}>
      {/* Section Header with Checkmark - text-xl (19px) per design */}
      <XStack justifyContent="space-between" alignItems="center">
        <Text color="$color" fontSize={19} fontWeight="600" fontFamily="$heading">
          {"Today's Practice"}
        </Text>
        <CheckmarkDecoration />
      </XStack>

      {practice ? (
        <YStack gap="$3">
          {/* Practice Item Card with Left Border Accent */}
          <Card
            backgroundColor="$backgroundCard"
            borderRadius={12}
            padding="$4"
            paddingLeft="$5"
            position="relative"
            borderWidth={1}
            borderColor="$border">
            {/* Left border accent (notebook line style) */}
            <YStack
              position="absolute"
              top="$3"
              bottom="$3"
              left="$3"
              width={2}
              backgroundColor="$primaryPale"
              borderRadius={1}
              opacity={0.5}
            />

            <YStack gap="$2">
              {/* Practice text - text-base (15px) per design */}
              <Text color="$color" fontSize={15} fontWeight="500" lineHeight={22}>
                {practice.title}
              </Text>
              {practice.description ? (
                <Text color="$textMuted" fontSize={13}>
                  {practice.description}
                </Text>
              ) : null}
              {/* Practice count - text-xs (11px) per design */}
              <Text
                color="$success"
                fontSize={11}
                fontWeight="600"
                letterSpacing={0.7}
                textTransform="uppercase"
                marginTop="$1">
                PRACTICED {practice.practiceCount}× THIS WEEK
              </Text>
            </YStack>

            {/* Action Buttons - text-sm (13px) per design */}
            <XStack gap="$2" marginTop="$3">
              <Button
                size="$3"
                flex={1}
                backgroundColor="$success"
                color="white"
                fontSize={13}
                fontWeight="600"
                onPress={onDone}
                testID="practice-done-button"
                data-testid="practice-done-button"
                accessibilityLabel="Mark practice as done">
                ✓ Done
              </Button>
              <Button
                size="$3"
                flex={1}
                backgroundColor="transparent"
                borderWidth={1.5}
                borderColor="$border"
                color="$textMuted"
                fontSize={13}
                fontWeight="600"
                onPress={onReplace}
                testID="practice-replace-button"
                data-testid="practice-replace-button"
                accessibilityLabel="Replace practice">
                ↻ Replace
              </Button>
            </XStack>
          </Card>
        </YStack>
      ) : null}

      {/* Add Practice Button - text-sm (13px), padding 12px per design */}
      <Button
        size="$3"
        paddingVertical="$3"
        backgroundColor="transparent"
        borderWidth={2}
        borderStyle="dashed"
        borderColor="$border"
        borderRadius={12}
        color="$textMuted"
        fontSize={13}
        fontWeight="600"
        onPress={onAdd}
        testID="practice-add-button"
        data-testid="practice-add-button"
        accessibilityLabel="Add practice item">
        + Add Practice
      </Button>
    </YStack>
  );
}
