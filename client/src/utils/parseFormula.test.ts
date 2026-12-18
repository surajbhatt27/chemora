import { describe, expect, it } from "vitest";
import { parseFormulaStrict, readFormula } from "./parseFormula";

describe("parseFormulaStrict", () => {
  it("accepts formulas with a single reading", () => {
    expect(parseFormulaStrict("H2O")).toEqual({ H: 2, O: 1 });
    expect(parseFormulaStrict("Ca(OH)2")).toEqual({ Ca: 1, O: 2, H: 2 });
  });

  it("uses capitalization to settle element-vs-elements readings", () => {
    expect(parseFormulaStrict("Co")).toEqual({ Co: 1 });
    expect(parseFormulaStrict("CO")).toEqual({ C: 1, O: 1 });
  });

  it("refuses to guess when the input can be read more than one way", () => {
    expect(() => parseFormulaStrict("co")).toThrow(/Ambiguous formula "co"/);
    expect(() => parseFormulaStrict("co")).toThrow(/Co = cobalt/);
  });

  it("rejects formulas with no valid reading", () => {
    expect(() => parseFormulaStrict("Xx2")).toThrow(/Invalid formula/);
  });

  it("rejects empty input, empty groups and unclosed groups", () => {
    for (const formula of ["", "   ", "()", "H2()", "H2(O", "H2O)"]) {
      expect(() => parseFormulaStrict(formula)).toThrow(/Enter a chemical formula|Invalid formula/);
    }
  });

  it("rejects a zero subscript on an element or a group", () => {
    for (const formula of ["H0", "H2O0", "C0", "(OH)0"]) {
      expect(() => parseFormulaStrict(formula)).toThrow(/Invalid formula/);
    }
  });

  it("points at a state label instead of calling it invalid", () => {
    expect(() => parseFormulaStrict("H2O(l)")).toThrow(
      'State labels aren\'t supported: enter "H2O" instead of "H2O(l)".'
    );
    expect(() => parseFormulaStrict("Ca(OH)2(aq)")).toThrow(
      'State labels aren\'t supported: enter "Ca(OH)2" instead of "Ca(OH)2(aq)".'
    );
  });

  it("does not read a (s) state label as sulfur", () => {
    // Lenient parsing turned "H2O(s)" into H2O plus S (sulfur).
    expect(() => parseFormulaStrict("H2O(s)")).toThrow(
      /State labels aren't supported/
    );
  });

  it("points at a hydrate instead of calling it invalid", () => {
    expect(() => parseFormulaStrict("CuSO4·5H2O")).toThrow(
      /Hydrates aren't supported/
    );
    expect(() => parseFormulaStrict("CuSO4.5H2O")).toThrow(
      /Hydrates aren't supported/
    );
  });
});

describe("readFormula", () => {
  it("keeps only the reading the typed capitalization picks", () => {
    expect(readFormula("CaCO3")).toEqual({
      rows: [
        { element: "Ca", quantity: 1 },
        { element: "C", quantity: 1 },
        { element: "O", quantity: 3 },
      ],
      error: null,
    });
  });

  it("refuses case-ambiguous input instead of ranking a rare element first", () => {
    // Lenient parsing tied Ca + C + O3 against C + Ac + O3 and kept actinium.
    for (const formula of ["caco3", "Caco3", "caCO3"]) {
      const { rows, error } = readFormula(formula);

      expect(rows).toEqual([]);
      expect(error).toMatch(/Ambiguous formula/);
      expect(error).toMatch(/Co = cobalt/);
    }
  });

  it("accepts lowercase input with a single possible reading", () => {
    expect(readFormula("h2o")).toEqual({
      rows: [
        { element: "H", quantity: 2 },
        { element: "O", quantity: 1 },
      ],
      error: null,
    });
  });

  it("reports invalid input", () => {
    expect(readFormula("Xx2")).toEqual({
      rows: [],
      error: 'Invalid formula: "Xx2"',
    });
  });

  it("reports empty input and an empty group as errors", () => {
    expect(readFormula("")).toEqual({
      rows: [],
      error: "Enter a chemical formula.",
    });
    expect(readFormula("()").error).toBe('Invalid formula: "()"');
  });
});
