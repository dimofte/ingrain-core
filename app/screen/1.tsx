import { useRouter } from 'expo-router';
import { InformationScreen } from '@/components/domain/lesson/InformationScreen';

export default function Screen1() {
  const router = useRouter();

  return (
    <InformationScreen
      title="What is Active Listening?"
      paragraphs={[
        "Active listening isn't just hearing words—it's fully engaging with another person's message. It means setting aside your own thoughts to truly understand theirs.",
        'Most of us retain only 25% of what we hear. The rest gets lost to distractions and the urge to respond before the other person finishes.',
      ]}
      totalScreens={12}
      currentScreen={3}
      onContinue={() => router.push('/screen/2' as any)}
      onClose={() => router.back()}
    />
  );
}
