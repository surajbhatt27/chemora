import atomicMass from "../../data/atomicMass";


type Row = {
    element: string;
    quantity: number;
};

type Token = {
    el: string;
    count: number;
};

type ParseOptions = {
    // Respect the capitalization the user typed: "Co" is cobalt, "CO" is C + O,
    // and "co" parses to nothing. Parenthesised groups included.
    strictCase?: boolean;
};

const validElements = new Set(Object.keys(atomicMass));

function parseFormulaAll(
    str: string,
    validElements: Set<string>,
    strictCase = false
): Token[][] {
    const results: Token[][] = [];

    function dfs(index: number, path: Token[]) {
        if (results.length > 50) return;

        if (index >= str.length) {
            results.push([...path]);
            return;
        }

        // CASE 1: OPEN BRACKET
        if (str[index] === "(") {
            let depth = 1;
            let j = index + 1;

            while (j < str.length && depth > 0) {
                if (str[j] === "(") depth++;
                else if (str[j] === ")") depth--;
                j++;
            }

            // An unclosed group has no valid reading.
            if (depth !== 0) return;

            const inside = str.slice(index + 1, j - 1);

            // An empty group "()" has no valid reading.
            if (inside === "") return;

            // read multiplier
            let k = j;
            let numStr = "";
            while (k < str.length && /[0-9]/.test(str[k])) {
                numStr += str[k];
                k++;
            }
            const multiplier = numStr ? parseInt(numStr) : 1;

            // A zero subscript "(OH)0" has no valid reading.
            if (multiplier <= 0) return;

            const innerResults = parseFormulaAll(inside, validElements, strictCase);

            if (innerResults.length === 0) return;

            for (const inner of innerResults) {
                const multiplied = inner.map(t => ({
                    el: t.el,
                    count: t.count * multiplier,
                }));

                dfs(k, [...path, ...multiplied]);
            }

            return;
        }

        // helper to read number
        function readNumber(i: number) {
            let numStr = "";
            while (i < str.length && /[0-9]/.test(str[i])) {
                numStr += str[i];
                i++;
            }
            return {
                value: numStr ? parseInt(numStr) : 1,
                nextIndex: i,
            };
        }

        // CASE 2: 1-letter element
        const one = strictCase ? str[index] : str[index].toUpperCase();
        if (validElements.has(one)) {
            const { value, nextIndex } = readNumber(index + 1);

            // A zero subscript "H0" has no valid reading.
            if (value > 0) {
                dfs(nextIndex, [...path, { el: one, count: value }]);
            }
        }

        // CASE 3: 2-letter element
        if (index + 1 < str.length) {
            const two = strictCase
                ? str.slice(index, index + 2)
                : str[index].toUpperCase() + str[index + 1].toLowerCase();

            if (validElements.has(two)) {
                const { value, nextIndex } = readNumber(index + 2);

                // A zero subscript "C0" has no valid reading.
                if (value > 0) {
                    dfs(nextIndex, [...path, { el: two, count: value }]);
                }
            }
        }
    }

    dfs(0, []);
    return results;
}

function tokensToRows(tokens: Token[]): Row[] {
    const map: Record<string, number> = {};

    for (const t of tokens) {
        map[t.el] = (map[t.el] || 0) + t.count;
    }

    return Object.entries(map).map(([element, quantity]) => ({
        element,
        quantity,
    }));
}

function getInterpretations(formula: string, options: ParseOptions = {}) {
    const clean = formula.replace(/\s+/g, "");

    // Empty input has no elements, so it has no reading.
    if (clean === "") return [];

    const tokenSets = parseFormulaAll(clean, validElements, options.strictCase);

    return tokenSets
        .map(tokens => ({
            tokens,
            rows: tokensToRows(tokens),
        }))
        .filter(i =>
            i.rows.every(r => atomicMass[r.element])
        );
}

export {
    getInterpretations
}
