import { Sun, Settings } from '@tamagui/lucide-icons';
import { Text, XStack } from 'tamagui';
import { Spinner } from '@/components/ui';

interface DashboardFooterProps {
  activeDays: number;
  isLoading?: boolean;
  onSettingsPress: () => void;
  testID?: string;
}

export function DashboardFooter({
  activeDays,
  isLoading = false,
  onSettingsPress,
  testID,
}: DashboardFooterProps) {
  return (
    <XStack
      justifyContent="space-between"
      alignItems="center"
      paddingTop="$4"
      borderTopWidth={1}
      borderTopColor="$borderLight"
      marginTop="auto"
      testID={testID}
      data-testid={testID}>
      {/* Day Counter - left side */}
      <XStack gap="$2" alignItems="center" testID="footer-day" data-testid="footer-day">
        <Sun size={20} color="$accent" />
        {isLoading ? (
          <Spinner size="small" />
        ) : (
          <Text fontSize={13} fontWeight="600" color="$color" fontFamily="$body">
            Day {activeDays > 0 ? activeDays : 1}
          </Text>
        )}
      </XStack>

      {/* Settings Link - right side */}
      <XStack
        gap="$2"
        alignItems="center"
        padding="$2"
        marginRight={-8}
        borderRadius={8}
        cursor="pointer"
        hoverStyle={{ backgroundColor: '$borderLight' }}
        pressStyle={{ opacity: 0.8 }}
        onPress={onSettingsPress}
        testID="footer-settings"
        data-testid="footer-settings"
        accessibilityRole="button"
        accessibilityLabel="Open settings">
        <Settings size={20} color="$textMuted" />
        <Text fontSize={13} color="$textMuted" fontFamily="$body">
          Settings
        </Text>
      </XStack>
    </XStack>
  );
}
