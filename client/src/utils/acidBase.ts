/**
 * Acid–base calculations at 25 °C, where Kw = 1.0e-14 and pH + pOH = 14.
 * Everything here is pure: numbers in, numbers out, and invalid input throws a
 * message written for the screen (the same convention as composition.ts).
 */

export const KW = 1e-14;

/** The 5% rule: below this ionized fraction the √(K·C) shortcut is safe. */
const APPROXIMATION_LIMIT = 0.05;

type Nature = "acidic" | "neutral" | "basic";

export type AcidBaseState = {
  pH: number;
  pOH: number;
  /** [H⁺] in mol/L. */
  hydrogen: number;
  /** [OH⁻] in mol/L. */
  hydroxide: number;
  nature: Nature;
};

export type WeakResult = AcidBaseState & {
  /** Percent of the dissolved species that ionized. */
  ionizedPercent: number;
  /** Whether the small-x (5%) approximation would have been safe. */
  approximationValid: boolean;
};

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const CONSTANT_ERROR = "Enter an acid or base constant greater than 0.";
const RANGE_ERROR = "That value is outside the range this tool can handle.";

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

function natureOf(pH: number): Nature {
  // -log10(1e-7) lands a hair off 7, so neutrality needs a tolerance.
  if (Math.abs(pH - 7) < 1e-6) return "neutral";
  return pH < 7 ? "acidic" : "basic";
}

function stateFromHydrogen(hydrogen: number): AcidBaseState {
  const pH = -Math.log10(hydrogen);
  const hydroxide = KW / hydrogen;

  if (!Number.isFinite(pH) || !Number.isFinite(hydroxide)) {
    throw new Error(RANGE_ERROR);
  }

  return { pH, pOH: 14 - pH, hydrogen, hydroxide, nature: natureOf(pH) };
}

/** State from a pH value. Accepts values outside 0–14 (concentrated solutions). */
export function fromPH(value: number): AcidBaseState {
  if (!Number.isFinite(value)) throw new Error(RANGE_ERROR);
  return stateFromHydrogen(10 ** -value);
}

/** State from a pOH value. */
export function fromPOH(value: number): AcidBaseState {
  if (!Number.isFinite(value)) throw new Error(RANGE_ERROR);
  return stateFromHydrogen(10 ** (value - 14));
}

/** State from a hydrogen ion concentration in mol/L. */
export function fromHydrogen(value: number): AcidBaseState {
  return stateFromHydrogen(positive(value, CONCENTRATION_ERROR));
}

/** State from a hydroxide ion concentration in mol/L. */
export function fromHydroxide(value: number): AcidBaseState {
  const hydroxide = positive(value, CONCENTRATION_ERROR);
  return stateFromHydrogen(KW / hydroxide);
}

/**
 * Strong monoprotic acid: [H⁺] = C + Kw / [H⁺], so water is included.
 * Without that term a 1e-8 M acid would come out basic.
 */
export function fromStrongAcid(concentration: number): AcidBaseState {
  const c = positive(concentration, CONCENTRATION_ERROR);
  return stateFromHydrogen((c + Math.sqrt(c * c + 4 * KW)) / 2);
}

/** Strong monoprotic base: the same charge balance in [OH⁻]. */
export function fromStrongBase(concentration: number): AcidBaseState {
  const c = positive(concentration, CONCENTRATION_ERROR);
  const hydroxide = (c + Math.sqrt(c * c + 4 * KW)) / 2;
  return stateFromHydrogen(KW / hydroxide);
}

/**
 * [H⁺] for a weak acid (or [OH⁻] for a weak base) from the charge balance,
 * water included: x³ + Kx² − (Kw + KC)x − K·Kw = 0.
 * The quadratic drops the water terms, which is what turns a dilute acid basic.
 * The left side is negative at 0, has one positive root, and the strong-acid
 * value is always above that root, so bisection on that bracket is safe.
 */
