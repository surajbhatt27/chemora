const SIGNIFICANT_DIGITS = 3;

/**
 * Fixed-decimal display with trailing zeros trimmed. Four decimals is enough
 * for gram-scale amounts; a global sig-fig formatter is a separate concern.
 * A value that would round to zero at that precision, or that is large enough
 * for the digits to bury the magnitude, falls back to significant figures in
 * exponential form, so a measurable quantity never prints as "0".
 */
export function formatQuantity(value: number, maxDecimals = 4): string {
    if (!Number.isFinite(value)) return "—";

    const fixed = Number(value.toFixed(maxDecimals));

    // Too small to survive the fixed decimals, or so large that the plain
    // digits would bury the magnitude.
    if (value !== 0 && (fixed === 0 || Math.abs(value) >= 1e9)) {
        return Number(value.toPrecision(SIGNIFICANT_DIGITS)).toExponential();
    }

    return fixed.toString();
}
