import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

type AuthState = { ready: boolean; session: Session | null; user: User | null };
const AuthContext = createContext<AuthState>({ ready: false, session: null, user: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ready: false, session: null, user: null });
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      let user = data.session?.user ?? null;
      if (data.session) {
        const validated = await supabase.auth.getUser();
        user = validated.data.user;
      }
      if (mounted) setState({ ready: true, session: data.session, user });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
      if (mounted) setState({ ready: true, session, user: session?.user ?? null });
      if (event === 'SIGNED_OUT') queryClient.clear();
      else void queryClient.invalidateQueries();
      void router.invalidate();
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient, router]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
