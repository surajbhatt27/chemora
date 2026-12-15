/**
 * Gas law maths: the ideal gas law with one unknown, and the combined gas law
 * for the same amount of gas before and after a change.
 *
 * Pure numbers in, numbers out; invalid input throws a screen-ready message,
 * the same convention as solution.ts. The gas constant is in L·atm/(mol·K), so
 * the ideal gas law works in atm, litres, moles and kelvin. The combined law
 * only compares ratios, so its pressure and volume units cancel; they must
 * match on both sides.
 */

/** Gas constant R in L·atm/(mol·K). */
export const GAS_CONSTANT = 0.082057;

const COUNT_ERROR = "Fill in three of the four values and leave one empty.";
const COMBINED_COUNT_ERROR = "Fill in five of the six values and leave one empty.";

const NAMES = {
    pressure: "a pressure",
    volume: "a volume",
    moles: "an amount in moles",
    temperature: "a temperature in kelvin",
} as const;

export type GasQuantity = keyof typeof NAMES;
export type GasSide = 1 | 2;

/** Which quantity the answer is, and its value. */
export interface GasAnswer {
    quantity: GasQuantity;
    value: number;
}

/** One side of the combined gas law. */
export interface GasReading {
    pressure: number;
    volume: number;
    temperature: number;
}

/** The reading that comes out of a combined gas law calculation. */
export interface CombinedGasAnswer extends GasAnswer {
    side: GasSide;
}

function positive(value: number, message: string): number {
    if (!Number.isFinite(value) || value <= 0) throw new Error(message);
    return value;
}

const IDEAL_KEYS: GasQuantity[] = [
    "pressure",
    "volume",
    "moles",
    "temperature",
];

const COMBINED_KEYS = ["p1", "v1", "t1", "p2", "v2", "t2"];

function missing(keys: string[], known: Record<string, unknown>): string[] {
    return keys.filter((key) => known[key] === undefined);
}

/**
 * Solves PV = nRT for the one value left out. Pressure in atm, volume in
 * litres, temperature in kelvin.
 */
export function getIdealGas(input: Partial<Record<GasQuantity, number>>): GasAnswer {
    const empty = missing(IDEAL_KEYS, input);
    if (empty.length !== 1) throw new Error(COUNT_ERROR);

    for (const key of IDEAL_KEYS) {
        if (input[key] === undefined) continue;
        positive(input[key] as number, `Enter ${NAMES[key]} greater than 0.`);
    }

    const { pressure = 0, volume = 0, moles = 0, temperature = 0 } = input;
    const quantity = empty[0] as GasQuantity;

    if (quantity === "temperature") {
        return {
            quantity,
            value: (pressure * volume) / (moles * GAS_CONSTANT),
        };
    }

    if (quantity === "pressure") {
        return {
            quantity,
            value: (moles * GAS_CONSTANT * temperature) / volume,
        };
    }

    if (quantity === "volume") {
        return {
            quantity,
            value: (moles * GAS_CONSTANT * temperature) / pressure,
        };
    }

    return {
        quantity,
        value: (pressure * volume) / (GAS_CONSTANT * temperature),
    };
}

/**
 * Solves P₁V₁/T₁ = P₂V₂/T₂ for the one value left out, with five values
 * entered. Pressure and volume keep whatever unit they were typed in, as long
 * as both sides use the same one.
 */
export function getCombinedGas(
    first: Partial<GasReading>,
    second: Partial<GasReading>
): CombinedGasAnswer {
    const merged: Record<string, number | undefined> = {
        p1: first.pressure,
        v1: first.volume,
        t1: first.temperature,
        p2: second.pressure,
        v2: second.volume,
        t2: second.temperature,
    };

    const empty = missing(COMBINED_KEYS, merged);
    if (empty.length !== 1) throw new Error(COMBINED_COUNT_ERROR);

    const LABELS: Record<string, string> = {
        p1: "P₁",
        v1: "V₁",
        t1: "T₁",
        p2: "P₂",
        v2: "V₂",
        t2: "T₂",
    };

    for (const key of Object.keys(merged)) {
        if (merged[key] === undefined) continue;
        positive(merged[key] as number, `Enter ${LABELS[key]} greater than 0.`);
    }

    const { p1 = 0, v1 = 0, t1 = 0, p2 = 0, v2 = 0, t2 = 0 } = merged;
    const key = empty[0];

    const values: Record<string, number> = {
        p1: (p2 * v2 * t1) / (t2 * v1),
        v1: (p2 * v2 * t1) / (p1 * t2),
        t1: (p1 * v1 * t2) / (p2 * v2),
        p2: (p1 * v1 * t2) / (t1 * v2),
        v2: (p1 * v1 * t2) / (t1 * p2),
        t2: (p2 * v2 * t1) / (p1 * v1),
    };

    const quantity: GasQuantity =
        key[0] === "p" ? "pressure" : key[0] === "v" ? "volume" : "temperature";

    return {
        side: key[1] === "1" ? 1 : 2,
        quantity,
        value: values[key],
    };
}
