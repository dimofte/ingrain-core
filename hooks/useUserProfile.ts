import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/stores/useAuthStore';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  auth_provider: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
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
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('User profile not found');
      }

      return data as UserProfile;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
