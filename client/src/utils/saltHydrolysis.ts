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

/**
 * A salt whose pH is set by two acid constants rather than one hydrolysis
 * direction: both ions hydrolyse (ammonium acetate) or the single ion is itself
 * amphiprotic (bicarbonate).
 */
type PairedSalt = {
  id: string;
  name: string;
  formula: string;
  kind: "both" | "amphiprotic";
  /** Ka of the acid half, as it behaves in this solution. */
  acidConstant: number;
  /** Ka of that acid's conjugate acid (an amphiprotic ion's protonated form). */
  conjugateAcidConstant: number;
};

export type SaltPreset = SingleIonSalt | PairedSalt;

/** The salt each weak preset is typically weighed out as. */
const SALT_FORMS: { name: string; formula: string; parentId: string }[] = [
  { name: "Sodium acetate", formula: "CH3COONa", parentId: "acetic-acid" },
  { name: "Sodium formate", formula: "HCOONa", parentId: "formic-acid" },
  { name: "Sodium benzoate", formula: "C6H5COONa", parentId: "benzoic-acid" },
  { name: "Sodium fluoride", formula: "NaF", parentId: "hydrofluoric-acid" },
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
    id: "salt-bicarbonate",
    name: "Sodium bicarbonate",
    formula: "NaHCO3",
    kind: "amphiprotic",
    // HCO₃⁻ gives one proton up (Ka2 = 4.7e-11) and accepts one back (carbonic
    // acid's Ka1), so the two transfers nearly cancel.
    acidConstant: 4.7e-11,
    conjugateAcidConstant: pair("carbonic-acid").constant,
  },
  {
    id: "salt-dihydrogen-phosphate",
    name: "Sodium dihydrogen phosphate",
    formula: "NaH2PO4",
    kind: "amphiprotic",
    // H2PO4⁻ gives up a proton (phosphoric acid's Ka2) and takes one back
    // (Ka1), so the two neighbouring ionisations set its pH.
    acidConstant: 6.3e-8,
    conjugateAcidConstant: 7.1e-3,
  },
  {
    id: "salt-hydrogen-phosphate",
    name: "Disodium hydrogen phosphate",
    formula: "Na2HPO4",
    kind: "amphiprotic",
    // HPO4²⁻ gives up a proton (Ka3) and takes one back (Ka2). Ka3 is the
    // least certain of the three: 12.37 here, 12.32 in CRC-based tables.
    acidConstant: 4.3e-13,
    conjugateAcidConstant: 6.3e-8,
  },
  {
    id: "salt-ammonium-acetate",
    name: "Ammonium acetate",
    formula: "CH3COONH4",
    kind: "both",
    acidConstant: pair("acetic-acid").constant,
    conjugateAcidConstant: KW / pair("ammonia").constant,
  },
];

function positive(value: number): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(CONCENTRATION_ERROR);
  return value;
}

/** ½(pKa1 + pKa2): the pH two acid constants would settle on before dilution. */
function midpointPH(acid: number, conjugateAcid: number): number {
  return -Math.log10(Math.sqrt(acid * conjugateAcid));
}

/**
 * How far water pulls an amphiprotic salt off that midpoint once it is dilute,
 * from [H+] = √(Ka·(Ka'·C + Kw)/(Ka + C)): ½·log10((C + Ka)/(C + Kw/Ka')).
 * It vanishes at ordinary concentrations and drives the pH to 7 as C falls.
 */
function dilutionShift(ownKa: number, conjugateKa: number, c: number): number {
  return Math.log10((c + conjugateKa) / (c + KW / ownKa)) / 2;
}

function isSingleIonSalt(salt: SaltPreset): salt is SingleIonSalt {
  return salt.kind === "acid" || salt.kind === "base";
}

/**
 * pH units of drift toward 7 below which ½(pKa1 + pKa2) is still a fair answer
 * for an amphiprotic salt: 0.05 is half a unit in the pH's last shown decimal.
 */
export const AMPHIPROTIC_DRIFT_LIMIT = 0.05;

/**
 * How far water has moved an amphiprotic salt's pH from ½(pKa1 + pKa2), in pH
 * units; 0 for salts that are not amphiprotic. Compare it with
 * AMPHIPROTIC_DRIFT_LIMIT to decide whether the dilution is worth mentioning.
 */
export function amphiproticDrift(
  salt: SaltPreset,
  concentration: number
): number {
  const c = positive(concentration);

  if (salt.kind !== "amphiprotic") return 0;

  return Math.abs(
    dilutionShift(salt.acidConstant, salt.conjugateAcidConstant, c)
  );
}

/**
 * pH of a dissolved salt at 25 °C, from the salt and its concentration.
 * One hydrolysing ion uses the conjugate constant (Kb = Kw / Ka for a salt of a
 * weak acid, Ka = Kw / Kb for a salt of a weak base), so the equilibrium, the
 * hydrolysed fraction and the 5% check are the weak acid/base ones, water
 * included. When both ions hydrolyse the pH is ½(pKa of the acid + pKa of the
 * conjugate acid): near 7 and independent of concentration, with no
 * hydrolysed fraction to report. An amphiprotic ion (bicarbonate) sits at
 * ½(pKa1 + pKa2) too, but slides back to 7 as it is diluted.
 */
export function fromSalt(
  salt: SaltPreset,
  concentration: number
): WeakResult | AcidBaseState {
  const c = positive(concentration);

  if (isSingleIonSalt(salt)) {
    const conjugate = KW / salt.constant;

    return salt.kind === "acid"
      ? fromWeakBase(c, conjugate)
      : fromWeakAcid(c, conjugate);
  }

  const midpoint = midpointPH(salt.acidConstant, salt.conjugateAcidConstant);

  return fromPH(
    salt.kind === "amphiprotic"
      ? midpoint +
            dilutionShift(salt.acidConstant, salt.conjugateAcidConstant, c)
      : midpoint
  );
}
