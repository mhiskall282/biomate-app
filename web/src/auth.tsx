// Account state for the PWA (ADR-0007). The session itself is an HttpOnly cookie the page can't
// read; we only cache the non-secret profile so the app can show who is signed in while offline.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiFailure, authApi, friendlyMessage, meApi, setUnauthenticatedHandler, type SyncState, type User } from './api/client';
import { deleteAllData, exportLearningState, importLearningState, subscribe, type LearningState } from './data/store';
import { useSettings } from './settings';

const PROFILE_KEY = 'biomate.account.v1';
const SYNC_DEBOUNCE_MS = 4000;

export type SyncStatus = { state: 'idle' | 'syncing' | 'error'; lastSyncedAt?: number; message?: string };

interface AuthCtx {
  /** undefined while the first session check runs; null when signed out (guest). */
  user: User | null | undefined;
  sync: SyncStatus;
  signIn: (username: string, password: string) => Promise<User>;
  register: (body: Parameters<typeof authApi.register>[0]) => Promise<User>;
  /** Ends the session and wipes this device's learner data (shared devices). */
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
  /** Forget the account locally without contacting the server (after account deletion). */
  forget: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | undefined>(undefined);

function readCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function cacheUser(user: User | null) {
  if (user) localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
  else localStorage.removeItem(PROFILE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { update: updateSettings, reset: resetSettings } = useSettings();
  const [user, setUserState] = useState<User | null | undefined>(() => readCachedUser() ?? undefined);
  const [sync, setSync] = useState<SyncStatus>({ state: 'idle' });
  const importing = useRef(false);
  const syncing = useRef<Promise<void> | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const setUser = useCallback(
    (next: User | null) => {
      cacheUser(next);
      userRef.current = next;
      setUserState(next);
      if (next?.settings) {
        const { textSize, highContrast } = next.settings;
        updateSettings({
          ...(textSize ? { textSize } : {}),
          ...(typeof highContrast === 'boolean' ? { highContrast } : {}),
        });
      }
    },
    [updateSettings],
  );

  const syncNow = useCallback(async () => {
    const current = userRef.current;
    if (!current || current.mustChangePassword || !navigator.onLine) return;
    if (syncing.current) return syncing.current;
    syncing.current = (async () => {
      setSync((s) => ({ ...s, state: 'syncing', message: undefined }));
      try {
        const local = await exportLearningState();
        const { state } = await meApi.sync(local as unknown as SyncState);
        importing.current = true;
        try {
          await importLearningState(state as unknown as LearningState);
        } finally {
          importing.current = false;
        }
        setSync({ state: 'idle', lastSyncedAt: Date.now() });
      } catch (err) {
        if (err instanceof ApiFailure && err.code === 'unauthenticated') return;
        console.warn('Sync failed', err instanceof ApiFailure ? err.code : err);
        setSync((s) => ({ ...s, state: 'error', message: friendlyMessage(err) }));
      } finally {
        syncing.current = undefined;
      }
    })();
    return syncing.current;
  }, []);

  // Confirm the session with the server on start; keep the cached profile if we're offline.
  useEffect(() => {
    let cancelled = false;
    authApi
      .session()
      .then(({ user: u }) => {
        if (cancelled) return;
        if (u) setUser(u);
        else {
          cacheUser(null);
          setUserState(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiFailure && (err.code === 'offline' || err.code === 'network' || err.code === 'timeout')) {
          setUserState((u) => (u === undefined ? null : u));
        } else {
          cacheUser(null);
          setUserState(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [setUser]);

  // Any 401 from the API means the session ended (expired, revoked, disabled).
  useEffect(() => {
    setUnauthenticatedHandler(() => {
      if (userRef.current) {
        cacheUser(null);
        setUserState(null);
      }
    });
    return () => setUnauthenticatedHandler(undefined);
  }, []);

  // Sync when signed in: now, when the app comes back to the foreground, after local changes, and when back online.
  const userId = user?.id;
  const mustChange = user?.mustChangePassword;
  useEffect(() => {
    if (!userId || mustChange) return;
    void syncNow();
    const onVisible = () => document.visibilityState === 'visible' && void syncNow();
    const onOnline = () => void syncNow();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    const unsubscribe = subscribe(() => {
      if (importing.current) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void syncNow(), SYNC_DEBOUNCE_MS);
    });
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      unsubscribe();
      clearTimeout(timer.current);
    };
  }, [userId, mustChange, syncNow]);

  const wipeDevice = useCallback(async () => {
    clearTimeout(timer.current);
    cacheUser(null);
    setUserState(null);
    setSync({ state: 'idle' });
    await deleteAllData();
    resetSettings();
  }, [resetSettings]);

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      sync,
      async signIn(username, password) {
        const { user: u } = await authApi.login(username, password);
        setUser(u);
        return u;
      },
      async register(body) {
        const { user: u } = await authApi.register(body);
        setUser(u);
        return u;
      },
      async signOut() {
        // Push the latest progress first so nothing is lost, then end the session and wipe the device.
        await syncNow().catch(() => {});
        await authApi.logout().catch(() => {});
        await wipeDevice();
      },
      setUser: (u) => setUser(u),
      forget: wipeDevice,
      syncNow,
    }),
    [user, sync, setUser, syncNow, wipeDevice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
