import { useState } from "react";
import { formatQuantity } from "../../utils/formatQuantity";
import {
    getCombinedGas,
    getIdealGas,
    type CombinedGasAnswer,
    type GasQuantity,
} from "../../utils/gasLaws";

const inputClass =
    "w-full min-w-0 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors";

const labelClass = "block text-xs font-medium text-gray-500 mb-1";

const NAMES: Record<GasQuantity, string> = {
    pressure: "Pressure",
    volume: "Volume",
    moles: "Amount",
    temperature: "Temperature",
};

const UNITS: Record<GasQuantity, string> = {
    pressure: "atm",
    volume: "L",
    moles: "mol",
    temperature: "K",
};

const SYMBOLS: Record<GasQuantity, string> = {
    pressure: "P",
    volume: "V",
    moles: "n",
    temperature: "T",
};

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Something went wrong.";
}

function toNumber(text: string): number | undefined {
    return text.trim() ? Number(text) : undefined;
}

function Field({
    id,
    label,
    placeholder,
    value,
    onChange,
}: {
    id: string;
    label: string;
    placeholder: string;
    value: string;
    onChange: (text: string) => void;
}) {
    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {label}
            </label>
            <input
                id={id}
                type="text"
                inputMode="decimal"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={inputClass}
            />
        </div>
    );
}

function Stat({ label, text }: { label: string; text: string }) {
    return (
        <div className="rounded-md border border-gray-800 bg-gray-900/40 px-3 py-2">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="font-mono text-sm text-white break-all">{text}</p>
        </div>
    );
}

type Readings = {
    pressure: string;
    volume: string;
    temperature: string;
};

const EMPTY_READING: Readings = { pressure: "", volume: "", temperature: "" };

