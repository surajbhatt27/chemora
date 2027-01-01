import { useState } from "react";
import { formatQuantity } from "../../utils/formatQuantity";
import { getMolarMass } from "../../utils/molarMass";
import { readFormula } from "../../utils/parseFormula";
import {
    isPartialNumber,
    kelvinFrom,
    molarityFill,
    readValue,
    temperatureProblem,
    valueProblem,
    type MolarityField,
    type TemperatureUnit,
    type ValueKind,
} from "../../utils/converterValues";

type ConverterType = "mole" | "molarity" | "temperature" | "pressure";

/** Molar volume of an ideal gas at STP (0 °C, 1 atm). */
const MOLAR_VOLUME = 22.414;

const INPUT_CLASS =
    "w-full px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500";

export default function UnitConverterCard() {
    const [converterType, setConverterType] = useState<ConverterType>("mole");

    // Mole converter state
    const [formula, setFormula] = useState("");
    const [moles, setMoles] = useState("");
    const [grams, setGrams] = useState("");
    const [liters, setLiters] = useState("");

    // Temperature converter state
    const [celsius, setCelsius] = useState("");
    const [fahrenheit, setFahrenheit] = useState("");
    const [kelvin, setKelvin] = useState("");

    // Pressure converter state
    const [atm, setAtm] = useState("");
    const [mmHg, setMmHg] = useState("");
    const [kPa, setKpa] = useState("");

    // Molarity converter state
    const [molarityMoles, setMolarityMoles] = useState("");
    const [molarityVolume, setMolarityVolume] = useState("");
    const [molarityConcentration, setMolarityConcentration] = useState("");

    // A refused value explains itself here instead of filling the other fields.
    const [error, setError] = useState("");

    const molarMass = getMolarMass(formula);

    // getMolarMass only reports "no result", so ask the parser why it refused:
    // a case-ambiguous formula gets the specific capitalization hint.
    const formulaError =
        formula.trim() && molarMass === 0 ? readFormula(formula).error : null;

    const switchTo = (type: ConverterType) => {
        setConverterType(type);
        setError("");
    };

    /**
     * Clears the fields the caller cannot fill, reads the typed value, and
     * refuses it with a reason. For a usable value, `fill` writes the
     * converted fields.
     */
    const apply = (
        raw: string,
        clear: () => void,
        problemOf: (value: number) => string | null,
        fill: (value: number) => void
    ) => {
        setError("");
        clear();

        const value = readValue(raw);

        if (value === null) {
            // Partial text like "-" or "1e" stays quiet until it is finished.
            if (!isPartialNumber(raw)) setError("Enter a number.");
            return;
        }

        const problem = problemOf(value);
        if (problem) {
            setError(problem);
            return;
        }

        fill(value);
    };

    /** A value with an amount, pressure or volume limit. */
    const update = (
        raw: string,
        kind: ValueKind,
        clear: () => void,
        fill: (value: number) => void
    ) => apply(raw, clear, (value) => valueProblem(value, kind), fill);

    // Temperature needs the value in kelvin for the check and for the fill.
    const updateTemperature = (
        raw: string,
        unit: TemperatureUnit,
        clear: () => void,
        fill: (value: number, kelvin: number) => void
    ) =>
        apply(
            raw,
            clear,
            (value) => temperatureProblem(value, unit),
            (value) => fill(value, kelvinFrom(value, unit))
        );

    // Mole conversions
    const handleMolesChange = (val: string) => {
        setMoles(val);
        update(
            val,
            "amount",
            () => {
                setGrams("");
                setLiters("");
            },
            (moleCount) => {
                if (!molarMass) return;
                setGrams(formatQuantity(moleCount * molarMass));
                setLiters(formatQuantity(moleCount * MOLAR_VOLUME));
            }
        );
    };

    const handleGramsChange = (val: string) => {
        setGrams(val);
        update(
            val,
            "amount",
            () => {
                setMoles("");
                setLiters("");
            },
            (gramCount) => {
                if (!molarMass) return;
                const moleCount = gramCount / molarMass;
                setMoles(formatQuantity(moleCount));
                setLiters(formatQuantity(moleCount * MOLAR_VOLUME));
            }
        );
    };

    const handleLitersChange = (val: string) => {
        setLiters(val);
        update(
            val,
            "amount",
            () => {
                setMoles("");
                setGrams("");
            },
            (litreCount) => {
                const moleCount = litreCount / MOLAR_VOLUME;
                setMoles(formatQuantity(moleCount));
                if (molarMass) setGrams(formatQuantity(moleCount * molarMass));
            }
        );
    };

    // Molarity conversions: any two fields give the third.
    const molaritySetters: Record<MolarityField, (value: string) => void> = {
        moles: setMolarityMoles,
        volume: setMolarityVolume,
        concentration: setMolarityConcentration,
    };

    const fillMolarity = (
        edited: MolarityField,
        editedValue: number | null
    ) => {
        const fill = molarityFill(edited, {
            moles: edited === "moles" ? editedValue : readValue(molarityMoles),
            volume:
                edited === "volume" ? editedValue : readValue(molarityVolume),
            concentration:
                edited === "concentration"
                    ? editedValue
                    : readValue(molarityConcentration),
        });
        if (!fill) return;
        molaritySetters[fill.field](
            fill.value === null ? "" : formatQuantity(fill.value)
        );
    };

    const updateMolarityFromMoles = (val: string) => {
        setMolarityMoles(val);
        update(
            val,
            "amount",
            () => fillMolarity("moles", null),
            (moleCount) => fillMolarity("moles", moleCount)
        );
    };

    const updateMolarityFromVolume = (val: string) => {
        setMolarityVolume(val);
        update(
            val,
            "volume",
            () => fillMolarity("volume", null),
            (volume) => fillMolarity("volume", volume)
        );
    };

    const updateMolarityFromConcentration = (val: string) => {
        setMolarityConcentration(val);
        update(
            val,
            "amount",
            () => fillMolarity("concentration", null),
            (concentration) => fillMolarity("concentration", concentration)
        );
    };

    // Temperature conversions
    const updateFromCelsius = (val: string) => {
        setCelsius(val);
        updateTemperature(
            val,
            "celsius",
            () => {
                setFahrenheit("");
                setKelvin("");
            },
            (c, k) => {
                setFahrenheit(formatQuantity((c * 9) / 5 + 32));
                setKelvin(formatQuantity(k));
            }
        );
    };

    const updateFromFahrenheit = (val: string) => {
        setFahrenheit(val);
        updateTemperature(
            val,
            "fahrenheit",
            () => {
                setCelsius("");
                setKelvin("");
            },
            (f, k) => {
                setCelsius(formatQuantity(((f - 32) * 5) / 9));
                setKelvin(formatQuantity(k));
            }
        );
    };

    const updateFromKelvin = (val: string) => {
        setKelvin(val);
        updateTemperature(
            val,
            "kelvin",
            () => {
                setCelsius("");
                setFahrenheit("");
            },
            (k) => {
                const c = k - 273.15;
                setCelsius(formatQuantity(c));
                setFahrenheit(formatQuantity((c * 9) / 5 + 32));
            }
        );
    };

    // Pressure conversions
    const updateFromAtm = (val: string) => {
        setAtm(val);
        update(
            val,
            "pressure",
            () => {
                setMmHg("");
                setKpa("");
            },
            (a) => {
                setMmHg(formatQuantity(a * 760));
                setKpa(formatQuantity(a * 101.325));
            }
        );
    };

    const updateFromMmHg = (val: string) => {
        setMmHg(val);
        update(
            val,
            "pressure",
            () => {
                setAtm("");
                setKpa("");
            },
            (mm) => {
                setAtm(formatQuantity(mm / 760));
                setKpa(formatQuantity((mm * 101.325) / 760));
            }
        );
    };

    const updateFromKpa = (val: string) => {
        setKpa(val);
        update(
            val,
            "pressure",
            () => {
                setAtm("");
                setMmHg("");
            },
            (k) => {
                setAtm(formatQuantity(k / 101.325));
                setMmHg(formatQuantity((k * 760) / 101.325));
            }
        );
    };

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">Unit Converter</h1>
                <p className="text-gray-400 text-sm mb-5">
                    Convert between chemistry units instantly
                </p>

                {/* Converter Type Tabs */}
                <div
                    role="tablist"
                    className="flex flex-wrap gap-2 mb-6 border-b border-gray-800 pb-3"
                >
                    <button
                        type="button"
                        role="tab"
                        id="converter-tab-mole"
                        aria-selected={converterType === "mole"}
                        aria-controls="converter-panel-mole"
                        onClick={() => switchTo("mole")}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${converterType === "mole"
                                ? "bg-gray-700 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`}
                    >
                        Mole Converter
                    </button>
                    <button
                        type="button"
                        role="tab"
                        id="converter-tab-molarity"
                        aria-selected={converterType === "molarity"}
                        aria-controls="converter-panel-molarity"
                        onClick={() => switchTo("molarity")}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${converterType === "molarity"
                                ? "bg-gray-700 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`}
                    >
                        Molarity
                    </button>
                    <button
                        type="button"
                        role="tab"
                        id="converter-tab-temperature"
                        aria-selected={converterType === "temperature"}
                        aria-controls="converter-panel-temperature"
                        onClick={() => switchTo("temperature")}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${converterType === "temperature"
                                ? "bg-gray-700 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`}
                    >
                        Temperature
                    </button>
                    <button
                        type="button"
                        role="tab"
                        id="converter-tab-pressure"
                        aria-selected={converterType === "pressure"}
                        aria-controls="converter-panel-pressure"
                        onClick={() => switchTo("pressure")}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${converterType === "pressure"
                                ? "bg-gray-700 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`}
                    >
                        Pressure
                    </button>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {error}
                    </div>
                )}

                {/* Mole Converter */}
                {converterType === "mole" && (
                    <div
                        role="tabpanel"
                        id="converter-panel-mole"
                        aria-labelledby="converter-tab-mole"
                        className="space-y-4"
                    >
                        <div>
                            <label
                                htmlFor="converter-formula"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Chemical Formula
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                    id="converter-formula"
                                    type="text"
                                    value={formula}
                                    onChange={(e) => {
                                        setFormula(e.target.value);
                                        setError("");
                                        setMoles("");
                                        setGrams("");
                                        setLiters("");
                                    }}
                                    placeholder="e.g., H2O, NaCl, CO2"
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="flex-1 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
                                />
                                {formula && molarMass > 0 && (
                                    <div className="px-3 py-2 rounded-md bg-gray-900 border border-gray-700 text-gray-300 text-sm text-center">
                                        {molarMass.toFixed(4)} g/mol
                                    </div>
                                )}
                            </div>
                        </div>

                        {formula && molarMass > 0 && (
                            <>
                                <div>
                                    <label
                                        htmlFor="converter-moles"
                                        className="block text-xs font-medium text-gray-500 mb-1"
                                    >
                                        Moles (mol)
                                    </label>
                                    <input
                                        id="converter-moles"
                                        type="text"
                                        value={moles}
                                        onChange={(e) => handleMolesChange(e.target.value)}
                                        placeholder="Enter moles"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="converter-grams"
                                        className="block text-xs font-medium text-gray-500 mb-1"
                                    >
                                        Grams (g)
                                    </label>
                                    <input
                                        id="converter-grams"
                                        type="text"
                                        value={grams}
                                        onChange={(e) => handleGramsChange(e.target.value)}
                                        placeholder="Enter grams"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="converter-litres"
                                        className="block text-xs font-medium text-gray-500 mb-1"
                                    >
                                        Liters at STP (L)
                                    </label>
                                    <input
                                        id="converter-litres"
                                        type="text"
                                        value={liters}
                                        onChange={(e) => handleLitersChange(e.target.value)}
                                        placeholder="Enter liters"
                                        className={INPUT_CLASS}
                                    />
                                    <p className="text-xs text-gray-600 mt-1">
                                        STP = 0°C, 1 atm (22.414 L/mol)
                                    </p>
                                </div>
                            </>
                        )}

                        {formula && molarMass === 0 && (
                            <div
                                role="alert"
                                className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                            >
                                {formulaError ?? "Invalid formula or element not found"}
                            </div>
                        )}
                    </div>
                )}

                {/* Molarity Converter */}
                {converterType === "molarity" && (
                    <div
                        role="tabpanel"
                        id="converter-panel-molarity"
                        aria-labelledby="converter-tab-molarity"
                        className="space-y-4"
                    >
                        <div className="mb-3 p-3 rounded-md bg-gray-900/50 border border-gray-800">
                            <p className="text-sm text-gray-300 text-center">M = moles / liters</p>
                        </div>

                        <div>
                            <label
                                htmlFor="converter-molarity-moles"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Moles (mol)
                            </label>
                            <input
                                id="converter-molarity-moles"
                                type="text"
                                value={molarityMoles}
                                onChange={(e) => updateMolarityFromMoles(e.target.value)}
                                placeholder="Enter moles"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-molarity-volume"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Volume (L)
                            </label>
                            <input
                                id="converter-molarity-volume"
                                type="text"
                                value={molarityVolume}
                                onChange={(e) => updateMolarityFromVolume(e.target.value)}
                                placeholder="Enter volume in liters"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-molarity"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Molarity (mol/L)
                            </label>
                            <input
                                id="converter-molarity"
                                type="text"
                                value={molarityConcentration}
                                onChange={(e) => updateMolarityFromConcentration(e.target.value)}
                                placeholder="Enter concentration"
                                className={INPUT_CLASS}
                            />
                        </div>
                    </div>
                )}

                {/* Temperature Converter */}
                {converterType === "temperature" && (
                    <div
                        role="tabpanel"
                        id="converter-panel-temperature"
                        aria-labelledby="converter-tab-temperature"
                        className="space-y-4"
                    >
                        <div>
                            <label
                                htmlFor="converter-celsius"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Celsius (°C)
                            </label>
                            <input
                                id="converter-celsius"
                                type="text"
                                value={celsius}
                                onChange={(e) => updateFromCelsius(e.target.value)}
                                placeholder="Enter Celsius"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-fahrenheit"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Fahrenheit (°F)
                            </label>
                            <input
                                id="converter-fahrenheit"
                                type="text"
                                value={fahrenheit}
                                onChange={(e) => updateFromFahrenheit(e.target.value)}
                                placeholder="Enter Fahrenheit"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-kelvin"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Kelvin (K)
                            </label>
                            <input
                                id="converter-kelvin"
                                type="text"
                                value={kelvin}
                                onChange={(e) => updateFromKelvin(e.target.value)}
                                placeholder="Enter Kelvin"
                                className={INPUT_CLASS}
                            />
                        </div>
                    </div>
                )}

                {/* Pressure Converter */}
                {converterType === "pressure" && (
                    <div
                        role="tabpanel"
                        id="converter-panel-pressure"
                        aria-labelledby="converter-tab-pressure"
                        className="space-y-4"
                    >
                        <div>
                            <label
                                htmlFor="converter-atm"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Atmosphere (atm)
                            </label>
                            <input
                                id="converter-atm"
                                type="text"
                                value={atm}
                                onChange={(e) => updateFromAtm(e.target.value)}
                                placeholder="Enter atm"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-mmhg"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                mmHg (torr)
                            </label>
                            <input
                                id="converter-mmhg"
                                type="text"
                                value={mmHg}
                                onChange={(e) => updateFromMmHg(e.target.value)}
                                placeholder="Enter mmHg"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="converter-kpa"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                kPa
                            </label>
                            <input
                                id="converter-kpa"
                                type="text"
                                value={kPa}
                                onChange={(e) => updateFromKpa(e.target.value)}
                                placeholder="Enter kPa"
                                className={INPUT_CLASS}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
