import { useState } from "react";
import { toSubscript } from "../../utils/chem/toSubscript";
import { formatQuantity } from "../../utils/formatQuantity";
import { WEAK_PRESETS } from "../../utils/acidBase";
import { getBufferState, type BufferState } from "../../utils/buffer";
import { readNumber } from "../../utils/readNumber";

const inputClass =
    "w-full min-w-0 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const selectClass =
    "w-full px-3 py-2 rounded-md border border-gray-700 bg-black text-white focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const labelClass = "block text-xs font-medium text-gray-500 mb-1";

const CUSTOM = "custom";
const ACIDS = WEAK_PRESETS.filter((preset) => preset.kind === "acid");

function compute(
    ka: number,
    rawAcid: string,
    rawBase: string
): { state: BufferState | null; error: string } {
    if (!rawAcid.trim() || !rawBase.trim()) return { state: null, error: "" };

    const acid = readNumber(rawAcid);
    const base = readNumber(rawBase);

    if (acid === null || base === null) {
        return {
            state: null,
            error: "Enter the concentrations as numbers.",
        };
    }

    try {
        return {
            state: getBufferState(ka, acid, base),
            error: "",
        };
    } catch (error) {
        return {
            state: null,
            error:
                error instanceof Error
                    ? error.message
                    : "Something went wrong.",
        };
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

export default function BufferCard() {
    const [presetId, setPresetId] = useState(ACIDS[0].id);
    const [constantText, setConstantText] = useState("");
    const [acidText, setAcidText] = useState("");
    const [baseText, setBaseText] = useState("");

    const preset = ACIDS.find((entry) => entry.id === presetId) ?? ACIDS[0];
    const isCustom = presetId === CUSTOM;
    // Blank or unreadable custom text reads as NaN, which getBufferState refuses.
    const constant = isCustom
        ? (readNumber(constantText) ?? Number.NaN)
        : preset.constant;

    // A typed custom Ka is cleared when the user leaves the custom entry.
    const changePreset = (next: string) => {
        setPresetId(next);

        if (next !== CUSTOM) setConstantText("");
    };

    // An empty custom Ka is not an error; wait for the user to type one.
    const customBlank = isCustom && constantText.trim() === "";
    const { state, error } = customBlank
        ? { state: null, error: "" }
        : compute(constant, acidText, baseText);

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Buffer Calculator
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    pH of a weak acid and its conjugate base from the
                    Henderson–Hasselbalch equation, with the range where the
                    mixture actually buffers.
                </p>

                <div className="space-y-4">
                    <div>
                        <label htmlFor="buffer-species" className={labelClass}>
                            Weak acid
                        </label>
                        <select
                            id="buffer-species"
                            value={presetId}
                            onChange={(e) => changePreset(e.target.value)}
                            className={selectClass}
                        >
                            {ACIDS.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                    {entry.name} (
                                    {toSubscript(entry.formula)})
                                </option>
                            ))}
                            <option value={CUSTOM}>Custom…</option>
                        </select>
                    </div>

                    {isCustom ? (
                        <div>
                            <label
                                htmlFor="buffer-constant"
                                className={labelClass}
                            >
                                Ka
                            </label>
                            <input
                                id="buffer-constant"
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
                        <p className="text-xs text-gray-500">
                            {preset.extraConstants?.length ? "Ka₁" : "Ka"} ={" "}
                            <span className="font-mono text-gray-300">
                                {preset.constant.toExponential(1)}
                            </span>{" "}
                            at 25 °C
                        </p>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="buffer-acid" className={labelClass}>
                                [HA] weak acid (mol/L)
                            </label>
                            <input
                                id="buffer-acid"
                                type="text"
                                inputMode="decimal"
                                value={acidText}
                                onChange={(e) => setAcidText(e.target.value)}
                                placeholder="e.g. 0.1"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label htmlFor="buffer-base" className={labelClass}>
                                [A⁻] conjugate base (mol/L)
                            </label>
                            <input
                                id="buffer-base"
                                type="text"
                                inputMode="decimal"
                                value={baseText}
                                onChange={(e) => setBaseText(e.target.value)}
                                placeholder="e.g. 0.1"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {error}
                    </div>
                )}

                {state && (
                    <div className="mt-4 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                            <Stat label="pH" text={state.pH.toFixed(2)} />
                            <Stat label="pKa" text={state.pKa.toFixed(2)} />
                            <Stat
                                label="[A⁻] / [HA]"
                                text={formatQuantity(state.ratio, 3)}
                            />
                            <Stat
                                label="Buffer range"
                                text={`${state.range.min.toFixed(2)} – ${state.range.max.toFixed(2)}`}
                            />
                        </div>

                        <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-gray-900 border border-gray-800">
                            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Buffering
                            </span>
                            <span
                                className={`text-sm font-medium ${
                                    state.inRange
                                        ? "text-emerald-400"
                                        : "text-amber-400"
                                }`}
                            >
                                {state.inRange
                                    ? "Inside the pKa ± 1 window"
                                    : "Outside the pKa ± 1 window"}
                            </span>
                        </div>

                        <div className="rounded-md border border-gray-800 bg-gray-900/40 px-3 py-2 space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-xs text-gray-500">
                                    Buffer capacity (β)
                                </span>
                                <span className="font-mono text-sm text-white">
                                    {formatQuantity(state.beta, 3)} mol/L per
                                    pH unit
                                </span>
                            </div>
                            <p className="text-xs text-gray-500">
                                {`Absorbs ${formatQuantity(state.acidToShift, 3)} mol/L of strong acid, or ${formatQuantity(state.baseToShift, 3)} mol/L of strong base, before the pH moves by one unit. β is the slope at this pH; it changes as the pH moves, so these amounts are not simply β × 1 unit.`}
                            </p>
                        </div>
                    </div>
                )}

                <p className="mt-5 pt-4 border-t border-gray-800 text-xs text-gray-600">
                    The buffer range is pKa ± 1, where the acid and conjugate
                    base are within a factor of ten. Outside it the pH still
                    follows the equation, but the mixture resists change poorly.
                </p>
            </div>
        </div>
    );
}
