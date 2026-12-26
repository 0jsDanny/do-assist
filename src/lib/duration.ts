const DAYS_PER_UNIT: Array<[RegExp, number]> = [
  [/^(minutos?|mins?)$/, 1 / 1440],
  [/^(horas?|hs?)$/, 1 / 24],
  [/^(dias?|d)$/, 1],
  [/^(semanas?|sem)$/, 7],
  [/^(mes|meses)$/, 365.25 / 12],
  [/^anos?$/, 365.25],
];

const AMOUNT_AND_UNIT = /(\d+(?:\.\d+)?)\s*(minutos?|mins?|horas?|hs?|dias?|d|semanas?|sem|meses|mes|anos?)\b/g;

/**
 * Days described by a free-text interval ("6 horas", "1 ano e 6 meses").
 * Null when there is no number with a known unit, so the text is not compared.
 */
export function parseDurationDays(text: string): number | null {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2');

  let total: number | null = null;
  for (const [, amount, unit] of normalized.matchAll(AMOUNT_AND_UNIT)) {
    const factor = DAYS_PER_UNIT.find(([pattern]) => pattern.test(unit))![1];
    total = (total ?? 0) + Number(amount) * factor;
  }
  return total;
}
