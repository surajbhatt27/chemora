/**
 * Weak-acid buffers at 25 °C, using the Henderson–Hasselbalch equation:
 * pH = pKa + log10([A⁻] / [HA]).
 *
 * Pure numbers in, numbers out; invalid input throws a screen-ready message,
 * the same convention as acidBase.ts.
 */

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const CONSTANT_ERROR = "Enter an acid constant greater than 0.";
const RANGE_ERROR = "That value is outside the range this tool can handle.";

/** A weak acid buffers within one pH unit of its pKa, i.e. a 1:10 ratio either way. */
const BUFFER_SPAN = 1;

export type BufferState = {
  pKa: number;
  pH: number;
  /** [A⁻] / [HA]. */
  ratio: number;
  /** The pKa ± 1 window where the buffer resists pH change. */
  range: { min: number; max: number };
  /** Whether the pH sits inside that window. */
  inRange: boolean;
};

function positive(value: number, message: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(message);
  return value;
}

/**
 * pH of a weak acid buffer from Ka and the acid/base concentrations.
 * The equation assumes both stay at the concentrations entered; it does not
 * model water autoionization or activity coefficients.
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

  return {
    pKa,
    pH,
    ratio,
    range: { min: pKa - BUFFER_SPAN, max: pKa + BUFFER_SPAN },
    inRange: Math.abs(pH - pKa) <= BUFFER_SPAN,
  };
}
