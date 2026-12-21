import { useState } from "react";
import { formatQuantity } from "../../utils/formatQuantity";
import { getMolarMass } from "../../utils/molarMass";
import { readFormula } from "../../utils/parseFormula";
import { readNumber } from "../../utils/readNumber";
import {
    getDilution,
    getPreparation,
    type Dilution,
    type Preparation,
} from "../../utils/solution";

const inputClass =
    "w-full min-w-0 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const labelClass = "block text-xs font-medium text-gray-500 mb-1";

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Something went wrong.";
}

function prepare(
    formula: string,
    concentrationText: string,
    volumeText: string
): { result: Preparation | null; molarMass: number; error: string } {
    if (!formula.trim() || !concentrationText.trim() || !volumeText.trim()) {
        return { result: null, molarMass: 0, error: "" };
    }

    const { error } = readFormula(formula);
    if (error) return { result: null, molarMass: 0, error };

    const concentration = readNumber(concentrationText);
    const volume = readNumber(volumeText);

    if (concentration === null || volume === null) {
        return {
            result: null,
            molarMass: 0,
            error: "Enter the concentration and the volume as numbers.",
        };
    }

    const molarMass = getMolarMass(formula);

    try {
        return {
            result: getPreparation(concentration, volume, molarMass),
            molarMass,
            error: "",
        };
    } catch (caught) {
        return { result: null, molarMass: 0, error: errorMessage(caught) };
    }
}

function dilute(
    stockText: string,
    targetText: string,
    volumeText: string
): { result: Dilution | null; error: string } {
    if (!stockText.trim() || !targetText.trim() || !volumeText.trim()) {
        return { result: null, error: "" };
    }

    const stock = readNumber(stockText);
    const target = readNumber(targetText);
    const volume = readNumber(volumeText);

    if (stock === null || target === null || volume === null) {
        return {
            result: null,
            error: "Enter the stock, the target and the volume as numbers.",
        };
    }

    try {
        return {
            result: getDilution(stock, target, volume),
            error: "",
        };
    } catch (error) {
        return { result: null, error: errorMessage(error) };
    }
}

function Stat({ label, text }: { label: string; text: string }) {
    return (
        <div className="rounded-md border border-gray-800 bg-gray-900/40 px-3 py-2">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="font-mono text-sm text-white break-all">{text}</p>
        </div>
    );
}

export default function SolutionCard() {
    const [formula, setFormula] = useState("");
    const [concentrationText, setConcentrationText] = useState("");
    const [volumeText, setVolumeText] = useState("");

    const [stockText, setStockText] = useState("");
    const [targetText, setTargetText] = useState("");
    const [finalVolumeText, setFinalVolumeText] = useState("");

    const made = prepare(formula, concentrationText, volumeText);
    const mixed = dilute(stockText, targetText, finalVolumeText);

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Solution Lab
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Weigh the solid that makes a solution of a set
                    concentration, or find the stock volume a dilution needs.
                </p>

                <h2 className="text-sm font-medium text-white mb-3">
                    Prepare a solution
                </h2>

                <div className="space-y-4">
                    <div>
                        <label htmlFor="solution-formula" className={labelClass}>
                            Chemical formula
                        </label>
                        <input
                            id="solution-formula"
                            type="text"
                            value={formula}
                            onChange={(e) => setFormula(e.target.value)}
                            placeholder="e.g., NaCl, NaOH, CuSO4"
                            autoComplete="off"
                            spellCheck={false}
                            aria-describedby="solution-formula-hint"
                            className={inputClass}
                        />
                        <p
                            id="solution-formula-hint"
                            className="text-xs text-gray-600 mt-2"
                        >
                            Examples: NaCl, NaOH, CuSO4. Enter the anhydrous
                            formula.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="solution-concentration"
                                className={labelClass}
                            >
                                Concentration (mol/L)
                            </label>
                            <input
                                id="solution-concentration"
                                type="text"
                                inputMode="decimal"
                                value={concentrationText}
                                onChange={(e) =>
                                    setConcentrationText(e.target.value)
                                }
                                placeholder="e.g. 0.1"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="solution-volume"
                                className={labelClass}
                            >
                                Final volume (mL)
                            </label>
                            <input
                                id="solution-volume"
                                type="text"
                                inputMode="decimal"
                                value={volumeText}
                                onChange={(e) => setVolumeText(e.target.value)}
                                placeholder="e.g. 250"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {made.error && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {made.error}
                    </div>
                )}

                {made.result && (
                    <div
                        aria-live="polite"
                        className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2"
                    >
                        <Stat
                            label="Mass to weigh"
                            text={`${formatQuantity(made.result.grams)} g`}
                        />
                        <Stat
                            label="Solute"
                            text={`${formatQuantity(made.result.moles)} mol`}
                        />
                        <Stat
                            label="Molar mass"
                            text={`${formatQuantity(made.molarMass)} g/mol`}
                        />
                    </div>
                )}

                <h2 className="text-sm font-medium text-white mt-8 mb-3">
                    Dilute a stock solution
                </h2>

                <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                        <label htmlFor="solution-stock" className={labelClass}>
                            Stock (mol/L)
                        </label>
                        <input
                            id="solution-stock"
                            type="text"
                            inputMode="decimal"
                            value={stockText}
                            onChange={(e) => setStockText(e.target.value)}
                            placeholder="e.g. 1"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label htmlFor="solution-target" className={labelClass}>
                            Target (mol/L)
                        </label>
                        <input
                            id="solution-target"
                            type="text"
                            inputMode="decimal"
                            value={targetText}
                            onChange={(e) => setTargetText(e.target.value)}
                            placeholder="e.g. 0.1"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="solution-final-volume"
                            className={labelClass}
                        >
                            Final volume (mL)
                        </label>
                        <input
                            id="solution-final-volume"
                            type="text"
                            inputMode="decimal"
                            value={finalVolumeText}
                            onChange={(e) => setFinalVolumeText(e.target.value)}
                            placeholder="e.g. 500"
                            className={inputClass}
                        />
                    </div>
                </div>

                {mixed.error && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {mixed.error}
                    </div>
                )}

                {mixed.result && (
                    <div
                        aria-live="polite"
                        className="mt-4 grid grid-cols-2 gap-2"
                    >
                        <Stat
                            label="Stock to take"
                            text={`${formatQuantity(mixed.result.stockVolume)} mL`}
                        />
                        <Stat
                            label="Water to add"
                            text={`${formatQuantity(mixed.result.water)} mL`}
                        />
                    </div>
                )}

                <p className="mt-5 pt-4 border-t border-gray-800 text-xs text-gray-600">
                    The dilution uses C₁V₁ = C₂V₂. Add the stock first, then top
                    up with water to the final mark. The volumes are close, not
                    exactly additive.
                </p>
            </div>
        </div>
    );
}
