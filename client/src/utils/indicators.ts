/**
 * Acid–base indicators at 25 °C and the pH range each one changes colour over.
 * The range is what matters to a titration: an indicator marks a step only when
 * the curve passes through that whole range within a small volume around the
 * equivalence, so the colour change lands on the step instead of trailing off
 * along the buffer region.
 */

export type Indicator = {
  id: string;
  name: string;
  low: number;
  high: number;
};

export const INDICATORS: Indicator[] = [
  { id: "methyl-orange", name: "Methyl orange", low: 3.1, high: 4.4 },
  { id: "methyl-red", name: "Methyl red", low: 4.4, high: 6.2 },
  { id: "bromothymol-blue", name: "Bromothymol blue", low: 6.0, high: 7.6 },
  { id: "phenolphthalein", name: "Phenolphthalein", low: 8.2, high: 10.0 },
  { id: "alizarin-yellow", name: "Alizarin yellow R", low: 10.1, high: 12.0 },
];

/** How much of the equivalence volume the whole colour change may take. */
const FIT_TOLERANCE = 0.02;

type CurvePoint = { volume: number; pH: number };

/** Where the curve first reaches a pH, interpolated between its samples. */
function crossingVolume(curve: CurvePoint[], pH: number): number | null {
  for (let index = 1; index < curve.length; index += 1) {
    const before = curve[index - 1];
    const after = curve[index];
    const span = after.pH - before.pH;

    if (span !== 0 && (before.pH - pH) * (after.pH - pH) <= 0) {
      const part = (pH - before.pH) / span;

      return before.volume + part * (after.volume - before.volume);
    }
  }

  return null;
}

/**
 * The indicators the curve crosses inside about 2% of the equivalence volume,
 * close enough to it to mark that step. One that changes gradually along the
 * buffer region is left out.
 */
export function indicatorsIn(
  curve: CurvePoint[],
  equivalences: number[]
): Indicator[] {
  return INDICATORS.filter((indicator) =>
    equivalences.some((volume) => {
      const low = crossingVolume(curve, indicator.low);
      const high = crossingVolume(curve, indicator.high);

      if (low === null || high === null) {
        return false;
      }

      const from = Math.min(low, high);
      const to = Math.max(low, high);
      const slack = FIT_TOLERANCE * volume;

      return (
        to - from <= slack && from >= volume - slack && to <= volume + slack
      );
    })
  );
}

/** The indicator whose range end is nearest a step's pH, or null without one. */
export function closestIndicator(pHs: number[]): Indicator | null {
  let nearest: Indicator | null = null;
  let best = Infinity;

  for (const indicator of INDICATORS) {
    for (const pH of pHs) {
      const distance = Math.min(
        Math.abs(indicator.low - pH),
        Math.abs(indicator.high - pH)
      );

      if (distance < best) {
        best = distance;
        nearest = indicator;
      }
    }
  }

  return nearest;
}
