/**
 * Lab preparation maths: the mass of solid that makes a solution of a set
 * concentration, and the stock volume that a dilution needs.
 *
 * Pure numbers in, numbers out; invalid input throws a screen-ready message,
 * the same convention as massConcentration.ts. Volume is in millilitres,
 * concentration in mol/L and molar mass in g/mol.
 */

const CONCENTRATION_ERROR = "Enter a concentration greater than 0.";
const STOCK_ERROR = "Enter a stock concentration greater than 0.";
const TARGET_ERROR = "Enter a target concentration greater than 0.";
const VOLUME_ERROR = "Enter a volume greater than 0.";
const MOLAR_MASS_ERROR = "This substance has no molar mass to convert from.";
const STRONGER_ERROR =
    "The target is stronger than the stock. Dilution cannot make a solution more concentrated.";

function positive(value: number, message: string): number {
    if (!Number.isFinite(value) || value <= 0) throw new Error(message);
    return value;
}

/** What a target solution needs: the solute amount and the mass to weigh. */
export interface Preparation {
    /** Amount of solute in the finished solution. */
    moles: number;
    /** Mass to weigh out, in grams. */
    grams: number;
}

/** Moles and grams of solid needed for a target concentration and volume. */
export function getPreparation(
    molarity: number,
    volume: number,
    molarMass: number
): Preparation {
    const concentration = positive(molarity, CONCENTRATION_ERROR);
    const millilitres = positive(volume, VOLUME_ERROR);
    const perMole = positive(molarMass, MOLAR_MASS_ERROR);

    const moles = concentration * (millilitres / 1000);

    return { moles, grams: moles * perMole };
}

/** How much stock to take, and how much water to add to it. */
export interface Dilution {
    /** Volume of stock solution to measure out, in millilitres. */
    stockVolume: number;
    /** Water to add to reach the final volume, in millilitres. */
    water: number;
}

/**
 * Dilution from C₁V₁ = C₂V₂: the stock volume that holds the same amount of
 * solute as the target solution, and the water that tops it up.
 */
export function getDilution(
    stockMolarity: number,
    targetMolarity: number,
    finalVolume: number
): Dilution {
    const stock = positive(stockMolarity, STOCK_ERROR);
    const target = positive(targetMolarity, TARGET_ERROR);
    const millilitres = positive(finalVolume, VOLUME_ERROR);

    if (target > stock) throw new Error(STRONGER_ERROR);

    const stockVolume = (target * millilitres) / stock;

    return {
        stockVolume,
        water: millilitres - stockVolume,
    };
}
