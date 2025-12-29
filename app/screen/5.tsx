import { useRouter } from 'expo-router';
import { MatchingScreen } from '@/components/domain/lesson/MatchingScreen';

export default function Screen5() {
  const router = useRouter();

  return (
    <MatchingScreen
      question="Match each behavior with its impact:"
      pairs={[
        {
          leftId: 'behavior_1',
          leftText: 'Interrupting',
          rightId: 'impact_1',
          rightText: 'Speaker feels unheard',
        },
        {
          leftId: 'behavior_2',
          leftText: 'Active listening',
          rightId: 'impact_2',
          rightText: 'Builds trust',
        },
        {
          leftId: 'behavior_3',
          leftText: 'Dismissing feelings',
          rightId: 'impact_3',
          rightText: 'Creates distance',
        },
        {
          leftId: 'behavior_4',
          leftText: 'Asking questions',
          rightId: 'impact_4',
          rightText: 'Shows curiosity',
        },
      ]}
      totalScreens={12}
      currentScreen={8}
      onContinue={() => router.push('/screen/1' as any)}
      onClose={() => router.back()}
    />
  );
}
