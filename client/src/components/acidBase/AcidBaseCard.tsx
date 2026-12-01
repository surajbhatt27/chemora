import { useState, type ReactNode } from "react";
import { toSubscript } from "../../utils/chem/toSubscript";
import { formatQuantity } from "../../utils/formatQuantity";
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

type Tab = "convert" | "solution";
type Given = "pH" | "pOH" | "hydrogen" | "hydroxide";
type Strength = "strong-acid" | "strong-base" | "weak-acid" | "weak-base";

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
    Strength,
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
    constant: number,
    input: string
): { result: AcidBaseState | WeakResult | null; error: string } {
    if (!input.trim()) return { result: null, error: "" };

    const numeric = Number(input);

    if (!Number.isFinite(numeric)) {
        return { result: null, error: "Enter a number for the concentration." };
    }

    try {
        return { result: SOLVERS[strength](numeric, constant), error: "" };
    } catch (error) {
        return { result: null, error: errorMessage(error) };
    }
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
    const [constantText, setConstantText] = useState("");
    const [concentration, setConcentration] = useState("");

    const isWeak = strength === "weak-acid" || strength === "weak-base";
    const isBase = strength === "strong-base" || strength === "weak-base";

    const presets = WEAK_PRESETS.filter(
        (entry) => entry.kind === (isBase ? "base" : "acid")
    );

    // An id from the other kind is not in this list; show this list's first entry.
    const preset = presets.find((entry) => entry.id === presetId) ?? presets[0];
    const selectedId = presetId === CUSTOM ? CUSTOM : preset.id;
    const constant =
        selectedId === CUSTOM ? Number(constantText) : preset.constant;

    const conversion = convert(given, value);
    const solution = solve(strength, constant, concentration);

    const givenOption = GIVEN.find((option) => option.id === given) ?? GIVEN[0];

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Acid–Base Calculator
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Convert between pH, pOH and ion concentrations, or solve a
                    strong or weak acid/base solution.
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

                        <div>
                            <label
                                htmlFor="acid-base-concentration"
                                className="block text-xs font-medium text-gray-500 mb-1"
                            >
                                Concentration (mol/L)
                            </label>
                            <input
                                id="acid-base-concentration"
                                type="text"
                                inputMode="decimal"
                                value={concentration}
                                onChange={(e) => setConcentration(e.target.value)}
                                placeholder="e.g. 0.1"
                                className={inputClass}
                            />
                        </div>

                        {solution.error && (
                            <div className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm">
                                {solution.error}
                            </div>
                        )}

                        {solution.result && (
                            <ResultPanel state={solution.result}>
                                {"ionizedPercent" in solution.result && (
                                    <p className="text-xs text-gray-500 px-1">
                                        {formatQuantity(
                                            solution.result.ionizedPercent,
                                            2
                                        )}
                                        % ionized —{" "}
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
