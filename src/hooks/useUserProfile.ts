import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/http';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/stores/useAuthStore';

export interface UserProfile {
  id: string;
  email: string | null;
  auth_provider: string | null;
  last_login_at: string | null;
  created_at: string;
  display_name: string | null;
  timezone: string | null;
  onboarding_completed: boolean;
  notifications_enabled: boolean;
  notification_time: string | null;
  notification_types: string[] | null;
  last_notification_at: string | null;
  can_report: boolean;
  /** QA-only affordances (e.g. skip-lesson). Server-controlled; default false. */
  qa_mode: boolean;
}

/**
 * Fetch user profile from public.users table.
 *
 * Uses React Query for caching and the queryKeys factory for consistent cache keys.
 * Automatically uses the current authenticated user's ID.
 */
export const useUserProfile = () => {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;

  return useQuery({
    queryKey: queryKeys.user.profile(userId || ''),
    queryFn: async (): Promise<UserProfile> => {
      if (!userId) {
        throw new Error('No authenticated user');
      }

      const { data } = await apiFetch<UserProfile>('/v1/me');
      return data;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
