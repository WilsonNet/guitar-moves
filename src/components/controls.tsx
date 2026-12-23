import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TUNINGS } from '@/lib/fretboard';
import { noteName, plainName, spellRoot, type Degree } from '@/lib/theory';
import type { Prefs } from '@/lib/state';

export function RootPicker({ value, degrees, onChange }: {
  readonly value: number; readonly degrees: readonly Degree[]; readonly onChange: (name: string) => void;
}): React.ReactElement {
  return (
    <div className="roots" role="group" aria-label="Root note">
      {Array.from({ length: 12 }, (_, i) => (i + 9) % 12).map((pc) => {
        const root = spellRoot(pc, degrees);
        return (
          <button key={pc} type="button" className="button" aria-pressed={pc === value} onClick={() => onChange(plainName(root))}>
            {noteName(root)}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  readonly label: string; readonly value: T;
  readonly options: readonly (readonly [T, string])[]; readonly onChange: (value: T) => void;
}): React.ReactElement {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function ViewOptions({ prefs, change }: {
  readonly prefs: Prefs; readonly change: (c: Partial<Prefs>) => void;
}): React.ReactElement {
  return (
    <>
      <Segmented label="Note labels" value={prefs.labels} onChange={(labels) => change({ labels })}
        options={[['degrees', 'Intervals'], ['notes', 'Note names']]} />
      <Segmented label="Note colours" value={prefs.colours} onChange={(colours) => change({ colours })}
        options={[['root', 'Mark root'], ['each', 'Colour all']]} />
      <label className="check">
        <input type="checkbox" checked={prefs.leftHanded} onChange={(e) => change({ leftHanded: e.target.checked })} />
        Left-handed
      </label>
    </>
  );
}

/** Lives in the site header, next to the navigation. */
export function TuningSelect({ prefs, change }: {
  readonly prefs: Prefs; readonly change: (c: Partial<Prefs>) => void;
}): React.ReactElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.getElementById('header-tuning');
    el?.replaceChildren();
    setSlot(el);
  }, []);
  return slot && createPortal(
    <select className="select" aria-label="Tuning" value={prefs.tuning} onChange={(e) => change({ tuning: e.target.value })}>
      {TUNINGS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>, slot);
}
