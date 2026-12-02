/**
 * Molarity from a weighed mass and a solution volume, for lab instructions that
 * say "dissolve 8.2 g in 500 mL" rather than "0.2 M".
 *
 * Pure numbers in, numbers out; invalid input throws a screen-ready message, the
 * same convention as acidBase.ts. Mass is in grams, volume in millilitres.
 */

const MASS_ERROR = "Enter a mass greater than 0.";
const VOLUME_ERROR = "Enter a volume greater than 0.";
const MOLAR_MASS_ERROR = "This substance has no molar mass to convert from.";

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

/** Concentration in mol/L from a mass in g, a volume in mL and a molar mass. */
export function molarityFromMass(
  mass: number,
  volume: number,
  molarMass: number
): number {
  const grams = positive(mass, MASS_ERROR);
  const millilitres = positive(volume, VOLUME_ERROR);
  const perMole = positive(molarMass, MOLAR_MASS_ERROR);

  return grams / perMole / (millilitres / 1000);
}
