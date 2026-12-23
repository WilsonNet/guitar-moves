import { href } from '@/lib/state';
import { noteName, plainName, scaleChords, type Shape, type Spelled } from '@/lib/theory';

export function ChordLinks({ root, shape, title }: {
  readonly root: Spelled; readonly shape: Shape; readonly title: string;
}): React.ReactElement | null {
  const chords = scaleChords(root, shape.degrees);
  if (chords.length === 0) return null;
  return (
    <section>
      <h2>Chords in {title}</h2>
      <ul className="chord-links">
        {chords.map((c) => (
          <li key={c.numeral}>
            <a href={`${href('chords/')}?root=${encodeURIComponent(plainName(c.root))}&type=${c.quality.id}`}>
              <strong>{noteName(c.root)}{c.quality.symbol}</strong>
              <span>{c.numeral}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
