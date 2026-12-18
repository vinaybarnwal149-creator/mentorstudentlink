'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getAccessToken } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types';

export function useAuth(redirectToLogin = false) {
  const router = useRouter();
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        setUser(null);
        if (redirectToLogin && typeof window !== 'undefined') {
          const redirect = encodeURIComponent(window.location.pathname + window.location.search);
          router.replace(`/login?redirect=${redirect}`);
        }
        return;
      }
      const profile = await api.me();
      setUser(profile);
    } catch {
      setUser(null);
      if (redirectToLogin && typeof window !== 'undefined') {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search);
        router.replace(`/login?redirect=${redirect}`);
      }
    } finally {
      setLoading(false);
    }
  }, [redirectToLogin, router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
  }, [router]);

  return { user, loading, refresh, signOut, setUser };
}
