/**
 * Salt hydrolysis at 25 °C. A salt whose ion is the conjugate of a weak acid or
 * base leaves the solution acidic or basic, because Ka · Kb = Kw.
 *
 * Salts built from WEAK_PRESETS take their constants from there, so the
 * conjugate pairs live in one place. Pure numbers in, numbers out; invalid input
 * throws a message written for the screen, the same convention as acidBase.ts.
 */

import {
  KW,
  WEAK_PRESETS,
  fromPH,
  fromWeakAcid,
  fromWeakBase,
  type AcidBaseState,
  type WeakPreset,
  type WeakResult,
} from "./acidBase";

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";

/** A salt with one hydrolysing ion, such as sodium acetate. */
export type SingleIonSalt = {
  id: string;
  name: string;
  formula: string;
  /** "acid" for a salt of a weak acid (basic solution); "base" for the reverse. */
  kind: "acid" | "base";
  /** Ka of the conjugate acid, or Kb of the conjugate base, at 25 °C. */
  constant: number;
};

/** A salt whose cation and anion both hydrolyse, such as ammonium acetate. */
type BothIonsSalt = {
  id: string;
  name: string;
  formula: string;
  kind: "both";
  /** Ka of the weak acid half. */
  acidConstant: number;
  /** Kb of the weak base half. */
  baseConstant: number;
};

export type SaltPreset = SingleIonSalt | BothIonsSalt;

/** The salt each weak preset is typically weighed out as. */
const SALT_FORMS: { name: string; formula: string; parentId: string }[] = [
  { name: "Sodium acetate", formula: "CH3COONa", parentId: "acetic-acid" },
  { name: "Sodium formate", formula: "HCOONa", parentId: "formic-acid" },
  { name: "Sodium benzoate", formula: "C6H5COONa", parentId: "benzoic-acid" },
  { name: "Sodium fluoride", formula: "NaF", parentId: "hydrofluoric-acid" },
  { name: "Sodium bicarbonate", formula: "NaHCO3", parentId: "carbonic-acid" },
  {
    name: "Sodium hypochlorite",
    formula: "NaClO",
    parentId: "hypochlorous-acid",
  },
  { name: "Ammonium chloride", formula: "NH4Cl", parentId: "ammonia" },
  {
    name: "Methylammonium chloride",
    formula: "CH3NH3Cl",
    parentId: "methylamine",
  },
  { name: "Pyridinium chloride", formula: "C5H5NHCl", parentId: "pyridine" },
];

function pair(id: string): WeakPreset {
  const found = WEAK_PRESETS.find((preset) => preset.id === id);

  if (!found) throw new Error(`Unknown conjugate pair: ${id}`);

  return found;
}

export const SALT_PRESETS: SaltPreset[] = [
  ...SALT_FORMS.map(({ name, formula, parentId }): SingleIonSalt => {
    const parent = pair(parentId);

    return {
      id: `salt-${parentId}`,
      name,
      formula,
      kind: parent.kind,
      constant: parent.constant,
    };
  }),
  {
    id: "salt-carbonate",
    name: "Sodium carbonate",
    formula: "Na2CO3",
    kind: "acid",
    // CO₃²⁻ is the conjugate base of HCO₃⁻, so carbonic acid's second
    // ionisation (Ka2 = 4.7e-11) sets its Kb, not the first.
    constant: 4.7e-11,
  },
  {
    id: "salt-ammonium-acetate",
    name: "Ammonium acetate",
    formula: "CH3COONH4",
    kind: "both",
    acidConstant: pair("acetic-acid").constant,
    baseConstant: pair("ammonia").constant,
  },
];

function positive(value: number): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(CONCENTRATION_ERROR);
  return value;
}

/**
 * pH of a dissolved salt at 25 °C, from the salt and its concentration.
 * One hydrolysing ion uses the conjugate constant (Kb = Kw / Ka for a salt of a
 * weak acid, Ka = Kw / Kb for a salt of a weak base), so the equilibrium, the
 * hydrolysed fraction and the 5% check are the weak acid/base ones, water
 * included. When both ions hydrolyse the pH is ½(pKa of the acid + pKa of the
 * conjugate acid): near 7 and independent of concentration, with no
 * hydrolysed fraction to report.
 */
export function fromSalt(
  salt: SaltPreset,
  concentration: number
): WeakResult | AcidBaseState {
  const c = positive(concentration);

  if (salt.kind === "both") {
    const acid = -Math.log10(salt.acidConstant);
    const conjugate = 14 + Math.log10(salt.baseConstant);

    return fromPH((acid + conjugate) / 2);
  }

  const conjugate = KW / salt.constant;

  return salt.kind === "acid"
    ? fromWeakBase(c, conjugate)
    : fromWeakAcid(c, conjugate);
}
