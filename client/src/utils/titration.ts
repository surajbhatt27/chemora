/**
 * Titration of a weak acid with a strong monoprotic base at 25 °C, one or two
 * protons at a time.
 *
 * Each point is the exact equilibrium of the mixture, water included, from the
 * charge balance [H+] + [Na+] = [OH-] + C·z, where z is the mean charge on the
 * acid at that [H+]. The balance rises monotonically with [H+], so bisecting
 * over pH (log10 [H+]) finds the root at every volume, including the
 * near-vertical jumps at the equivalence points, where neither the weak-acid
 * nor the strong-base formula applies. Pure numbers in, numbers out; invalid
 * input throws a screen-ready message, the same convention as acidBase.ts.
 */

import { KW } from "./acidBase";

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const VOLUME_ERROR = "Enter a volume greater than 0.";
const ADDED_VOLUME_ERROR = "Enter an added volume of 0 or more.";

/** The charge balance only changes sign outside this pH window. */
const PH_MIN = -2;
const PH_MAX = 16;

type Segments = { from: number; to: number; steps: number }[];

/**
 * How each curve is sampled: fractions of the first equivalence volume, with
 * the steps bunched up where a proton runs out and the pH jumps. The last
 * segment's end is where the curve stops.
 */
const SAMPLING: Record<number, Segments> = {
  1: [
    { from: 0, to: 0.9, steps: 40 },
    { from: 0.9, to: 1.1, steps: 60 },
    { from: 1.1, to: 2, steps: 40 },
  ],
  2: [
    { from: 0, to: 0.9, steps: 30 },
    { from: 0.9, to: 1.1, steps: 45 },
    { from: 1.1, to: 1.9, steps: 30 },
    { from: 1.9, to: 2.1, steps: 45 },
    { from: 2.1, to: 3, steps: 30 },
  ],
};

export type TitrationInput = {
  /** First acid constant: Ka, or Ka1 for a diprotic acid. */
  ka: number;
  /** Second acid constant; leave it out for a monoprotic acid. */
  ka2?: number;
  /** Acid concentration, mol/L. */
  acid: number;
  /** Acid volume, mL. */
  volume: number;
  /** Strong base concentration, mol/L. */
  titrant: number;
};

export type TitrationPoint = {
  /** Base added by this point, mL. */
  volume: number;
  pH: number;
};

export type TitrationState = {
  /** pKa of each proton, in the order they are neutralised. */
  pKa: number[];
  /** One equivalence point per proton, in volume order. */
  equivalences: TitrationPoint[];
  /** Half of the first equivalence volume, where pH ≈ pKa1. */
  halfEquivalenceVolume: number;
  halfEquivalencePH: number;
  /** The right edge of the curve, mL. */
  maxVolume: number;
  curve: TitrationPoint[];
};

type Mixture = {
  constants: number[];
  acid: number;
  volume: number;
  titrant: number;
};

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

function validated(input: TitrationInput): Mixture {
  const first = positive(input.ka, CONCENTRATION_ERROR);
  const second =
    input.ka2 === undefined
      ? null
      : positive(input.ka2, CONCENTRATION_ERROR);

  return {
    constants: second === null ? [first] : [first, second],
    acid: positive(input.acid, CONCENTRATION_ERROR),
    volume: positive(input.volume, VOLUME_ERROR),
    titrant: positive(input.titrant, CONCENTRATION_ERROR),
  };
}

/** Mean charge on the acid at [H+] = h, from 0 to the number of protons. */
function acidCharge(hydrogen: number, constants: number[]): number {
  if (constants.length === 1) {
    return constants[0] / (constants[0] + hydrogen);
  }

  const [first, second] = constants;
  const denominator =
    hydrogen ** 2 + first * hydrogen + first * second;

  return (first * hydrogen + 2 * first * second) / denominator;
}

/**
 * [H+] of a mixture with total acid and total strong base given, from the
 * charge balance. Bisection runs on pH so it covers weak-acid, equivalence and
 * strong-base-excess solutions with one equation.
 */
function phFromBalance(
  totalAcid: number,
  totalBase: number,
  constants: number[]
): number {
  const balance = (h: number) =>
    h + totalBase - KW / h - totalAcid * acidCharge(h, constants);

  let low = 10 ** -PH_MAX; // basic end of the window: balance < 0
  let high = 10 ** -PH_MIN; // acidic end: balance > 0

  for (let step = 0; step < 100; step += 1) {
    const mid = Math.sqrt(low * high);

    if (balance(mid) < 0) low = mid;
    else high = mid;
  }

  return -Math.log10(Math.sqrt(low * high));
}

/** pH of the mixture after `added` mL, from already-validated inputs. */
function mixturePH(mixture: Mixture, added: number): number {
  const totalVolume = mixture.volume + added;

  return phFromBalance(
    (mixture.acid * mixture.volume) / totalVolume,
    (mixture.titrant * added) / totalVolume,
    mixture.constants
  );
}

/** pH after adding a volume of base, dilution included. */
export function phAtVolume(
  input: TitrationInput,
  addedVolume: number
): number {
  const mixture = validated(input);

  if (!Number.isFinite(addedVolume) || addedVolume < 0) {
    throw new Error(ADDED_VOLUME_ERROR);
  }

  return mixturePH(mixture, addedVolume);
}

function sampleVolumes(firstVolume: number, segments: Segments): number[] {
  const volumes: number[] = [];

  for (const { from, to, steps } of segments) {
    for (let step = 0; step < steps; step += 1) {
      volumes.push(firstVolume * (from + ((to - from) * step) / steps));
    }
  }

  volumes.push(firstVolume * segments[segments.length - 1].to);

  return volumes;
}

/** The curve, both marked points for one proton and the second for two. */
export function getTitration(input: TitrationInput): TitrationState {
  const mixture = validated(input);
  const protons = mixture.constants.length;
  const firstVolume = (mixture.acid * mixture.volume) / mixture.titrant;
  const segments = SAMPLING[protons];

  return {
    pKa: mixture.constants.map((constant) => -Math.log10(constant)),
    equivalences: mixture.constants.map((_, index) => {
      const volume = firstVolume * (index + 1);

      return { volume, pH: mixturePH(mixture, volume) };
    }),
    halfEquivalenceVolume: firstVolume / 2,
    halfEquivalencePH: mixturePH(mixture, firstVolume / 2),
    maxVolume: firstVolume * segments[segments.length - 1].to,
    curve: sampleVolumes(firstVolume, segments).map((added) => ({
      volume: added,
      pH: mixturePH(mixture, added),
    })),
  };
}
