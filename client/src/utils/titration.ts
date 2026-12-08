/**
 * Titration at 25 °C: a weak acid with a strong monoprotic base, or a weak base
 * with a strong monoprotic acid.
 *
 * Each point is the exact equilibrium of the mixture, water included, from the
 * charge balance. For an acid, [H+] + [Na+] = [OH-] + C·z, where z is the mean
 * charge on the acid at that [H+]; for a base, [H+] + C·β = [OH-] + [Cl-],
 * where β is the share of the base still protonated. Both balances rise
 * monotonically with [H+], so bisecting over pH (log10 [H+]) finds the root at
 * every volume, including the near-vertical jumps at the equivalence points,
 * where neither the weak-acid nor the strong-base formula applies. Pure numbers
 * in, numbers out; invalid input throws a screen-ready message, the same
 * convention as acidBase.ts.
 */

import { KW } from "./acidBase";

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const VOLUME_ERROR = "Enter a volume greater than 0.";

/** The charge balance only changes sign outside this pH window. */
const PH_MIN = -2;
const PH_MAX = 16;

/** Half-width of the dense band drawn across each jump, in Veq1 units. */
const JUMP_HALF_WIDTH = 0.08;
/** Samples across one jump band. */
const JUMP_STEPS = 40;
/** Samples per Veq1 along the gentler stretches between jumps. */
const RUN_DENSITY = 30;
/**
 * How far either side of a jump it is measured, as a fraction of that step's
 * own equivalence volume.
 */
const JUMP_SPAN = 0.02;

/** Which way the pH runs as titrant goes in. */
export type TitrationDirection = "up" | "down";

type Segment = { from: number; to: number; steps: number };

/**
 * How the curve is sampled, in fractions of the first equivalence volume: a run
 * up to each jump, a dense band across it, then a final run past the last
 * proton. The last segment's end is where the curve stops.
 */
function sampling(protons: number): Segment[] {
  const segments: Segment[] = [];
  let start = 0;

  const run = (from: number, to: number) => {
    segments.push({ from, to, steps: Math.round((to - from) * RUN_DENSITY) });
  };

  for (let proton = 1; proton <= protons; proton += 1) {
    run(start, proton - JUMP_HALF_WIDTH);
    segments.push({
      from: proton - JUMP_HALF_WIDTH,
      to: proton + JUMP_HALF_WIDTH,
      steps: JUMP_STEPS,
    });
    start = proton + JUMP_HALF_WIDTH;
  }

  run(start, protons + 1);

  return segments;
}

export type TitrationInput = {
  /** Acid constants Ka₁, Ka₂, … in the order the protons are neutralised. */
  constants: number[];
  /** Acid concentration, mol/L. */
  acid: number;
  /** Acid volume, mL. */
  volume: number;
  /** Strong base concentration, mol/L. */
  titrant: number;
};

export type BaseTitrationInput = {
  /** Base constant Kb, at 25 °C. */
  kb: number;
  /** Base concentration, mol/L. */
  base: number;
  /** Base volume, mL. */
  volume: number;
  /** Strong acid concentration, mol/L. */
  titrant: number;
};

export type TitrationPoint = {
  /** Titrant added by this point, mL. */
  volume: number;
  pH: number;
};

/** One proton's worth of the curve: where it goes, and how sharply. */
export type EquivalencePoint = TitrationPoint & {
  /**
   * How far the pH moves across a window 2% of the first equivalence volume
   * either side of the step. The same window for every proton, so the values
   * compare; a small one is a bend rather than a jump.
   */
  jump: number;
};

export type TitrationState = {
  /** pKa of each proton, in the order they are neutralised. */
  pKa: number[];
  /** Which way the curve runs. */
  direction: TitrationDirection;
  /** One equivalence point per proton, in volume order. */
  equivalences: EquivalencePoint[];
  /** Half of the first equivalence volume, where pH ≈ pKa1. */
  halfEquivalenceVolume: number;
  halfEquivalencePH: number;
  /** The right edge of the curve, mL. */
  maxVolume: number;
  curve: TitrationPoint[];
};

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

function validated(input: TitrationInput): TitrationInput {
  if (input.constants.length === 0) throw new Error(CONCENTRATION_ERROR);

  return {
    constants: input.constants.map((constant) =>
      positive(constant, CONCENTRATION_ERROR)
    ),
    acid: positive(input.acid, CONCENTRATION_ERROR),
    volume: positive(input.volume, VOLUME_ERROR),
    titrant: positive(input.titrant, CONCENTRATION_ERROR),
  };
}

function validatedBase(input: BaseTitrationInput): BaseTitrationInput {
  return {
    kb: positive(input.kb, CONCENTRATION_ERROR),
    base: positive(input.base, CONCENTRATION_ERROR),
    volume: positive(input.volume, VOLUME_ERROR),
    titrant: positive(input.titrant, CONCENTRATION_ERROR),
  };
}

