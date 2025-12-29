import { useRouter } from 'expo-router';
import { ScrollView, Stack, Text, Button, YStack } from 'tamagui';

const screens = [
  { number: 1, title: 'Information Screen', description: 'Tap-to-reveal paragraphs' },
  { number: 2, title: 'MCQ - Single Select', description: 'Multiple choice with single answer' },
  {
    number: 3,
    title: 'Multi-Select Question',
    description: 'Multiple correct answers with checkboxes',
  },
  { number: 4, title: 'Ordering Exercise', description: 'Arrange phrases in correct order' },
  { number: 5, title: 'Matching Exercise', description: 'Match items from two columns' },
];

export default function ScreenIndex() {
  const router = useRouter();

  return (
    <ScrollView flex={1} backgroundColor="$background">
      <Stack padding="$6" paddingTop="$12">
        <Text
          fontFamily="$heading"
          fontSize={32}
          fontWeight="600"
          color="$textPrimary"
          marginBottom="$4">
          Lesson Exercise Screens
        </Text>
        <Text fontSize={16} color="$textSecondary" marginBottom="$8" fontFamily="$body">
          QA Demo - All exercise types based on the design
        </Text>

        <YStack gap="$3">
          {screens.map((screen) => (
            <Button
              key={screen.number}
              onPress={() => router.push(`/screen/${screen.number}` as any)}
              backgroundColor="$surface"
              borderWidth={1}
              borderColor="$border"
              borderRadius="$4"
              padding="$4"
              flexDirection="column"
              alignItems="flex-start"
              hoverStyle={{
                borderColor: '$primary',
                shadowColor: '$textPrimary',
                shadowOpacity: 0.06,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }}>
              <Text
                fontFamily="$body"
                fontSize={18}
                fontWeight="600"
                color="$textPrimary"
                marginBottom="$1">
                Screen {screen.number}: {screen.title}
              </Text>
              <Text fontFamily="$body" fontSize={14} color="$textSecondary">
                {screen.description}
              </Text>
            </Button>
          ))}
        </YStack>

        <Stack marginTop="$8" paddingVertical="$4" borderTopWidth={1} borderTopColor="$border">
          <Text fontSize={13} color="$textTertiary" fontFamily="$body">
            💡 Tip: Navigate through screens using the Continue buttons
          </Text>
        </Stack>
      </Stack>
    </ScrollView>
  );
}
