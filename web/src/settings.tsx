import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type TextSize = 'normal' | 'large' | 'xlarge';

export interface Settings {
  onboarded: boolean;
  textSize: TextSize;
  highContrast: boolean;
}

const KEY = 'biomate.settings.v1';
const DEFAULTS: Settings = { onboarded: false, textSize: 'normal', highContrast: false };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      onboarded: parsed.onboarded === true,
      textSize: parsed.textSize === 'large' || parsed.textSize === 'xlarge' ? parsed.textSize : 'normal',
      highContrast: parsed.highContrast === true,
    };
  } catch {
    return DEFAULTS;
  }
}

interface Ctx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

const SettingsContext = createContext<Ctx | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
    document.documentElement.dataset.textSize = settings.textSize;
    document.documentElement.dataset.contrast = settings.highContrast ? 'high' : 'normal';
  }, [settings]);

  // Stable actions: consumers (e.g. the auth provider) can depend on them without re-running effects
  // every time a setting changes. A patch that changes nothing keeps the same state object.
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      return (Object.keys(next) as (keyof Settings)[]).every((k) => next[k] === s[k]) ? s : next;
    });
  }, []);
  const reset = useCallback(() => setSettings(DEFAULTS), []);
  const value = useMemo<Ctx>(() => ({ settings, update, reset }), [settings, update, reset]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
