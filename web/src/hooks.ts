import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { subscribe } from './data/store';

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

/** Loads learner data and reloads whenever the store changes. */
export function useStoreData<T>(load: () => Promise<T>, initial: T): { data: T; loading: boolean; error: boolean } {
  const [state, setState] = useState({ data: initial, loading: true, error: false });
  const run = useCallback(() => {
    load()
      .then((data) => setState({ data, loading: false, error: false }))
      .catch((err: unknown) => {
        console.error('Failed to load learner data', err);
        setState((s) => ({ ...s, loading: false, error: true }));
      });
    // `load` identity is the caller's responsibility (pass a module-level function or useCallback).
  }, [load]);
  useEffect(() => {
    run();
    return subscribe(run);
  }, [run]);
  return state;
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(text: string) {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  window.speechSynthesis.speak(u);
}
