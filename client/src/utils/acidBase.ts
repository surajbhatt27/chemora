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

/** Strong monoprotic acid: [H⁺] equals the concentration. */
export function fromStrongAcid(concentration: number): AcidBaseState {
  return fromHydrogen(concentration);
}

/** Strong monoprotic base: [OH⁻] equals the concentration. */
export function fromStrongBase(concentration: number): AcidBaseState {
  return fromHydroxide(concentration);
}

/**
 * Ionized amount x from x² + Kx − KC = 0.
 * The rationalised root avoids subtracting two nearly equal numbers when K is
 * tiny, which is exactly the weak-acid case this is for.
 */
function ionizedAmount(concentration: number, constant: number): number {
  return (
    (2 * constant * concentration) /
    (constant + Math.sqrt(constant * constant + 4 * constant * concentration))
  );
}

/**
 * Weak acid from its concentration and Ka. Solves the equilibrium exactly, so
 * the result stays right when the 5% approximation would not be.
 */
export function fromWeakAcid(concentration: number, ka: number): WeakResult {
  const c = positive(concentration, CONCENTRATION_ERROR);
  const k = positive(ka, CONSTANT_ERROR);
  const hydrogen = ionizedAmount(c, k);

  return {
    ...stateFromHydrogen(hydrogen),
    ionizedPercent: (hydrogen / c) * 100,
    approximationValid: hydrogen / c <= APPROXIMATION_LIMIT,
  };
}

/** Weak base from its concentration and Kb; mirrors fromWeakAcid via pOH. */
export function fromWeakBase(concentration: number, kb: number): WeakResult {
  const c = positive(concentration, CONCENTRATION_ERROR);
  const k = positive(kb, CONSTANT_ERROR);
  const hydroxide = ionizedAmount(c, k);

  return {
    ...stateFromHydrogen(KW / hydroxide),
    ionizedPercent: (hydroxide / c) * 100,
    approximationValid: hydroxide / c <= APPROXIMATION_LIMIT,
  };
}

export type WeakPreset = {
  id: string;
  name: string;
  formula: string;
  kind: "acid" | "base";
  /** Ka for acids, Kb for bases, at 25 °C. */
  constant: number;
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
    name: "Carbonic acid (first)",
    formula: "H2CO3",
    kind: "acid",
    constant: 4.3e-7,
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
