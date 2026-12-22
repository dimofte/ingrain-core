import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/http';
import { queryKeys } from '@/lib/queryKeys';
import { useUserStore } from '@/stores/useUserStore';

export interface UserProfile {
  id: string;
  created_at: string;
  timezone: string | null;
  onboarding_completed: boolean;
  notifications_enabled: boolean;
  notification_time: string | null;
  notification_types: string[] | null;
  last_notification_at: string | null;
  /** QA-only affordances (e.g. skip-lesson). Server-controlled; default false. */
  qa_mode: boolean;
}

/**
 * Fetch the learner's profile. It holds no personal data.
 *
 * Uses React Query for caching and the queryKeys factory for consistent cache keys.
 */
export const useUserProfile = () => {
  const user = useUserStore((s) => s.user);
  const userId = user?.id;

  return useQuery({
    queryKey: queryKeys.user.profile(userId || ''),
    queryFn: async (): Promise<UserProfile> => {
      if (!userId) {
        throw new Error('No user');
      }

      const { data } = await apiFetch<UserProfile>('/v1/me');
      return data;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
