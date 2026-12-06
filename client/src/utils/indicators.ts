/**
 * Acid–base indicators at 25 °C and the pH range each one changes colour over.
 * The range is what matters to a titration: an indicator marks a step only when
 * the curve passes through that whole range within a small volume around the
 * equivalence, so the colour change lands on the step instead of trailing off
 * along the buffer region.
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

/** How much of the equivalence volume the whole colour change may take. */
const FIT_TOLERANCE = 0.02;

type CurvePoint = { volume: number; pH: number };

/** Where the curve first reaches a pH, interpolated between its samples. */
function crossingVolume(curve: CurvePoint[], pH: number): number | null {
  for (let index = 1; index < curve.length; index += 1) {
    const before = curve[index - 1];
    const after = curve[index];

    if (
      (before.pH - pH) * (after.pH - pH) <= 0 &&
      before.pH !== after.pH
    ) {
      const part = (pH - before.pH) / (after.pH - before.pH);

      return before.volume + part * (after.volume - before.volume);
    }
  }

  return null;
}

/**
 * The indicators whose whole colour change the curve passes through in no more
 * than about 2% of the equivalence volume, and within 2% of it. Only then is
 * the colour change a sharp signal at the step itself.
 */
export function indicatorsIn(
  curve: CurvePoint[],
  equivalences: number[]
): Indicator[] {
  return INDICATORS.filter((indicator) =>
    equivalences.some((volume) => {
      const lowEdge = crossingVolume(curve, indicator.low);
      const highEdge = crossingVolume(curve, indicator.high);

      if (lowEdge === null || highEdge === null) {
        return false;
      }

      const from = Math.min(lowEdge, highEdge);
      const to = Math.max(lowEdge, highEdge);
      const slack = FIT_TOLERANCE * volume;

      return (
        to - from <= slack && from >= volume - slack && to <= volume + slack
      );
    })
  );
}

/**
 * The indicator whose colour change comes nearest an equivalence, measured to
 * the nearer end of its range. Only used once nothing fits, where it is the
 * least bad compromise rather than a recommendation.
 */
export function closestIndicator(pHs: number[]): Indicator | null {
  let best: { indicator: Indicator; distance: number } | null = null;

  for (const pH of pHs) {
    for (const indicator of INDICATORS) {
      const distance = Math.min(
        Math.abs(indicator.low - pH),
        Math.abs(indicator.high - pH)
      );

      if (best === null || distance < best.distance) {
        best = { indicator, distance };
      }
    }
  }

  return best?.indicator ?? null;
}
