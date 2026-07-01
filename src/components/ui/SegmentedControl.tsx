import { Stack, Text, XStack } from 'tamagui';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testID?: string;
}

/**
 * Generic equal-width pill segmented control (design.html .dp-seg).
 * Container is a pill track; each option is an equal-flex segment. The selected
 * segment gets a raised card background; unselected segments stay transparent.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  testID,
}: SegmentedControlProps<T>) {
  return (
    <XStack
      backgroundColor="$borderLight"
      borderRadius={10}
      padding={3}
      gap={3}
      testID={testID}
      {...{ 'data-testid': testID }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Stack
            key={option.value}
            flex={1}
            alignItems="center"
            justifyContent="center"
            paddingVertical={7}
            borderRadius={8}
            cursor="pointer"
            backgroundColor={selected ? '$surface' : 'transparent'}
            shadowColor="$color"
            shadowOpacity={selected ? 0.08 : 0}
            shadowRadius={2}
            shadowOffset={{ width: 0, height: 1 }}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            testID={`segment-${option.value}`}
            {...{ 'data-testid': `segment-${option.value}` }}>
            <Text
              fontFamily="$body"
              fontSize={14}
              fontWeight={selected ? '600' : '400'}
              color={selected ? '$primaryDark' : '$textMuted'}>
              {option.label}
            </Text>
          </Stack>
        );
      })}
    </XStack>
  );
}
