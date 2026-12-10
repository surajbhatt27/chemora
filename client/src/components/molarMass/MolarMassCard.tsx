import ResultDisplay from "./ResultDisplay";
import FormulaInput from "./FormulaInput";
import ParsedResult from "./ParsedResult";
import CalculateButton from "./CalculateButton";
import { useMolarMass } from "../../hooks/useMolarMass";

export default function MolarMassCard() {
    const {
        formula,
        isCalculating,
        displayResult,
        displayRows,
        finalError,
        setFormula,
        calculateMass,
    } = useMolarMass();

    const canCalculate = !finalError && displayRows.length > 0;

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Molar Mass Calculator
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Enter a chemical formula to calculate its molar mass.
                </p>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (canCalculate) calculateMass();
                    }}
                >
                    <ParsedResult
                        formula={formula}
                        displayRows={displayRows}
                        finalError={finalError}
                    />

                    <FormulaInput
                        formula={formula}
                        onFormulaChange={setFormula}
                    />

                    <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-gray-800">
                        <CalculateButton
                            isCalculating={isCalculating}
                            disabled={!canCalculate}
                        />
                        <ResultDisplay displayResult={displayResult} />
                    </div>
                </form>
            </div>
        </div>
    );
}
