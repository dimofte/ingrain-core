import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

export const useSupabaseAuthSync = () => {
  const setSession = useAuthStore((s) => s.setSession);
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setActiveUser = useSettingsStore((s) => s.setActiveUser);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error('Failed to load session:', error);
        }
        setSession(session);
        setUser(session?.user ?? null);
        setActiveUser(session?.user?.id ?? null);
        setLoading(false);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Failed to load session:', error);
        setSession(null);
        setUser(null);
        setActiveUser(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setActiveUser(session?.user?.id ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [setActiveUser, setLoading, setSession, setUser]);
};