function weakConcentration(concentration: number, constant: number): number {
  const balance = (x: number) =>
    x * x * x +
    constant * x * x -
    (KW + concentration * constant) * x -
    constant * KW;

  let low = 0;
  let high =
    (concentration + Math.sqrt(concentration * concentration + 4 * KW)) / 2;

  for (let step = 0; step < 100; step += 1) {
    const mid = (low + high) / 2;

    if (balance(mid) < 0) low = mid;
    else high = mid;
  }

  return (low + high) / 2;
}

/**
 * Weak acid from its concentration and Ka. Solves the equilibrium exactly, so
 * the result stays right when the 5% approximation would not be.
 */
export function fromWeakAcid(concentration: number, ka: number): WeakResult {
  const c = positive(concentration, CONCENTRATION_ERROR);
  const k = positive(ka, CONSTANT_ERROR);
  const hydrogen = weakConcentration(c, k);
  // [A⁻] = [H⁺] − [OH⁻], so water can never push the fraction past 100%.
  const dissociated = hydrogen - KW / hydrogen;

  return {
    ...stateFromHydrogen(hydrogen),
    ionizedPercent: (dissociated / c) * 100,
    approximationValid: dissociated / c <= APPROXIMATION_LIMIT,
  };
}

/** Weak base from its concentration and Kb; mirrors fromWeakAcid via pOH. */
export function fromWeakBase(concentration: number, kb: number): WeakResult {
  const c = positive(concentration, CONCENTRATION_ERROR);
  const k = positive(kb, CONSTANT_ERROR);
  const hydroxide = weakConcentration(c, k);
  const protonated = hydroxide - KW / hydroxide;

  return {
    ...stateFromHydrogen(KW / hydroxide),
    ionizedPercent: (protonated / c) * 100,
    approximationValid: protonated / c <= APPROXIMATION_LIMIT,
  };
}

export type WeakPreset = {
  id: string;
  name: string;
  formula: string;
  kind: "acid" | "base";
  /** Ka for acids, Kb for bases, at 25 °C. */
  constant: number;
  /** Ka of the second proton, for an acid that has one. */
  ka2?: number;
  /**
   * Ka of a third proton. The titration models two, so this only flags that the
   * curve past the second equivalence is approximate.
   */
  ka3?: number;
};

export const WEAK_PRESETS: WeakPreset[] = [
  {
    id: "acetic-acid",
    name: "Acetic acid",
    formula: "CH3COOH",
    kind: "acid",
    constant: 1.8e-5,
  },
  {
    id: "formic-acid",
    name: "Formic acid",
    formula: "HCOOH",
    kind: "acid",
    constant: 1.8e-4,
  },
  {
    id: "benzoic-acid",
    name: "Benzoic acid",
    formula: "C6H5COOH",
    kind: "acid",
    constant: 6.3e-5,
  },
  {
    id: "hydrofluoric-acid",
    name: "Hydrofluoric acid",
    formula: "HF",
    kind: "acid",
    constant: 6.8e-4,
  },
  {
    id: "carbonic-acid",
    name: "Carbonic acid",
    formula: "H2CO3",
    kind: "acid",
    constant: 4.3e-7,
    // HCO3- gives up its proton 10⁴ times less readily than H2CO3 does.
    ka2: 4.7e-11,
  },
  {
    id: "phosphoric-acid",
    name: "Phosphoric acid",
    formula: "H3PO4",
    kind: "acid",
    constant: 7.1e-3,
    ka2: 6.3e-8,
    // HPO4²- is a very weak acid, so its proton only shows near pH 12.
    ka3: 4.3e-13,
  },
  {
    id: "hypochlorous-acid",
    name: "Hypochlorous acid",
    formula: "HClO",
    kind: "acid",
    constant: 3.5e-8,
  },
  {
    id: "ammonia",
    name: "Ammonia",
    formula: "NH3",
    kind: "base",
    constant: 1.8e-5,
  },
  {
    id: "methylamine",
    name: "Methylamine",
    formula: "CH3NH2",
    kind: "base",
    constant: 4.4e-4,
  },
  {
    id: "pyridine",
    name: "Pyridine",
    formula: "C5H5N",
    kind: "base",
    constant: 1.7e-9,
  },
];
