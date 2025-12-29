import { useRouter } from 'expo-router';
import { MultiSelectScreen } from '@/components/domain/lesson/MultiSelectScreen';

export default function Screen3() {
  const router = useRouter();

  return (
    <MultiSelectScreen
      question="Which of these are signs of active listening?"
      options={[
        {
          id: 'opt_a',
          text: 'Making eye contact',
          isCorrect: true,
        },
        {
          id: 'opt_b',
          text: 'Nodding occasionally',
          isCorrect: true,
        },
        {
          id: 'opt_c',
          text: 'Planning your response while they talk',
          isCorrect: false,
        },
        {
          id: 'opt_d',
          text: 'Checking your phone briefly',
          isCorrect: false,
        },
      ]}
      correctFeedback="Eye contact and nodding show you're engaged. These non-verbal cues help the speaker feel heard and understood."
      incorrectFeedback="Planning your response means you're not fully present. Nodding is also a key sign of engagement you missed."
      totalScreens={12}
      currentScreen={5}
      onContinue={() => router.push('/screen/4' as any)}
      onClose={() => router.back()}
    />
  );
}
