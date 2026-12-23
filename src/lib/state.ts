import { useCallback, useEffect, useState } from 'react';

export interface Prefs {
  tuning: string;
  labels: 'degrees' | 'notes';
  colours: 'root' | 'each';
  leftHanded: boolean;
}

const DEFAULTS: Prefs = { tuning: 'standard', labels: 'degrees', colours: 'root', leftHanded: false };
const STORE = 'wil-handbook';

function stored(): Partial<Prefs> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Prefs>;
  } catch {
    return {};
  }
}

/** Display settings shared by every page. A tuning in the link wins over the saved one. */
export function usePrefs(initial: Partial<Prefs> = {}): [Prefs, (change: Partial<Prefs>) => void] {
  const [prefs, setPrefs] = useState<Prefs>({ ...DEFAULTS, ...initial });
  useEffect(() => {
    const tuning = new URLSearchParams(location.search).get('tuning');
    setPrefs((p) => ({ ...p, ...stored(), ...(tuning ? { tuning } : {}) }));
  }, []);
  const change = useCallback((c: Partial<Prefs>) => {
    setPrefs((p) => ({ ...p, ...c }));
    try {
      localStorage.setItem(STORE, JSON.stringify({ ...stored(), ...c }));
    } catch {
      // Private windows may refuse storage; the setting still applies to this visit.
    }
    if (c.tuning) writeQuery({ tuning: c.tuning === 'standard' ? null : c.tuning });
  }, []);
  return [prefs, change];
}

export function writeQuery(values: Record<string, string | null>): void {
  const url = new URL(location.href);
  for (const [k, v] of Object.entries(values)) {
    if (v === null) url.searchParams.delete(k);
    else url.searchParams.set(k, v);
  }
  history.replaceState(history.state, '', url);
}

/** State that lives in the address bar, so any view can be bookmarked or shared. */
export function useQueryState<T extends Record<string, string>>(initial: T): [T, (change: Partial<T>) => void] {
  const [state, setState] = useState(initial);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const found = Object.keys(initial).flatMap((k) => {
      const v = query.get(k);
      return v === null ? [] : [[k, v] as const];
    });
    if (found.length) setState((s) => ({ ...s, ...Object.fromEntries(found) }));
    // Read once: later changes are written by the setter below.
  }, []);
  const change = useCallback((c: Partial<T>) => {
    setState((s) => ({ ...s, ...c }));
    writeQuery(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v === '' ? null : (v as string)])));
  }, []);
  return [state, change];
}

export const href = (path: string): string => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
