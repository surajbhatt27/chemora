import { parseEquation, type Equation } from "./parseEquation";
import { getAllElements } from "./getElement";
import { buildEquations } from "./buildEquations";
import { solveMatrix } from "./solveMatrix";

export type BalancedEquation = {
  equation: Equation;
  /** Index-aligned with [...reactants, ...products]. */
  coefficients: number[];
};

/** First formula written on both sides, in product order. */
function repeatedAcrossSides(equation: Equation): string | null {
  const reactants = new Set(equation.reactants.map((compound) => compound.formula));

  for (const compound of equation.products) {
    if (reactants.has(compound.formula)) return compound.formula;
  }

  return null;
}

/**
 * The one route from typed equation to integer coefficients. Shared by the
 * Reaction Balancer and stoichiometry so both agree on what is balanced.
 */
export function balanceEquation(input: string): BalancedEquation {
  const equation = parseEquation(input);
  const elements = getAllElements(equation);

  let coefficients: number[];

  try {
    coefficients = solveMatrix(buildEquations(equation, elements));
  } catch (error) {
    // A species on both sides makes its two columns dependent, which the solver
    // can only report as an unsolvable matrix. Name the real problem instead.
    // The degenerate 1:1 case balances, so it never reaches this branch.
    const repeated = repeatedAcrossSides(equation);

    if (repeated) {
      throw new Error(
        `${repeated} appears on both sides of the equation. Combine or remove it.`
      );
    }

    throw error;
  }

  return { equation, coefficients };
}
