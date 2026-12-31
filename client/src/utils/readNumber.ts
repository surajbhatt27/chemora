/**
 * The normalised decimal text for a typed number, or null when the text is not
 * a plain decimal number ("12abc", "1,2,3", "1,5.2"). A comma works as the
 * decimal mark ("0,1" = 0.1) when there is no dot.
 */
export function normaliseNumber(text: string): string | null {
    const trimmed = text.trim();

    if (trimmed === "") return null;

    const normalised =
        trimmed.includes(",") && !trimmed.includes(".")
            ? trimmed.replace(",", ".")
            : trimmed;

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalised)) {
        return null;
    }

    return normalised;
}

/**
 * Reads a typed decimal number. A comma works as the decimal mark ("0,1" = 0.1)
 * when there is no dot. Input that is not a plain decimal number ("12abc",
 * "1,2,3", "1,5.2") gives null, so callers can show one clear message instead
 * of a maths error about a value the user never typed.
 */
export function readNumber(text: string): number | null {
    const normalised = normaliseNumber(text);

    if (normalised === null) return null;

    const value = Number(normalised);

    return Number.isFinite(value) ? value : null;
}
