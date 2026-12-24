// The little board on the circuit chart, with the breaker in question circled.
import { circuits, type CircuitId } from './circuits';

export function miniBoard(circled: CircuitId | null, down: boolean, withEv: boolean) {
  const row = circuits.filter((c) => c.id !== 'ev' || withEv);
  const pitch = 21,
    x0 = 62;
  const at = (i: number) => x0 + i * pitch;
  const i = row.findIndex((c) => c.id === circled);
  const wide = at(row.length) + 12;
  const label = circled
    ? `The board, with the ${row[i].name} breaker circled.`
    : 'A small drawing of the board.';
  return `<svg viewBox="0 0 ${wide} 128" role="img" aria-label="${label}">
    <rect class="paper" x="4" y="14" width="${wide - 8}" height="92" rx="7"/><path d="M14 34h${wide - 28}M14 84h${wide - 28}"/>
    <rect class="mini-main" x="18" y="40" width="30" height="38" rx="2"/><path class="mini-lever" d="M25 46h16v12H25z"/>
    ${row
      .map(
        (c, k) =>
          `<rect class="paper" x="${at(k)}" y="40" width="17" height="38" rx="2"/><rect class="mini-lever" x="${at(k) + 5}" y="${k === i && down ? 60 : 46}" width="7" height="12" rx="1.5"/>`,
      )
      .join('')}
    ${
      i < 0
        ? ''
        : `<path class="mini-ring" d="M${at(i) - 6} 62c-3-22 8-34 18-32 14 3 17 24 12 42-4 15-15 21-23 14-7-6-9-20-3-36"/><text x="${Math.min(wide - 34, Math.max(34, at(i) + 8))}" y="124">${row[i].name}</text>`
    }
  </svg>`;
}