export default function GasLawsCard() {
    const [ideal, setIdeal] = useState({
        pressure: "",
        volume: "",
        moles: "",
        temperature: "",
    });
    const [before, setBefore] = useState<Readings>(EMPTY_READING);
    const [after, setAfter] = useState<Readings>(EMPTY_READING);

    const idealParts = {
        pressure: toNumber(ideal.pressure),
        volume: toNumber(ideal.volume),
        moles: toNumber(ideal.moles),
        temperature: toNumber(ideal.temperature),
    };
    const idealFilled = Object.values(idealParts).filter(
        (value) => value !== undefined
    ).length;

    let idealValue: number | null = null;
    let idealQuantity: GasQuantity | null = null;
    let idealError = "";

    if (idealFilled >= 3) {
        try {
            const answer = getIdealGas(idealParts);
            idealValue = answer.value;
            idealQuantity = answer.quantity;
        } catch (caught) {
            idealError = errorMessage(caught);
        }
    }

    const combinedParts = {
        p1: toNumber(before.pressure),
        v1: toNumber(before.volume),
        t1: toNumber(before.temperature),
        p2: toNumber(after.pressure),
        v2: toNumber(after.volume),
        t2: toNumber(after.temperature),
    };
    const combinedFilled = Object.values(combinedParts).filter(
        (value) => value !== undefined
    ).length;

    let combinedAnswer: CombinedGasAnswer | null = null;
    let combinedError = "";

    if (combinedFilled >= 5) {
        try {
            combinedAnswer = getCombinedGas(
                {
                    pressure: combinedParts.p1,
                    volume: combinedParts.v1,
                    temperature: combinedParts.t1,
                },
                {
                    pressure: combinedParts.p2,
                    volume: combinedParts.v2,
                    temperature: combinedParts.t2,
                }
            );
        } catch (caught) {
            combinedError = errorMessage(caught);
        }
    }

    const setIdealField =
        (key: keyof typeof ideal) => (text: string) =>
            setIdeal((current) => ({ ...current, [key]: text }));

    const setBeforeField = (key: keyof Readings) => (text: string) =>
        setBefore((current) => ({ ...current, [key]: text }));

    const setAfterField = (key: keyof Readings) => (text: string) =>
        setAfter((current) => ({ ...current, [key]: text }));

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Gas Laws
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Fill in all but one value. The calculator finds the value
                    you leave empty.
                </p>

                <h2 className="text-sm font-medium text-white mb-3">
                    Ideal gas law
                </h2>

                <div className="grid sm:grid-cols-2 gap-4">
                    <Field
                        id="gas-pressure"
                        label="Pressure (atm)"
                        placeholder="e.g. 1"
                        value={ideal.pressure}
                        onChange={setIdealField("pressure")}
                    />
                    <Field
                        id="gas-volume"
                        label="Volume (L)"
                        placeholder="e.g. 22.4"
                        value={ideal.volume}
                        onChange={setIdealField("volume")}
                    />
                    <Field
                        id="gas-moles"
                        label="Amount (mol)"
                        placeholder="e.g. 1"
                        value={ideal.moles}
                        onChange={setIdealField("moles")}
                    />
                    <Field
                        id="gas-temperature"
                        label="Temperature (K)"
                        placeholder="e.g. 273.15"
                        value={ideal.temperature}
                        onChange={setIdealField("temperature")}
                    />
                </div>

                {idealError && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {idealError}
                    </div>
                )}

                {idealQuantity && idealValue !== null && (
                    <div aria-live="polite" className="mt-4">
                        <Stat
                            label={NAMES[idealQuantity]}
                            text={`${formatQuantity(idealValue)} ${
                                UNITS[idealQuantity]
                            }`}
                        />
                    </div>
                )}

                <h2 className="text-sm font-medium text-white mt-8 mb-3">
                    Combined gas law
                </h2>

                <div className="space-y-4">
                    <div>
                        <p className="text-xs text-gray-500 mb-2">Before</p>
                        <div className="grid grid-cols-3 gap-3">
                            <Field
                                id="gas-p1"
                                label="P₁"
                                placeholder="e.g. 1"
                                value={before.pressure}
                                onChange={setBeforeField("pressure")}
                            />
                            <Field
                                id="gas-v1"
                                label="V₁"
                                placeholder="e.g. 2"
                                value={before.volume}
                                onChange={setBeforeField("volume")}
                            />
                            <Field
                                id="gas-t1"
                                label="T₁ (K)"
                                placeholder="e.g. 300"
                                value={before.temperature}
                                onChange={setBeforeField("temperature")}
                            />
                        </div>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500 mb-2">After</p>
                        <div className="grid grid-cols-3 gap-3">
                            <Field
                                id="gas-p2"
                                label="P₂"
                                placeholder="e.g. 2"
                                value={after.pressure}
                                onChange={setAfterField("pressure")}
                            />
                            <Field
                                id="gas-v2"
                                label="V₂"
                                placeholder="e.g. 1"
                                value={after.volume}
                                onChange={setAfterField("volume")}
                            />
                            <Field
                                id="gas-t2"
                                label="T₂ (K)"
                                placeholder="e.g. 300"
                                value={after.temperature}
                                onChange={setAfterField("temperature")}
                            />
                        </div>
                    </div>
                </div>

                {combinedError && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {combinedError}
                    </div>
                )}

                {combinedAnswer && (
                    <div aria-live="polite" className="mt-4">
                        <Stat
                            label={`${SYMBOLS[combinedAnswer.quantity]}${
                                combinedAnswer.side === 1 ? "₁" : "₂"
                            }`}
                            text={
                                combinedAnswer.quantity === "temperature"
                                    ? `${formatQuantity(
                                          combinedAnswer.value
                                      )} K`
                                    : formatQuantity(combinedAnswer.value)
                            }
                        />
                    </div>
                )}

                <p className="mt-5 pt-4 border-t border-gray-800 text-xs text-gray-600">
                    Ideal gas law: PV = nRT, with R = 0.082057 L·atm/(mol·K).
                    Combined law: P₁V₁/T₁ = P₂V₂/T₂. Pressure and volume keep
                    the unit you type in the combined law. Temperatures must be
                    in kelvin.
                </p>
            </div>
        </div>
    );
}
