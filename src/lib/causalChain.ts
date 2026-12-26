import type { CausalLine, PartILineKey } from '../types/sim';

const LINES: PartILineKey[] = ['a', 'b', 'c', 'd'];

function hasContent(line: CausalLine): boolean {
  return Boolean(line.cid.trim() || line.descricao.trim() || line.tempo.trim());
}

/** Filled Part I lines, oldest event first (d → a). */
export function toChronological(parteI: Record<PartILineKey, CausalLine>): CausalLine[] {
  return [...LINES].reverse().map((key) => parteI[key]).filter(hasContent);
}

/**
 * Writes up to four events (oldest first) back to Part I without gaps:
 * the latest event always lands on line (a), however short the chain is.
 */
export function fromChronological(events: CausalLine[]): Record<PartILineKey, CausalLine> {
  const latestFirst = events.filter(hasContent).slice(0, LINES.length).reverse();
  const at = (i: number): CausalLine => latestFirst[i] ?? { cid: '', descricao: '', tempo: '' };
  return { a: at(0), b: at(1), c: at(2), d: at(3) };
}
