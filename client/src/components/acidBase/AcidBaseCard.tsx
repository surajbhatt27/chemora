import { useState, type ReactNode } from "react";
import { toSubscript } from "../../utils/chem/toSubscript";
import { formatQuantity } from "../../utils/formatQuantity";
import { molarityFromMass } from "../../utils/massConcentration";
import { getMolarMass } from "../../utils/molarMass";
import { readNumber } from "../../utils/readNumber";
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
import {
    closestIndicator,
    indicatorsIn,
    type Indicator,
} from "../../utils/indicators";
import {
    getBaseTitration,
    getTitration,
    type TitrationState,
} from "../../utils/titration";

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

    const numeric = readNumber(input);

    if (numeric === null) {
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

    const mass = readNumber(massText);
    const volume = readNumber(volumeText);

    if (mass === null || volume === null) {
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

const CHART = {
    width: 340,
    height: 230,
    left: 38,
    right: 10,
    top: 10,
    // Room for the volume ticks and, below them, the axis title.
    bottom: 46,
};

const CHART_PH = 14;
const PH_TICKS = [0, 2, 4, 6, 8, 10, 12, 14];

/**
 * Label size in viewBox units. The chart scales with its width, so the text
 * lands near 10 px on a phone and 16 px on a desktop card.
 */
const CHART_FONT = 12;

/** Digits for the equivalence labels: Veq₁, Veq₂, … */
const SUBSCRIPT_DIGITS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];

/**
 * A step whose pH moves less than this across its own window (2% of its own
 * equivalence volume) is a bend in the curve, not a jump. Carbonate's second
 * step moves 0.23 and is a bend; pyridine's only step moves 0.72 and is not.
 */
const FLAT_JUMP = 0.3;

/** A step the pH moves through steeply enough to read as a jump, not a bend. */
const isJump = (step: TitrationState["equivalences"][number]) =>
    step.jump >= FLAT_JUMP;

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth"];

/** How a weak acid's equivalence point reads: its salt sets the pH. */
function pointNature(pH: number): string {
    if (pH > 7.05) return "basic";
    if (pH < 6.95) return "acidic";
    return "close to neutral";
}

/** What sits in the flask before any titrant goes in. */
type TitrationMode =
    | { kind: "acid"; constants: number[]; concentration: number }
    | { kind: "base"; kb: number; concentration: number };

/**
 * Curve and marks for the flask volume and titrant concentration, so the plot
 * appears as soon as both are typed. Blank fields give no curve, not an error.
 */
function titrate(
    mode: TitrationMode,
    volumeText: string,
    titrantText: string
): { state: TitrationState | null; error: string } {
    if (!volumeText.trim() || !titrantText.trim()) {
        return { state: null, error: "" };
    }

    const volume = readNumber(volumeText);
    const titrant = readNumber(titrantText);

    if (volume === null || titrant === null) {
        return {
            state: null,
            error: "Enter the volume and the titrant as numbers.",
        };
    }

    try {
        return {
            state:
                mode.kind === "acid"
                    ? getTitration({
                          constants: mode.constants,
                          acid: mode.concentration,
                          volume,
                          titrant,
                      })
                    : getBaseTitration({
                          kb: mode.kb,
                          base: mode.concentration,
                          volume,
                          titrant,
                      }),
            error: "",
        };
    } catch (error) {
        return { state: null, error: errorMessage(error) };
    }
}

function TitrationCurve({
    state,
    bands,
}: {
    state: TitrationState;
    bands: Indicator[];
}) {
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const plotBottom = CHART.top + plotHeight;
    const plotRight = CHART.left + plotWidth;

    const titrantName = state.direction === "up" ? "base" : "acid";

    const x = (volume: number) =>
        CHART.left + (volume / state.maxVolume) * plotWidth;
    const y = (pH: number) =>
        CHART.top +
        (1 - Math.min(Math.max(pH, 0), CHART_PH) / CHART_PH) * plotHeight;

    const points = state.curve
        .map(
            (point) =>
                `${x(point.volume).toFixed(2)},${y(point.pH).toFixed(2)}`
        )
        .join(" ");

    const markers = [
        {
            id: "half",
            label: "½Veq",
            volume: state.halfEquivalenceVolume,
            pH: state.halfEquivalencePH,
            textClass: "text-gray-400",
            dotClass: "fill-gray-300",
            filled: true,
            anchor: "end" as const,
            offset: -5,
        },
        ...state.equivalences.map((point, index) => {
            // A step the curve barely moves through gets a hollow mark and a
            // muted label, so it cannot read as a gap in the line.
            const visible = isJump(point);

            return {
                id: `equivalence-${index}`,
                label:
                    state.equivalences.length === 1
                        ? "Veq"
                        : `Veq${SUBSCRIPT_DIGITS[index + 1] ?? index + 1}`,
                volume: point.volume,
                pH: point.pH,
                textClass: visible ? "text-sky-400" : "text-gray-400",
                dotClass: visible
                    ? "fill-sky-400"
                    : "fill-none stroke-current text-gray-400",
                filled: visible,
                anchor: "start" as const,
                offset: 5,
            };
        }),
    ];

    const volumeTicks = [
        0,
        ...state.equivalences.map((point) => point.volume),
        state.maxVolume,
    ];

    return (
        <svg
            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
            className="mx-auto h-auto w-full max-w-[480px]"
            role="img"
            aria-label={`Titration curve: pH against volume of strong ${titrantName} added`}
        >
            {PH_TICKS.map((tick) => (
                <g key={tick}>
                    <line
                        x1={CHART.left}
                        x2={plotRight}
                        y1={y(tick)}
                        y2={y(tick)}
                        strokeWidth={1}
                        className="stroke-gray-800"
                    />
                    <text
                        x={CHART.left - 6}
                        y={y(tick) + 3}
                        textAnchor="end"
                        fontSize={CHART_FONT}
                        fill="currentColor"
                        className="text-gray-500"
                    >
                        {tick}
                    </text>
                </g>
            ))}

            <line
                x1={CHART.left}
                y1={CHART.top}
                x2={CHART.left}
                y2={plotBottom}
                strokeWidth={1}
                className="stroke-gray-700"
            />
            <line
                x1={CHART.left}
                y1={plotBottom}
                x2={plotRight}
                y2={plotBottom}
                strokeWidth={1}
                className="stroke-gray-700"
            />

            {bands.map((indicator) => (
                <g key={indicator.id}>
                    <rect
                        x={CHART.left}
                        y={y(indicator.high)}
                        width={plotWidth}
                        height={y(indicator.low) - y(indicator.high)}
                        fill="#34d399"
                        fillOpacity={0.12}
                    />
                    <text
                        x={plotRight - 4}
                        y={(y(indicator.high) + y(indicator.low)) / 2 + 4}
                        textAnchor="end"
                        fontSize={CHART_FONT - 2}
                        fill="currentColor"
                        stroke="black"
                        strokeWidth={3}
                        paintOrder="stroke"
                        className="text-emerald-300"
                    >
                        {indicator.name}
                    </text>
                </g>
            ))}

            {markers.map((marker) => (
                <line
                    key={marker.id}
                    x1={x(marker.volume)}
                    x2={x(marker.volume)}
                    y1={y(marker.pH)}
                    y2={plotBottom}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    className={`stroke-current ${marker.textClass}`}
                />
            ))}

            <polyline
                points={points}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                className="stroke-gray-200"
            />

            {markers.map((marker) => (
                <g key={marker.id}>
                    <circle
                        cx={x(marker.volume)}
                        cy={y(marker.pH)}
                        r={3}
                        strokeWidth={marker.filled ? 0 : 1.5}
                        className={marker.dotClass}
                    />
                    <text
                        x={x(marker.volume) + marker.offset}
                        y={y(marker.pH) - 6}
                        textAnchor={marker.anchor}
                        fontSize={CHART_FONT}
                        fill="currentColor"
                        stroke="black"
                        strokeWidth={4}
                        paintOrder="stroke"
                        className={marker.textClass}
                    >
                        {marker.label}
                    </text>
                </g>
            ))}

            {volumeTicks.map((volume, index) => (
                <text
                    key={volume}
                    x={x(volume)}
                    y={plotBottom + 15}
                    textAnchor={
                        index === 0
                            ? "start"
                            : index === volumeTicks.length - 1
                              ? "end"
                              : "middle"
                    }
                    fontSize={CHART_FONT}
                    fill="currentColor"
                    className="text-gray-500"
                >
                    {formatQuantity(volume, 3)}
                </text>
            ))}
            <text
                x={CHART.left + plotWidth / 2}
                y={CHART.height - 6}
                textAnchor="middle"
                fontSize={CHART_FONT}
                fill="currentColor"
                className="text-gray-500"
            >
                {titrantName} added (mL)
            </text>
            <text
                x={9}
                y={CHART.top + plotHeight / 2}
                textAnchor="middle"
                fontSize={CHART_FONT}
                fill="currentColor"
                className="text-gray-500"
                transform={`rotate(-90 9 ${CHART.top + plotHeight / 2})`}
            >
                pH
            </text>
        </svg>
    );
}

function TitrationReading({ state }: { state: TitrationState }) {
    const protons = state.equivalences.length;
    const half = formatQuantity(state.halfEquivalenceVolume, 3);
    const first = state.equivalences[0];
    const second = state.equivalences[1];
    const firstVolume = formatQuantity(first.volume, 3);
    const firstPH = first.pH.toFixed(2);
    // Half-way only lands on pKa when the acid barely ionises first.
    const gap = state.halfEquivalencePH - state.pKa[0];
    const pKaLabel = protons > 1 ? "pKa₁" : "pKa";
    const pKaNote =
        Math.abs(gap) < 0.05
            ? `essentially ${pKaLabel} ${state.pKa[0].toFixed(2)}`
            : `${gap > 0 ? "a little above" : "a little below"} ${pKaLabel} ${state.pKa[0].toFixed(2)}`;
    const steps = state.equivalences.map(
        (point) =>
            `${formatQuantity(point.volume, 3)} mL (pH ${point.pH.toFixed(2)})`
    );
    const flat = state.equivalences
        .map((point, index) => ({
            point,
            label:
                protons === 1
                    ? "equivalence point"
                    : `${ORDINALS[index] ?? `${index + 1}th`} step`,
        }))
        .filter(({ point }) => !isJump(point))
        .map(
            ({ point, label }) =>
                ` The ${label} at ${formatQuantity(point.volume, 3)} mL is barely visible: the pH changes only ${point.jump.toFixed(2)} units across it.`
        )
        .join("");

    const halfStep = `At half the first step (${half} mL) the pH is ${state.halfEquivalencePH.toFixed(2)}, ${pKaNote}: the first buffer region.`;
    const conjugate = `${pKaNote} of the conjugate acid`;

    const mono =
        state.direction === "down"
            ? `At half the equivalence volume (${half} mL) the pH is ${state.halfEquivalencePH.toFixed(2)}, ${conjugate}: the buffer region. At equivalence (${firstVolume} mL) all the base has become its conjugate acid, whose ionisation sets the pH at ${firstPH}, so the equivalence point is ${pointNature(first.pH)}.${flat}`
            : `At half the equivalence volume (${half} mL) the pH is ${state.halfEquivalencePH.toFixed(2)}, ${pKaNote}: the buffer region. At equivalence (${firstVolume} mL) all the acid has become its conjugate base, whose hydrolysis sets the pH at ${firstPH}, so the equivalence point is ${pointNature(first.pH)}.${flat}`;

    const reading =
        protons === 1
            ? mono
            : protons === 2
              ? `${halfStep} At ${firstVolume} mL the first proton is gone and the amphiprotic ion sets the pH at ${firstPH}. The second goes at ${formatQuantity(second.volume, 3)} mL, leaving the fully deprotonated ion at pH ${second.pH.toFixed(2)}.${flat}`
              : `${halfStep} The protons then go one at a time, at ${steps.slice(0, -1).join(", ")} and ${steps[steps.length - 1]}.${flat}`;

    return <p className="text-xs text-gray-500">{reading}</p>;
}

function TitrationSection({
    mode,
    volumeText,
    titrant,
    onVolumeChange,
    onTitrantChange,
}: {
    mode: TitrationMode;
    volumeText: string;
    titrant: string;
    onVolumeChange: (value: string) => void;
    onTitrantChange: (value: string) => void;
}) {
    const titration = titrate(mode, volumeText, titrant);
    const state = titration.state;
    const weakName = mode.kind === "acid" ? "Acid" : "Base";
    const titrantName = mode.kind === "acid" ? "Base" : "Acid";
    const equivalences = state?.equivalences ?? [];
    const bands = indicatorsIn(
        state?.curve ?? [],
        equivalences.map((point) => point.volume)
    );
    // A step the curve barely moves through is no guide to an endpoint, so it
    // cannot name the closest indicator either.
    const closest =
        bands.length === 0
            ? closestIndicator(
                  equivalences
                      .filter(isJump)
                      .map((point) => point.pH)
              )
            : null;
    const closestName = closest
        ? `${closest.name[0].toLowerCase()}${closest.name.slice(1)}`
        : "";

    return (
        <div className="space-y-3 rounded-md border border-gray-800 bg-gray-900/40 p-3">
            <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Titration
                </p>
                <p className="text-xs text-gray-500">
                    with a strong {titrantName.toLowerCase()}
                </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label
                        htmlFor="acid-base-titration-volume"
                        className="block text-xs text-gray-500 mb-1"
                    >
                        {weakName} volume
                    </label>
                    <div className="relative">
                        <input
                            id="acid-base-titration-volume"
                            type="text"
                            inputMode="decimal"
                            value={volumeText}
                            onChange={(e) => onVolumeChange(e.target.value)}
                            placeholder="e.g. 25"
                            aria-label={`Volume of weak ${weakName.toLowerCase()} in millilitres`}
                            className={`${inputClass} pr-10`}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                            mL
                        </span>
                    </div>
                </div>
                <div>
                    <label
                        htmlFor="acid-base-titrant"
                        className="block text-xs text-gray-500 mb-1"
                    >
                        {titrantName} concentration
                    </label>
                    <div className="relative">
                        <input
                            id="acid-base-titrant"
                            type="text"
                            inputMode="decimal"
                            value={titrant}
                            onChange={(e) => onTitrantChange(e.target.value)}
                            placeholder="e.g. 0.1"
                            aria-label={`Strong ${titrantName.toLowerCase()} concentration in mol per litre`}
                            className={`${inputClass} pr-14`}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-500">
                            mol/L
                        </span>
                    </div>
                </div>
            </div>

            {titration.error && (
                <div
                    role="alert"
                    className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                >
                    {titration.error}
                </div>
            )}

            {state && (
                <>
                    <TitrationCurve state={state} bands={bands} />
                    <p className="text-xs text-gray-500">
                        {bands.length > 0
                            ? "Green bands are indicators whose whole colour change the curve crosses in about 2% of the equivalence volume, so their endpoint marks that step; one that changes gradually along the buffer region is left out."
                            : `No common indicator changes quickly enough around a step to give a sharp endpoint.${
                                  closest
                                      ? ` The closest is ${closestName}, whose change runs from pH ${closest.low.toFixed(1)} to ${closest.high.toFixed(1)}.`
                                      : ""
                              }`}
                    </p>
                    <TitrationReading state={state} />
                </>
            )}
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
    // Kept here so the titration inputs survive a gap in the solution above.
    const [titrationVolume, setTitrationVolume] = useState("25");
    const [titrationTitrant, setTitrationTitrant] = useState("0.1");

    const isWeak = strength === "weak-acid" || strength === "weak-base";
    const isSalt = strength === "salt";
    const isBase = strength === "strong-base" || strength === "weak-base";

    const presets = WEAK_PRESETS.filter(
        (entry) => entry.kind === (isBase ? "base" : "acid")
    );

    // An id from the other kind is not in this list; show this list's first entry.
    const preset = presets.find((entry) => entry.id === presetId) ?? presets[0];
    const selectedId = presetId === CUSTOM ? CUSTOM : preset.id;
    // Blank or unreadable custom text reads as NaN, which the solver refuses.
    const constant =
        selectedId === CUSTOM
            ? (readNumber(constantText) ?? Number.NaN)
            : preset.constant;

    const salt = SALT_PRESETS.find((entry) => entry.id === saltId) ?? SALT_PRESETS[0];

    // A typed custom constant belongs to one kind only: a Ka must not become a
    // Kb when the solution type changes.
    const changeStrength = (next: Strength) => {
        if (next === strength) return;

        setStrength(next);

        if (presetId === CUSTOM) {
            setPresetId("");
            setConstantText("");
        }
    };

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
    // Blank text reads as null too, so it stays quiet.
    const typedConcentration = readNumber(concentration);
    // Typed text that is not a number gets its own message.
    const concentrationBad =
        !useMass && concentration.trim() !== "" && typedConcentration === null;
    const concentrationValue = useMass ? weighedMolarity : typedConcentration;

    // An empty custom constant is not an error; wait for the user to type one.
    const customBlank = selectedId === CUSTOM && constantText.trim() === "";
    const conversion = convert(given, value);
    const solution = customBlank
        ? { result: null, error: "" }
        : solve(strength, salt, constant, concentrationValue);
    const solutionError = concentrationBad
        ? "Enter a number for the concentration."
        : solution.error;

    // Only a weak acid or base has a curve worth drawing.
    const titrationMode: TitrationMode | null =
        concentrationValue === null || customBlank
            ? null
            : strength === "weak-acid"
              ? {
                    kind: "acid",
                    constants:
                        selectedId === CUSTOM
                            ? [constant]
                            : [constant, ...(preset.extraConstants ?? [])],
                    concentration: concentrationValue,
                }
              : strength === "weak-base"
                ? {
                      kind: "base",
                      kb: constant,
                      concentration: concentrationValue,
                  }
                : null;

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

                <div
                    role="tablist"
                    className="grid grid-cols-2 gap-2 mb-6 border-b border-gray-800 pb-3"
                >
                    {TABS.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            id={`acid-base-tab-${id}`}
                            aria-selected={tab === id}
                            aria-controls={`acid-base-panel-${id}`}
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
                    <div
                        role="tabpanel"
                        id="acid-base-panel-convert"
                        aria-labelledby="acid-base-tab-convert"
                        className="space-y-4"
                    >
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
                            <div
                                role="alert"
                                className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                            >
                                {conversion.error}
                            </div>
                        )}

                        {conversion.state && (
                            <ResultPanel state={conversion.state} />
                        )}
                    </div>
                )}

                {tab === "solution" && (
                    <div
                        role="tabpanel"
                        id="acid-base-panel-solution"
                        aria-labelledby="acid-base-tab-solution"
                        className="space-y-4"
                    >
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
                                    changeStrength(e.target.value as Strength)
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
                                            {isBase
                                                ? "Kb"
                                                : preset.extraConstants?.length
                                                  ? "Ka₁"
                                                  : "Ka"}{" "}
                                            ={" "}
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

                        {(weighed?.error || solutionError) && (
                            <div
                                role="alert"
                                className="px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                            >
                                {weighed?.error || solutionError}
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
                        {solution.result && titrationMode && (
                            <TitrationSection
                                mode={titrationMode}
                                volumeText={titrationVolume}
                                titrant={titrationTitrant}
                                onVolumeChange={setTitrationVolume}
                                onTitrantChange={setTitrationTitrant}
                            />
                        )}
                        {solution.result &&
                            (strength === "strong-acid" ||
                                strength === "strong-base") && (
                                <p className="text-xs text-gray-500 px-1">
                                    A strong acid or strong base has no buffer
                                    region, so no titration curve is shown.
                                </p>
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
