import { normaliseNumber } from "./readNumber";

/** The kinds of value the unit converter can check. */
export type ValueKind = "amount" | "pressure" | "volume";

/** The units the temperature fields use. */
export type TemperatureUnit = "celsius" | "fahrenheit" | "kelvin";

/** The molarity fields: any two give the third. */
export type MolarityField = "moles" | "volume" | "concentration";

/** The molarity values, or null for a field with no usable number. */
export interface MolarityInputs {
    moles: number | null;
    volume: number | null;
    concentration: number | null;
}

/** The field to fill after an edit, and its value (null clears the field). */
export interface MolarityFill {
    field: MolarityField;
    value: number | null;
}

export const TOO_LARGE_MESSAGE = "That value is too large to use.";

export const ABSOLUTE_ZERO_MESSAGE =
    "Temperature cannot be below absolute zero (0 K, −273.15 °C).";

/**
 * A typed value, or null when the text is not a number. An overflowing
 * number reads as Infinity so the caller can refuse it with a reason.
 */
export function readValue(text: string): number | null {
    const normalised = normaliseNumber(text);
    if (normalised === null) return null;
    return Number(normalised);
}

/** Typed text that is not a number yet, but more typing can finish it. */
export function isPartialNumber(text: string): boolean {
    const trimmed = text.trim();

    if (!/^[+-]?\d*[.,]?\d*(?:[eE][+-]?\d*)?$/.test(trimmed)) return false;

    // An exponent needs a mantissa digit first: "e" cannot become a number.
    return !/[eE]/.test(trimmed) || /\d/.test(trimmed.split(/[eE]/)[0]);
}

/** Why a value cannot be used, or null when it can. */
export function valueProblem(value: number, kind: ValueKind): string | null {
    if (!Number.isFinite(value)) return TOO_LARGE_MESSAGE;
    if (kind === "amount" && value < 0) return "Enter an amount of 0 or more.";
    if (kind === "pressure" && value < 0) return "Enter a pressure of 0 or more.";
    if (kind === "volume" && value <= 0) return "Enter a volume greater than 0.";
    return null;
}

/** The same temperature in kelvin. */
export function kelvinFrom(value: number, unit: TemperatureUnit): number {
    if (unit === "celsius") return value + 273.15;
    if (unit === "fahrenheit") return ((value - 32) * 5) / 9 + 273.15;
    return value;
}

/** Why a temperature cannot be used, or null when it can. */
export function temperatureProblem(
    value: number,
    unit: TemperatureUnit
): string | null {
    const kelvin = kelvinFrom(value, unit);
    if (!Number.isFinite(kelvin)) return TOO_LARGE_MESSAGE;
    if (kelvin < 0) return ABSOLUTE_ZERO_MESSAGE;
    return null;
}

/**
 * The field to fill when the user edits `edited`, and its value. A field the
 * user did not type is worked out from the other two. The value is null when
 * the other fields do not give a result, so the caller clears that field.
 */
export function molarityFill(
    edited: MolarityField,
    inputs: MolarityInputs
): MolarityFill | null {
    const { moles, volume, concentration } = inputs;

    if (edited === "moles") {
        if (volume !== null) {
            return {
                field: "concentration",
                value: volume > 0 && moles !== null ? moles / volume : null,
            };
        }
        if (concentration !== null) {
            return {
                field: "volume",
                value:
                    concentration > 0 && moles !== null
                        ? moles / concentration
                        : null,
            };
        }
        return null;
    }

    if (edited === "volume") {
        if (moles !== null) {
            return {
                field: "concentration",
                value: volume !== null && volume > 0 ? moles / volume : null,
            };
        }
        if (concentration !== null) {
            return {
                field: "moles",
                value: volume !== null ? concentration * volume : null,
            };
        }
        return null;
    }

    // The user edited the concentration.
    if (volume !== null) {
        return {
            field: "moles",
            value:
                volume > 0 && concentration !== null
                    ? concentration * volume
                    : null,
        };
    }
    if (moles !== null) {
        return {
            field: "volume",
            value:
                concentration !== null && concentration > 0
                    ? moles / concentration
                    : null,
        };
    }
    return null;
}
