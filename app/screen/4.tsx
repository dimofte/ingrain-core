import { useRouter } from 'expo-router';
import { OrderingScreen } from '@/components/domain/lesson/OrderingScreen';

export default function Screen4() {
  const router = useRouter();

  return (
    <OrderingScreen
      question="Arrange the phrases to form a complete thought:"
      phrases={[
        {
          id: 'phrase_1',
          text: 'Jumping to solutions skips',
          correctOrder: 1,
        },
        {
          id: 'phrase_2',
          text: 'acknowledging their feelings.',
          correctOrder: 2,
        },
        {
          id: 'phrase_3',
          text: 'First validate their emotion, then explore solutions together.',
          correctOrder: 3,
        },
      ]}
      totalScreens={12}
      currentScreen={6}
      onContinue={() => router.push('/screen/5' as any)}
      onClose={() => router.back()}
    />
  );
}
