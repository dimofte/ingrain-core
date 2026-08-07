import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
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

      const { data, error } = await supabase
        .from('users')
        .select(
          [
            'id',
            'email',
            'display_name',
            'timezone',
            'onboarding_completed',
            'notifications_enabled',
            'notification_time',
            'notification_types',
            'last_notification_at',
            'created_at',
            'last_login_at',
            'auth_provider',
            'can_report',
            'qa_mode',
          ].join(',')
        )
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        // We hold a valid session but the server has no profile row for this
        // user — the account no longer exists server-side (e.g. deleted, or a
        // local `db reset` wiped auth.users while the session persisted). The
        // stale JWT stays valid until it expires, so proactively sign out to
        // clear it and route back to auth instead of looping on 0-row fetches.
        await supabase.auth.signOut();
        throw new Error('User profile not found');
      }

      return data as unknown as UserProfile;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
