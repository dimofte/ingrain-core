import { useLocalSearchParams } from 'expo-router';
import { LessonPlayer } from '@/components/domain/lesson';
import { ACTIVE_LISTENING_COURSE_ID } from '@/constants/courses';

export default function LessonContentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  if (!id) {
    return null;
  }

  return <LessonPlayer lessonId={id} courseId={ACTIVE_LISTENING_COURSE_ID} />;
}
