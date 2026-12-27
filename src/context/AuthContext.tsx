import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { UserRoleRow } from '../types';
import { getSupabaseClient } from '../lib/supabaseClient';
import { useStore } from './StoreContext';

import { resolveLoginEmail, sanitizeStaffError } from '../lib/validators';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  roleRecord: UserRoleRow | null;
  roleLoading: boolean;
  isOwner: boolean;
  isStaff: boolean;
  isAuthorized: boolean;
  authError: string | null;
  signIn: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshRole: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { dbConfig } = useStore();
  const [session, setSession] = useState<Session | null>(null);
  const [roleRecord, setRoleRecord] = useState<UserRoleRow | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadRoleForUser = useCallback(
    async (userId: string | undefined): Promise<{ ok: boolean; error?: string }> => {
      const client = getSupabaseClient();
      if (!client || !userId) {
        setRoleRecord(null);
        setRoleLoading(false);
        return { ok: false, error: 'Not signed in.' };
      }

      setRoleLoading(true);
      try {
        let { data, error } = await client
          .from('user_roles')
          .select('user_id, full_name, username, role, is_active, created_at')
          .eq('user_id', userId)
          .maybeSingle();

        // Backwards compatibility if the username column migration has not been run yet
        if (error && (error.code === '42703' || (error.message || '').toLowerCase().includes('username'))) {
          const fallback = await client
            .from('user_roles')
            .select('user_id, full_name, role, is_active, created_at')
            .eq('user_id', userId)
            .maybeSingle();
          if (fallback.error) {
            error = fallback.error;
            data = null;
          } else {
            error = null;
            data = fallback.data
              ? ({ ...fallback.data, username: null } as unknown as typeof data)
              : null;
          }
        }

        if (error) {
          setRoleRecord(null);
          const msg = error.message || '';
          const friendly =
            error.code === '42P01' ||
            error.code === 'PGRST205' ||
            msg.toLowerCase().includes('could not find the table') ||
            msg.toLowerCase().includes('does not exist')
              ? 'Database table "user_roles" is missing. Run the setup SQL script in your Supabase SQL Editor first.'
              : `Role check failed: ${sanitizeStaffError(msg)}`;
          setAuthError(friendly);
          return { ok: false, error: friendly };
        }

        if (!data) {
          setRoleRecord(null);
          const friendly =
            'Login worked, but this account has no assigned role yet. Ask the owner to check your access.';
          setAuthError(friendly);
          return { ok: false, error: friendly };
        }

        const row = data as UserRoleRow;
        if (!row.is_active) {
          // Immediate revocation if Owner deactivated this staff account
          setRoleRecord(null);
          const friendly = 'Your account access has been disabled by the owner.';
          setAuthError(friendly);
          await client.auth.signOut();
          setSession(null);
          return { ok: false, error: friendly };
        }

        setRoleRecord(row);
        setAuthError(null);
        return { ok: true };
      } catch (err) {
        setRoleRecord(null);
        const friendly =
          err instanceof Error
            ? sanitizeStaffError(err.message)
            : 'Could not verify account role.';
        setAuthError(friendly);
        return { ok: false, error: friendly };
      } finally {
        setRoleLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setSession(null);
      setRoleRecord(null);
      setAuthError(null);
      setRoleLoading(false);
      return;
    }

    let active = true;
    setRoleLoading(true);

    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      void loadRoleForUser(data.session?.user?.id);
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      if (nextSession?.user?.id) {
        void loadRoleForUser(nextSession.user.id);
      } else {
        setRoleRecord(null);
        setRoleLoading(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [dbConfig.url, dbConfig.anonKey, loadRoleForUser]);

  const signIn = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, error: 'Connect a Supabase database first before signing in.' };
      }

      const resolved = resolveLoginEmail(identifier);
      if (!resolved.ok) {
        setAuthError(resolved.error);
        return { ok: false, error: resolved.error };
      }

      setAuthError(null);
      const { data, error } = await client.auth.signInWithPassword({
        email: resolved.email,
        password,
      });
      if (error) {
        const lower = (error.message || '').toLowerCase();
        const friendly = lower.includes('invalid login credentials')
          ? 'Invalid email/username or password.'
          : sanitizeStaffError(error.message);
        setAuthError(friendly);
        return { ok: false, error: friendly };
      }
      const roleCheck = await loadRoleForUser(data.user?.id);
      if (!roleCheck.ok) {
        return {
          ok: false,
          error:
            roleCheck.error ||
            'Account access is disabled or no Owner/Staff role is assigned to this account.',
        };
      }
      return { ok: true };
    },
    [loadRoleForUser]
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setSession(null);
    setRoleRecord(null);
    setAuthError(null);
  }, []);

  const refreshRole = useCallback(async () => {
    const res = await loadRoleForUser(session?.user?.id);
    return res.ok;
  }, [loadRoleForUser, session?.user?.id]);

  const isOwner = Boolean(roleRecord?.role === 'owner' && roleRecord.is_active);
  const isStaff = Boolean(roleRecord?.role === 'staff' && roleRecord.is_active);
  const isAuthorized = isOwner || isStaff;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      roleRecord,
      roleLoading,
      isOwner,
      isStaff,
      isAuthorized,
      authError,
      signIn,
      signOut,
      refreshRole,
    }),
    [session, roleRecord, roleLoading, isOwner, isStaff, isAuthorized, authError, signIn, signOut, refreshRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
