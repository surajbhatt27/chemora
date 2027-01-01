import { useMemo, useState } from "react";
import {
    balanceEquation,
    type BalancedEquation,
} from "../utils/balanceEquation";
import { formatEquation } from "../utils/formatEquation";
import { normaliseNumber, readNumber } from "../utils/readNumber";
import {
    buildStoichiometry,
    type KnownAmount,
    type Side,
    type StoichiometryResult,
} from "../utils/stoichiometry";

export type Unit = "g" | "mol" | "mL" | "mol/L";

export type SpeciesRow = {
    index: number;
    side: Side;
    formula: string;
};

export type AmountDraft = {
    value: string;
    unit: Unit;
    /** The extra number a unit needs (density for mL, volume for mol/L),
     * kept per unit so switching units does not overwrite another field. */
    aux: Partial<Record<Unit, string>>;
};

const DEFAULT_DRAFT: AmountDraft = { value: "", unit: "g", aux: {} };

// Blank means "not given", which NaN carries into the core; Number("") is 0.
// An overflowing number stays Infinity, so the core can refuse it as too large.
function toNumber(text: string | undefined): number {
    const normalised = normaliseNumber(text ?? "");

    return normalised === null ? Number.NaN : Number(normalised);
}

type Parsed = {
    balanced: BalancedEquation | null;
    species: SpeciesRow[];
    formatted: string;
    error: string;
    /** Species identity the drafts belong to; editing the equation retires them. */
    signature: string;
};

const EMPTY: Parsed = {
    balanced: null,
    species: [],
    formatted: "",
    error: "",
    signature: "",
};

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Something went wrong.";
}

const draftKey = (signature: string, index: number) => `${signature}:${index}`;

/** The core's view of one draft, with the extra number its unit needs. */
function toKnownAmount(
    index: number,
    draft: AmountDraft,
    amount: number
): KnownAmount {
    if (draft.unit === "mL") {
        return { index, amount, unit: "mL", density: toNumber(draft.aux.mL) };
    }

    if (draft.unit === "mol/L") {
        return {
            index,
            amount,
            unit: "mol/L",
            volumeL: toNumber(draft.aux["mol/L"]),
        };
    }

    return { index, amount, unit: draft.unit };
}

export function useStoichiometry() {
    const [equation, setEquation] = useState("");
    const [drafts, setDrafts] = useState<Record<string, AmountDraft>>({});

    const parsed = useMemo<Parsed>(() => {
        if (!equation.trim()) return EMPTY;

        try {
            const balanced = balanceEquation(equation);
            const all = [
                ...balanced.equation.reactants,
                ...balanced.equation.products,
            ];
            const reactantCount = balanced.equation.reactants.length;

            return {
                balanced,
                species: all.map((compound, index) => ({
                    index,
                    side: index < reactantCount ? "reactant" : "product",
                    formula: compound.formula,
                })),
                formatted: formatEquation(
                    balanced.equation,
                    balanced.coefficients
                ),
                error: "",
                signature: all.map((compound) => compound.formula).join("|"),
            };
        } catch (error) {
            return { ...EMPTY, error: errorMessage(error) };
        }
    }, [equation]);

    // Keying by signature means amounts typed for one equation never attach
    // themselves to a different species after the equation is edited.
    const amountFor = (index: number): AmountDraft =>
        drafts[draftKey(parsed.signature, index)] ?? DEFAULT_DRAFT;

    const updateDraft = (index: number, patch: Partial<AmountDraft>) =>
        setDrafts((current) => {
            const key = draftKey(parsed.signature, index);

            return {
                ...current,
                [key]: { ...(current[key] ?? DEFAULT_DRAFT), ...patch },
            };
        });

    const setAmount = (index: number, value: string) =>
        updateDraft(index, { value });

    const setUnit = (index: number, unit: Unit) => updateDraft(index, { unit });

    const setAux = (index: number, value: string) =>
        setDrafts((current) => {
            const key = draftKey(parsed.signature, index);
            const draft = current[key] ?? DEFAULT_DRAFT;

            return {
                ...current,
                [key]: {
                    ...draft,
                    aux: { ...draft.aux, [draft.unit]: value },
                },
            };
        });

    const calculation = useMemo<{
        result: StoichiometryResult | null;
        error: string;
    }>(() => {
        if (!parsed.balanced) return { result: null, error: "" };

        // Blank means "not provided"; a typed zero is dropped by the core.
        const typed = parsed.species.flatMap((row) => {
            const draft = drafts[draftKey(parsed.signature, row.index)];

            if (!draft || draft.value.trim() === "") return [];

            return [
                { row, draft, amount: readNumber(draft.value) },
            ];
        });

        // Typed text that is not a number gets its own message.
        const bad = typed.find((entry) => entry.amount === null);

        if (bad) {
            return {
                result: null,
                error: `Enter the amount for ${bad.row.formula} as a number.`,
            };
        }

        const known: KnownAmount[] = typed.map(({ row, draft, amount }) =>
            // The check above guarantees a number; 0 is dropped by the core.
            toKnownAmount(row.index, draft, amount ?? 0)
        );

        // An untouched form is not an error; the card renders a prompt instead.
        if (known.length === 0) return { result: null, error: "" };

        try {
            return {
                result: buildStoichiometry(parsed.balanced, known),
                error: "",
            };
        } catch (error) {
            return { result: null, error: errorMessage(error) };
        }
    }, [parsed, drafts]);

    const prompt =
        parsed.balanced && !calculation.result && !calculation.error
            ? "Enter an amount for at least one species."
            : "";

    return {
        equation,
        setEquation,

        species: parsed.species,
        formatted: parsed.formatted,
        equationError: parsed.error,

        result: calculation.result,
        amountError: calculation.error,
        prompt,

        amountFor,
        setAmount,
        setUnit,
        setAux,
    };
}
