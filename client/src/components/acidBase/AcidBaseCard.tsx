import { useState, type ReactNode } from "react";
import { toSubscript } from "../../utils/chem/toSubscript";
import { formatQuantity } from "../../utils/formatQuantity";
import { molarityFromMass } from "../../utils/massConcentration";
import { getMolarMass } from "../../utils/molarMass";
import {
    WEAK_PRESETS,
    fromHydrogen,
    fromHydroxide,
    fromPH,
    fromPOH,
    fromStrongAcid,
    fromStrongBase,
    fromWeakAcid,
    fromWeakBase,
    type AcidBaseState,
    type WeakResult,
} from "../../utils/acidBase";
import {
    AMPHIPROTIC_DRIFT_LIMIT,
    SALT_PRESETS,
    amphiproticDrift,
    fromSalt,
    type SaltPreset,
} from "../../utils/saltHydrolysis";

type Tab = "convert" | "solution";
type Given = "pH" | "pOH" | "hydrogen" | "hydroxide";
type Strength =
    | "strong-acid"
    | "strong-base"
    | "weak-acid"
    | "weak-base"
    | "salt";

const inputClass =
    "w-full min-w-0 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const selectClass =
    "w-full px-3 py-2 rounded-md border border-gray-700 bg-black text-white focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const tabClass =
    "px-2 py-1.5 rounded-md text-sm font-medium text-center transition-colors";

const TABS: { id: Tab; label: string }[] = [
    { id: "convert", label: "pH ⇄ pOH" },
    { id: "solution", label: "Solution" },
];

const GIVEN: { id: Given; label: string; unit: string; placeholder: string }[] = [
    { id: "pH", label: "pH", unit: "", placeholder: "e.g. 3.2" },
    { id: "pOH", label: "pOH", unit: "", placeholder: "e.g. 10.8" },
    { id: "hydrogen", label: "[H⁺]", unit: "mol/L", placeholder: "e.g. 6.3e-4" },
    {
        id: "hydroxide",
        label: "[OH⁻]",
        unit: "mol/L",
        placeholder: "e.g. 1.6e-11",
    },
];

const STRENGTHS: { id: Strength; label: string }[] = [
    { id: "strong-acid", label: "Strong acid" },
    { id: "strong-base", label: "Strong base" },
    { id: "weak-acid", label: "Weak acid" },
    { id: "weak-base", label: "Weak base" },
    { id: "salt", label: "Salt (hydrolysis)" },
];

const CUSTOM = "custom";

const NATURE_COLOR: Record<AcidBaseState["nature"], string> = {
    acidic: "text-rose-400",
    neutral: "text-gray-300",
    basic: "text-sky-400",
};

const FROM_GIVEN: Record<Given, (value: number) => AcidBaseState> = {
    pH: fromPH,
    pOH: fromPOH,
    hydrogen: fromHydrogen,
    hydroxide: fromHydroxide,
};

const SOLVERS: Record<
    Exclude<Strength, "salt">,
    (concentration: number, constant: number) => AcidBaseState
> = {
    "strong-acid": (concentration) => fromStrongAcid(concentration),
    "strong-base": (concentration) => fromStrongBase(concentration),
    "weak-acid": fromWeakAcid,
    "weak-base": fromWeakBase,
};

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Something went wrong.";
}

function convert(
    given: Given,
    input: string
): { state: AcidBaseState | null; error: string } {
    if (!input.trim()) return { state: null, error: "" };

    const numeric = Number(input);

    if (!Number.isFinite(numeric)) {
        return { state: null, error: "Enter a number to convert." };
    }

    try {
        return { state: FROM_GIVEN[given](numeric), error: "" };
    } catch (error) {
        return { state: null, error: errorMessage(error) };
    }
}

function solve(
    strength: Strength,
    salt: SaltPreset,
    constant: number,
    concentration: number | null
): { result: AcidBaseState | WeakResult | null; error: string } {
    if (concentration === null) return { result: null, error: "" };

    if (!Number.isFinite(concentration)) {
        return { result: null, error: "Enter a number for the concentration." };
    }

    try {
        const result =
            strength === "salt"
                ? fromSalt(salt, concentration)
                : SOLVERS[strength](concentration, constant);

        return { result, error: "" };
    } catch (error) {
        return { result: null, error: errorMessage(error) };
    }
}

/**
 * Concentration from a weighed mass and volume, so a lab instruction can be
 * typed in as written. Blank fields give no value rather than an error.
 */
