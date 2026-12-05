/**
 * Acid–base indicators at 25 °C and the pH range each one changes colour over.
 * The range is what matters to a titration: one that sits inside a jump marks
 * that equivalence, while one that only overlaps it changes somewhere else on
 * the curve and signals nothing sharp.
 */

export type PHRange = { low: number; high: number };

export type Indicator = PHRange & {
  id: string;
  name: string;
};

export const INDICATORS: Indicator[] = [
  { id: "methyl-orange", name: "Methyl orange", low: 3.1, high: 4.4 },
  { id: "methyl-red", name: "Methyl red", low: 4.4, high: 6.2 },
  { id: "bromothymol-blue", name: "Bromothymol blue", low: 6.0, high: 7.6 },
  { id: "phenolphthalein", name: "Phenolphthalein", low: 8.2, high: 10.0 },
  { id: "alizarin-yellow", name: "Alizarin yellow R", low: 10.1, high: 12.0 },
];

/**
 * Whether the whole colour change falls inside a jump, between the pH just
 * before the steep part and just after it. Only then does the indicator's
 * endpoint land on the equivalence itself.
 */
export function changesWithin(indicator: Indicator, jump: PHRange): boolean {
  return indicator.low >= jump.low && indicator.high <= jump.high;
}

/** Every indicator whose whole colour change fits inside one of the jumps. */
export function indicatorsIn(jumps: PHRange[]): Indicator[] {
  return INDICATORS.filter((indicator) =>
    jumps.some((jump) => changesWithin(indicator, jump))
  );
}
