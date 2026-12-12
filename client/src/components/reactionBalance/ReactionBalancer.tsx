import { useState } from "react";
import { balanceEquation } from "../../utils/balanceEquation";
import { formatEquation } from "../../utils/formatEquation";

export default function ReactionBalancer() {
    const [input, setInput] = useState("");
    const [result, setResult] = useState("");
    const [error, setError] = useState("");

    const handleBalance = () => {
        setError("");
        setResult("");

        try {
            const { equation, coefficients } = balanceEquation(input);
            setResult(formatEquation(equation, coefficients));
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        }
    };

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="rounded-lg border border-gray-800 bg-black p-6">
                <h1 className="text-xl font-semibold text-white mb-1">
                    Reaction Balancer
                </h1>
                <p className="text-gray-400 text-sm mb-5">
                    Enter an unbalanced chemical equation. Coefficients you type are
                    ignored; the balanced ones are calculated.
                </p>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        handleBalance();
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                >
                    <label htmlFor="balance-equation" className="sr-only">
                        Equation to balance
                    </label>
                    <input
                        id="balance-equation"
                        type="text"
                        placeholder="e.g., 2H2 + O2 → 2H2O"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={error ? true : undefined}
                        className="flex-1 px-3 py-2 rounded-md border border-gray-700 bg-black text-white placeholder:text-gray-500 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 transition-colors"
                    />
                    <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-gray-700 text-white text-sm font-medium hover:bg-gray-600 transition-colors"
                    >
                        Balance
                    </button>
                </form>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 px-3 py-2 rounded-md bg-red-950/50 border border-red-800 text-red-400 text-sm"
                    >
                        {error}
                    </div>
                )}

                {result && (
                    <div className="mt-4 pt-4 border-t border-gray-800">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                            Balanced Equation
                        </p>
                        <p
                            aria-live="polite"
                            className="text-gray-200 font-mono text-sm sm:text-base break-all"
                        >
                            {result}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}