interface FormulaInputProps {
    formula: string;
    onFormulaChange: (value: string) => void;
}

export default function FormulaInput({
    formula,
    onFormulaChange,
}: FormulaInputProps) {
    return (
        <div>
            <label
                htmlFor="molar-mass-formula"
                className="block text-xs font-medium text-gray-500 mb-1"
            >
                Chemical formula
            </label>
            <input
                id="molar-mass-formula"
                type="text"
                value={formula}
                onChange={(e) => onFormulaChange(e.target.value)}
                placeholder="e.g., H2O, NaCl, Ca(OH)2"
                autoComplete="off"
                spellCheck={false}
                aria-describedby="molar-mass-hint"
                className="w-full px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors"
            />

            <p id="molar-mass-hint" className="text-xs text-gray-600 mt-3">
                Examples: H2O, CO2, Fe2O3, Ca(OH)2
            </p>
        </div>
    );
}