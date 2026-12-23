import type { Voicing } from '@/lib/voicings';
import { degreeFamily, type Degree } from '@/lib/theory';

const X = 32;
const Y = 30;
const DX = 20;
const DY = 24;
const ROWS = 4;

/** Standard chord box, nut at the top. Dots carry the same labels as the neck; fingers sit in the row below. */
export function ChordDiagram({ voicing, leftHanded, labelOf }: {
  readonly voicing: Voicing; readonly leftHanded: boolean; readonly labelOf: (degree: Degree) => string;
}): React.ReactElement {
  const { frets, fingers, barre, degrees } = voicing;
  const held = frets.filter((f): f is number => f !== null && f > 0);
  const first = Math.max(0, ...held) <= ROWS ? 1 : Math.min(...held);
  const last = frets.length - 1;
  const x = (s: number): number => X + (leftHanded ? last - s : s) * DX;
  const y = (f: number): number => Y + (f - first + 0.5) * DY;
  return (
    <svg className="diagram" viewBox={`0 0 ${X * 2 + last * DX} ${Y + ROWS * DY + 26}`} aria-hidden="true">
      {frets.map((_, s) => <path key={s} d={`M${x(s)} ${Y}V${Y + ROWS * DY}`} className="line" />)}
      {Array.from({ length: ROWS + 1 }, (_, i) => (
        <path key={i} d={`M${X} ${Y + i * DY}H${X + last * DX}`} className={i === 0 && first === 1 ? 'nut' : 'line'} />
      ))}
      {first > 1 && <text x={leftHanded ? X + last * DX + 14 : X - 14} y={y(first) + 5} className="base" style={{ textAnchor: leftHanded ? 'start' : 'end' }}>{first}</text>}
      {barre && <path d={`M${x(barre.from)} ${y(barre.fret)}H${x(barre.to)}`} className="barre" />}
      {frets.map((f, s) => {
        if (f === null) return <path key={s} d={`M${x(s) - 4} ${Y - 16}l8 8m0 -8l-8 8`} className="mute" />;
        if (f === 0) return <circle key={s} cx={x(s)} cy={Y - 12} r="4.5" className="open" />;
        return (
          <g key={s} data-family={degreeFamily(degrees[s]!)}>
            <circle cx={x(s)} cy={y(f)} r="9" className="dot" />
            <text x={x(s)} y={y(f) + 4.5} className="tone">{labelOf(degrees[s]!)}</text>
            <text x={x(s)} y={Y + ROWS * DY + 20} className="finger">{fingers[s]}</text>
          </g>
        );
      })}
    </svg>
  );
}