function massToMolarity(
    massText: string,
    volumeText: string,
    molarMass: number
): { molarity: number | null; error: string } {
    if (!massText.trim() || !volumeText.trim()) {
        return { molarity: null, error: "" };
    }

    const mass = Number(massText);
    const volume = Number(volumeText);

    if (!Number.isFinite(mass) || !Number.isFinite(volume)) {
        return {
            molarity: null,
            error: "Enter a mass and a volume as numbers.",
        };
    }

    try {
        return {
            molarity: molarityFromMass(mass, volume, molarMass),
            error: "",
        };
    } catch (error) {
        return { molarity: null, error: errorMessage(error) };
    }
}

/**
 * Whether an amphiprotic salt is dilute enough that water is already pulling
 * its pH away from ½(pKa1 + pKa2), so the midpoint deserves a caveat.
 */
function diluteAmphiprotic(
    salt: SaltPreset,
    concentration: number | null
): boolean {
    if (
        concentration === null ||
        !Number.isFinite(concentration) ||
        concentration <= 0
    ) {
        return false;
    }

    return amphiproticDrift(salt, concentration) > AMPHIPROTIC_DRIFT_LIMIT;
}

function ResultPanel({
    state,
    children,
}: {
    state: AcidBaseState;
    children?: ReactNode;
}) {
    const rows = [
        { label: "pH", text: state.pH.toFixed(2) },
        { label: "pOH", text: state.pOH.toFixed(2) },
        { label: "[H⁺]", text: `${formatQuantity(state.hydrogen, 6)} mol/L` },
        { label: "[OH⁻]", text: `${formatQuantity(state.hydroxide, 6)} mol/L` },
    ];

    return (
        <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
                {rows.map(({ label, text }) => (
                    <div
                        key={label}
                        className="rounded-md border border-gray-800 bg-gray-900/40 px-3 py-2"
                    >
                        <p className="text-xs text-gray-500">{label}</p>
                        <p className="font-mono text-sm text-white break-all">
                            {text}
                        </p>
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-gray-900 border border-gray-800">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Solution
                </span>
                <span
                    className={`text-sm font-medium capitalize ${NATURE_COLOR[state.nature]}`}
                >
                    {state.nature}
                </span>
            </div>

            {children}
        </div>
    );
}

export default function AcidBaseCard() {
    const [tab, setTab] = useState<Tab>("convert");

    const [given, setGiven] = useState<Given>("pH");
    const [value, setValue] = useState("");

    const [strength, setStrength] = useState<Strength>("weak-acid");
    const [presetId, setPresetId] = useState("acetic-acid");
    const [saltId, setSaltId] = useState(SALT_PRESETS[0].id);
    const [constantText, setConstantText] = useState("");
    const [concentration, setConcentration] = useState("");
    const [concentrationMode, setConcentrationMode] = useState<
        "molar" | "mass"
    >("molar");
    const [massText, setMassText] = useState("");
    const [volumeText, setVolumeText] = useState("");

    const isWeak = strength === "weak-acid" || strength === "weak-base";
    const isSalt = strength === "salt";
    const isBase = strength === "strong-base" || strength === "weak-base";

    const presets = WEAK_PRESETS.filter(
        (entry) => entry.kind === (isBase ? "base" : "acid")
    );

    // An id from the other kind is not in this list; show this list's first entry.
    const preset = presets.find((entry) => entry.id === presetId) ?? presets[0];
    const selectedId = presetId === CUSTOM ? CUSTOM : preset.id;
    const constant =
        selectedId === CUSTOM ? Number(constantText) : preset.constant;

    const salt = SALT_PRESETS.find((entry) => entry.id === saltId) ?? SALT_PRESETS[0];

    // Mass entry needs a formula, so only presets and salts offer it.
    const formula = isSalt
        ? salt.formula
        : isWeak && selectedId !== CUSTOM
          ? preset.formula
          : null;
    const molarMass = formula ? getMolarMass(formula) : 0;
    const useMass = concentrationMode === "mass" && molarMass > 0;
    const weighed = useMass
        ? massToMolarity(massText, volumeText, molarMass)
        : null;
    const weighedMolarity = weighed?.molarity ?? null;
    const concentrationValue = useMass
        ? weighedMolarity
        : concentration.trim()
          ? Number(concentration)
          : null;

    const conversion = convert(given, value);
    const solution = solve(strength, salt, constant, concentrationValue);

    const givenOption = GIVEN.find((option) => option.id === given) ?? GIVEN[0];

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Acid–Base Calculator
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Convert between pH, pOH and ion concentrations, or solve a
                    strong or weak acid/base solution, including its salts.
                </p>

                <div className="grid grid-cols-2 gap-2 mb-6 border-b border-gray-800 pb-3">
                    {TABS.map(({ id, label }) => (
                        <button
                            key={id}
                            onClick={() => setTab(id)}
                            className={`${tabClass} ${
                                tab === id
                                    ? "bg-gray-700 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {tab === "convert" && (
                    <div className="space-y-4">
                        <div>
                            <label
                                htmlFor="acid-base-given"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Known value
                            </label>
                            <div className="flex gap-2">
                                <select
                                    id="acid-base-given"
                                    value={given}
                                    onChange={(e) => {
                                        setGiven(e.target.value as Given);
                                        setValue("");
                                    }}
                                    className={`${selectClass} w-28 shrink-0`}
                                >
                                    {GIVEN.map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                <div className="relative flex-1 min-w-0">
                                    <input
                                        id="acid-base-value"
                                        type="text"
                                        inputMode="decimal"
                                        value={value}
                                        onChange={(e) =>
                                            setValue(e.target.value)
                                        }
                                        placeholder={givenOption.placeholder}
                                        aria-label={`${givenOption.label} value`}
                                        className={`${inputClass} ${
                                            givenOption.unit ? "pr-14" : ""
                                        }`}
                                    />
                                    {givenOption.unit && (
                                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                                            {givenOption.unit}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {conversion.error && (
                            <div className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm">
                                {conversion.error}
                            </div>
                        )}

                        {conversion.state && (
                            <ResultPanel state={conversion.state} />
                        )}
                    </div>
                )}

                {tab === "solution" && (
                    <div className="space-y-4">
                        <div>
                            <label
                                htmlFor="acid-base-strength"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Solution type
                            </label>
                            <select
                                id="acid-base-strength"
                                value={strength}
                                onChange={(e) =>
                                    setStrength(e.target.value as Strength)
                                }
                                className={selectClass}
                            >
                                {STRENGTHS.map((option) => (
                                    <option key={option.id} value={option.id}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {isWeak && (
                            <>
                                <div>
                                    <label
                                        htmlFor="acid-base-species"
                                        className="block text-xs font-medium text-gray-500 mb-1"
                                    >
                                        Weak {isBase ? "base" : "acid"}
                                    </label>
                                    <select
                                        id="acid-base-species"
                                        value={selectedId}
                                        onChange={(e) =>
                                            setPresetId(e.target.value)
                                        }
                                        className={selectClass}
                                    >
                                        {presets.map((entry) => (
                                            <option
                                                key={entry.id}
                                                value={entry.id}
                                            >
                                                {entry.name} (
                                                {toSubscript(entry.formula)})
                                            </option>
                                        ))}
                                        <option value={CUSTOM}>Custom…</option>
                                    </select>
                                </div>

                                {selectedId === CUSTOM ? (
                                    <div>
                                        <label
                                            htmlFor="acid-base-constant"
                                            className="block text-xs font-medium text-gray-500 mb-1"
                                        >
                                            {isBase ? "Kb" : "Ka"}
                                        </label>
                                        <input
                                            id="acid-base-constant"
                                            type="text"
                                            inputMode="decimal"
                                            value={constantText}
                                            onChange={(e) =>
                                                setConstantText(e.target.value)
                                            }
                                            placeholder="e.g. 1.8e-5"
                                            className={inputClass}
                                        />
                                    </div>
                                ) : (
                                    preset && (
                                        <p className="text-xs text-gray-500">
                                            {isBase ? "Kb" : "Ka"} ={" "}
                                            <span className="font-mono text-gray-300">
                                                {preset.constant.toExponential(1)}
                                            </span>{" "}
                                            at 25 °C
                                        </p>
                                    )
                                )}
                            </>
                        )}

                        {isSalt && (
                            <div>
                                <label
                                    htmlFor="acid-base-salt"
                                    className="block text-xs font-medium text-gray-500 mb-1"
                                >
                                    Salt
                                </label>
                                <select
                                    id="acid-base-salt"
                                    value={saltId}
                                    onChange={(e) => setSaltId(e.target.value)}
                                    className={selectClass}
                                >
                                    {SALT_PRESETS.map((entry) => (
                                        <option key={entry.id} value={entry.id}>
                                            {entry.name} (
                                            {toSubscript(entry.formula)})
                                        </option>
                                    ))}
                                </select>
                                <p className="mt-1 text-xs text-gray-500">
                                    {salt.kind === "acid"
                                        ? "Salt of a weak acid, so the solution is basic."
                                        : salt.kind === "base"
                                          ? "Salt of a weak base, so the solution is acidic."
                                          : salt.kind === "amphiprotic"
                                            ? "Amphiprotic: the ion can gain or lose a proton, so pH ≈ ½(pKa₁ + pKa₂), pulled toward 7 by dilution."
                                            : "Both ions hydrolyse, so the pH stays near 7 at any concentration."}
                                </p>
                            </div>
                        )}

                        <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                                <label
                                    htmlFor={
                                        useMass
                                            ? "acid-base-mass"
                                            : "acid-base-concentration"
                                    }
                                    className="block text-xs font-medium text-gray-500"
                                >
                                    {useMass
                                        ? "Amount dissolved"
                                        : "Concentration (mol/L)"}
                                </label>
                                {molarMass > 0 && (
                                    <div className="flex gap-1">
                                        {(["molar", "mass"] as const).map(
                                            (mode) => (
                                                <button
                                                    key={mode}
                                                    type="button"
                                                    onClick={() =>
                                                        setConcentrationMode(mode)
                                                    }
                                                    className={`px-2 py-0.5 rounded text-xs transition-colors ${
                                                        concentrationMode === mode
                                                            ? "bg-gray-700 text-white"
                                                            : "text-gray-500 hover:bg-gray-900 hover:text-white"
                                                    }`}
                                                >
                                                    {mode === "molar"
                                                        ? "mol/L"
                                                        : "mass"}
                                                </button>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>

                            {useMass ? (
                                <div className="space-y-2">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="relative">
                                            <input
                                                id="acid-base-mass"
                                                type="text"
                                                inputMode="decimal"
                                                value={massText}
                                                onChange={(e) =>
                                                    setMassText(e.target.value)
                                                }
                                                placeholder="e.g. 8.2"
                                                aria-label="Mass in grams"
                                                className={`${inputClass} pr-8`}
                                            />
                                            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                                                g
                                            </span>
                                        </div>
                                        <div className="relative">
                                            <input
                                                id="acid-base-volume"
                                                type="text"
                                                inputMode="decimal"
                                                value={volumeText}
                                                onChange={(e) =>
                                                    setVolumeText(e.target.value)
                                                }
                                                placeholder="e.g. 500"
                                                aria-label="Volume in millilitres"
                                                className={`${inputClass} pr-10`}
                                            />
                                            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                                                mL
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500">
                                        {`${toSubscript(formula ?? "")}: ${formatQuantity(molarMass, 2)} g/mol`}
                                        {weighedMolarity !== null
                                            ? ` — ${formatQuantity(weighedMolarity, 4)} mol/L`
                                            : ""}
                                    </p>
                                </div>
                            ) : (
                                <input
                                    id="acid-base-concentration"
                                    type="text"
                                    inputMode="decimal"
                                    value={concentration}
                                    onChange={(e) =>
                                        setConcentration(e.target.value)
                                    }
                                    placeholder="e.g. 0.1"
                                    className={inputClass}
                                />
                            )}
                        </div>

                        {(weighed?.error || solution.error) && (
                            <div className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm">
                                {weighed?.error || solution.error}
                            </div>
                        )}

                        {solution.result && (
                            <ResultPanel state={solution.result}>
                                {isSalt &&
                                    diluteAmphiprotic(
                                        salt,
                                        concentrationValue
                                    ) && (
                                        <p className="text-xs text-gray-500 px-1">
                                            Dilute enough that water matters: the
                                            pH has moved toward 7 from
                                            ½(pKa₁ + pKa₂).
                                        </p>
                                    )}

                                {"ionizedPercent" in solution.result && (
                                    <p className="text-xs text-gray-500 px-1">
                                        {formatQuantity(
                                            solution.result.ionizedPercent,
                                            2
                                        )}
                                        % {isSalt ? "hydrolysed" : "ionized"} —{" "}
                                        {solution.result.approximationValid
                                            ? "low enough for the √(K·C) shortcut."
                                            : "above 5%, so only the exact quadratic solution is reliable."}
                                    </p>
                                )}
                            </ResultPanel>
                        )}
                    </div>
                )}

                <p className="mt-5 pt-4 border-t border-gray-800 text-xs text-gray-600">
                    Calculated at 25 °C, where pH + pOH = 14 and Kw = 1.0 × 10⁻¹⁴.
                </p>
            </div>
        </div>
    );
}