/**
 * Mean charge on the acid at [H+] = h, from 0 to the number of protons.
 *
 * With βⱼ = Ka₁·…·Kaⱼ each species H(n−j)A^j− weighs hⁿ⁻ʲ, so z is
 * Σ j·βⱼ·hⁿ⁻ʲ / Σ βⱼ·hⁿ⁻ʲ. Dividing every term by hⁿ leaves the ratio built
 * from (Kaⱼ / h), which cannot overflow for pH inside the bisection window
 * while the acid has only the handful of protons a real acid has.
 */
function acidCharge(hydrogen: number, constants: number[]): number {
  let term = 1;
  let denominator = 1;
  let numerator = 0;

  for (let proton = 1; proton <= constants.length; proton += 1) {
    term *= constants[proton - 1] / hydrogen;
    denominator += term;
    numerator += proton * term;
  }

  return numerator / denominator;
}

/**
 * Share of a weak base still holding its proton at [H+] = h. A base with Kb is
 * the conjugate of an acid with Ka = Kw / Kb, so this is h / (h + Ka) — the
 * mirror of the acid's charge fraction.
 */
function baseProtonation(hydrogen: number, kb: number): number {
  return hydrogen / (hydrogen + KW / kb);
}

/**
 * [H+] where the charge balance changes sign, by bisection over pH. Taking the
 * balance as a function keeps one solver for both titration directions, and
 * covers weak-acid, equivalence and strong-excess solutions alike.
 */
function phFromBalance(balance: (hydrogen: number) => number): number {
  let low = 10 ** -PH_MAX; // basic end of the window: balance < 0
  let high = 10 ** -PH_MIN; // acidic end: balance > 0

  for (let step = 0; step < 100; step += 1) {
    const mid = Math.sqrt(low * high);

    if (balance(mid) < 0) low = mid;
    else high = mid;
  }

  return -Math.log10(Math.sqrt(low * high));
}

/** pH of an acid mixture after `added` mL, from validated inputs. */
function acidPH(mixture: TitrationInput, added: number): number {
  const totalVolume = mixture.volume + added;

  return phFromBalance(
    (h) =>
      h +
      (mixture.titrant * added) / totalVolume -
      KW / h -
      ((mixture.acid * mixture.volume) / totalVolume) *
        acidCharge(h, mixture.constants)
  );
}

/** pH of a base mixture after `added` mL, from validated inputs. */
function basePH(mixture: BaseTitrationInput, added: number): number {
  const totalVolume = mixture.volume + added;

  return phFromBalance(
    (h) =>
      h +
      ((mixture.base * mixture.volume) / totalVolume) *
        baseProtonation(h, mixture.kb) -
      KW / h -
      (mixture.titrant * added) / totalVolume
  );
}

function sampleVolumes(firstVolume: number, segments: Segment[]): number[] {
  const volumes: number[] = [];

  for (const { from, to, steps } of segments) {
    for (let step = 0; step < steps; step += 1) {
      volumes.push(firstVolume * (from + ((to - from) * step) / steps));
    }
  }

  volumes.push(firstVolume * segments[segments.length - 1].to);

  return volumes;
}

/**
 * The curve and its marks, given the mixture's pH at any added volume. Both
 * directions share this: one equivalence point per proton, its half point, and
 * the pH on either side of each jump.
 */
function curveState(
  ph: (added: number) => number,
  protons: number,
  firstVolume: number,
  pKa: number[],
  direction: TitrationDirection
): TitrationState {
  const segments = sampling(protons);

  return {
    pKa,
    direction,
    equivalences: pKa.map((_, index) => {
      const volume = firstVolume * (index + 1);
      const window = volume * JUMP_SPAN;

      return {
        volume,
        pH: ph(volume),
        jump: Math.abs(ph(volume + window) - ph(volume - window)),
      };
    }),
    halfEquivalenceVolume: firstVolume / 2,
    halfEquivalencePH: ph(firstVolume / 2),
    maxVolume: firstVolume * segments[segments.length - 1].to,
    curve: sampleVolumes(firstVolume, segments).map((added) => ({
      volume: added,
      pH: ph(added),
    })),
  };
}

/** The acid's curve: one equivalence point per proton, plus the points between. */
export function getTitration(input: TitrationInput): TitrationState {
  const mixture = validated(input);

  return curveState(
    (added) => acidPH(mixture, added),
    mixture.constants.length,
    (mixture.acid * mixture.volume) / mixture.titrant,
    mixture.constants.map((constant) => -Math.log10(constant)),
    "up"
  );
}

/**
 * The base's curve. The pH runs downward, the equivalence salt is the
 * conjugate acid, and half way to it the pH is that acid's pKa.
 */
export function getBaseTitration(input: BaseTitrationInput): TitrationState {
  const mixture = validatedBase(input);

  return curveState(
    (added) => basePH(mixture, added),
    1,
    (mixture.base * mixture.volume) / mixture.titrant,
    [-Math.log10(KW / mixture.kb)],
    "down"
  );
}
