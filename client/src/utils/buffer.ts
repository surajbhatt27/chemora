/**
 * Weak-acid buffers at 25 °C, using the Henderson–Hasselbalch equation:
 * pH = pKa + log10([A⁻] / [HA]).
 *
 * Pure numbers in, numbers out; invalid input throws a screen-ready message,
 * the same convention as acidBase.ts.
 */

import { KW } from "./acidBase";

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const CONSTANT_ERROR = "Enter an acid constant greater than 0.";
const RANGE_ERROR = "That value is outside the range this tool can handle.";

/** A weak acid buffers within one pH unit of its pKa, i.e. a 1:10 ratio either way. */
const BUFFER_SPAN = 1;

/** ln 10: van Slyke's factor between a concentration and a pH change. */
const LN10 = Math.LN10;

export type BufferState = {
  pKa: number;
  pH: number;
  /** [A⁻] / [HA]. */
  ratio: number;
  /** The pKa ± 1 window where the buffer resists pH change. */
  range: { min: number; max: number };
  /** Whether the pH sits inside that window. */
  inRange: boolean;
  /** Van Slyke capacity at this pH, in mol/L per pH unit. */
  beta: number;
  /** Strong acid, mol/L, that lowers the pH by one unit. */
  acidToShift: number;
  /** Strong base, mol/L, that raises the pH by one unit. */
  baseToShift: number;
};

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

/**
 * Van Slyke buffer capacity, mol/L per pH unit: the buffer term peaks when
 * [HA] = [A-], and the water terms keep a very dilute buffer from looking
 * stronger than water alone.
 */
function vanSlyke(ka: number, hydrogen: number, total: number): number {
  const buffer = (ka * hydrogen * total) / (ka + hydrogen) ** 2;
  return LN10 * (buffer + hydrogen + KW / hydrogen);
}

/**
 * pH of a weak acid buffer from Ka and the acid/base concentrations.
 * The equation assumes both stay at the concentrations entered; it does not
 * model activity coefficients. The absorbed amounts follow the same
 * bookkeeping, while Beta adds water's own capacity.
 */
export function getBufferState(
  ka: number,
  acid: number,
  conjugateBase: number
): BufferState {
  const k = positive(ka, CONSTANT_ERROR);
  const ha = positive(acid, CONCENTRATION_ERROR);
  const a = positive(conjugateBase, CONCENTRATION_ERROR);

  const pKa = -Math.log10(k);
  const ratio = a / ha;
  const pH = pKa + Math.log10(ratio);

  if (!Number.isFinite(pH)) throw new Error(RANGE_ERROR);

  const total = ha + a;
  // One pH unit either way is a factor of ten in the ratio.
  const fractionAt = (r: number) => r / (1 + r);

  return {
    pKa,
    pH,
    ratio,
    range: { min: pKa - BUFFER_SPAN, max: pKa + BUFFER_SPAN },
    inRange: Math.abs(pH - pKa) <= BUFFER_SPAN,
    beta: vanSlyke(k, 10 ** -pH, total),
    // Strong acid turns A- back into HA and strong base does the reverse, so
    // these are the amounts of the buffer that sit within one pH unit.
    acidToShift: a - total * fractionAt(ratio / 10),
    baseToShift: total * fractionAt(ratio * 10) - a,
  };
}
