/** The kinds of value the unit converter can check. */
export type ValueKind = "amount" | "pressure" | "volume";

/** The units the temperature fields use. */
export type TemperatureUnit = "celsius" | "fahrenheit" | "kelvin";

export const TOO_LARGE_MESSAGE = "That value is too large to use.";

export const ABSOLUTE_ZERO_MESSAGE =
    "Temperature cannot be below absolute zero (0 K, −273.15 °C).";

/** A typed value, or null when the text is not a number. */
export function readValue(text: string): number | null {
    const value = parseFloat(text);
    return Number.isNaN(value) ? null : value;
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
