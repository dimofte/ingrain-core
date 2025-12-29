import { useRouter } from 'expo-router';
import { MCQScreen } from '@/components/domain/lesson/MCQScreen';

export default function Screen2() {
  const router = useRouter();

  return (
    <MCQScreen
      question="Which response best acknowledges the speaker's feelings?"
      options={[
        {
          id: 'opt_a',
          text: '"That sounds really frustrating."',
          isCorrect: true,
        },
        {
          id: 'opt_b',
          text: '"Have you tried talking to HR about it?"',
          isCorrect: false,
        },
        {
          id: 'opt_c',
          text: '"At least you still have a job."',
          isCorrect: false,
        },
        {
          id: 'opt_d',
          text: '"Something similar happened to me once."',
          isCorrect: false,
        },
      ]}
      correctFeedback="Naming their emotion shows you're truly listening and validates their experience without trying to fix it."
      incorrectFeedback="Jumping to solutions skips acknowledging their feelings. First validate their emotion, then explore solutions together."
      totalScreens={12}
      currentScreen={4}
      onContinue={() => router.push('/screen/3' as any)}
      onClose={() => router.back()}
    />
  );
}
