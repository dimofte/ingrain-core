import { useLocalSearchParams } from 'expo-router';
import { LessonPlayer } from '@/components/domain/lesson';

export default function LessonContentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  if (!id) {
    return null;
  }

  return <LessonPlayer lessonId={id} />;
}
