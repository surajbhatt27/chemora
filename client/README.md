# Chemora 🧪

Chemora is a chemistry toolkit for students. It solves common problems in one place, with the working shown, so a result can be checked and not only copied.

The maths lives in plain TypeScript functions under `src/utils`, separate from the screens. Each function takes numbers and returns numbers or a ready-to-show error message, and each has unit tests.

## Tools

| Page | What it does |
| --- | --- |
| `/balance` | Balances an equation by solving the element matrix, and gives the smallest whole-number coefficients. |
| `/stoichiometry` | Takes one or more known amounts in g, mol, mL (with density) or mol/L (with volume) and returns moles and mass for every species, the limiting reagent, what is left over, and percent yield. |
| `/molar-mass` | Molar mass of a typed formula, with groups, nested brackets, multi-digit counts and repeated elements. Shows the mass each element contributes. |
| `/composition` | Mass percent of each element in a formula, and the empirical formula — both from a formula and from typed mass percentages. |
| `/acid-base` | Converts between pH, pOH, [H⁺] and [OH⁻]; solves strong and weak acid and base solutions, and salts (hydrolysis); draws the titration curve with equivalence points, indicator bands and the closest indicator. |
| `/buffer` | Henderson–Hasselbalch pH for a weak acid buffer, the pKa ± 1 range where it holds, van Slyke capacity in mol/L per pH unit, and the strong acid or base needed to move the pH by one unit. |
| `/solution` | Mass of solid to weigh for a target concentration and volume, and the stock volume and water for a dilution (C₁V₁ = C₂V₂). |
| `/gas-laws` | Ideal gas law PV = nRT for whichever of pressure, volume, amount or temperature you leave empty, and the combined gas law P₁V₁/T₁ = P₂V₂/T₂ for a change in the same gas. |
| `/periodic-table` | All 118 elements, searchable by name or symbol, with the details for the chosen element. |
| `/unit-converter` | Formula ↔ moles ↔ grams ↔ litres of gas, molarity ↔ moles ↔ volume, plus temperature (C, F, K) and pressure (atm, mmHg, kPa, torr). |
| `/` | Home page, with a card for each tool. |

## Limits

These are deliberate refusals, each with a message on screen, not silent guesses:

- **Hydrates and state labels** — `CuSO4·5H2O` and `H2O(s)` are refused; enter the anhydrous formula. A dot or a state label can change the meaning, so Chemora does not strip it.
- **Ambiguous formulas** — input that can be read two ways (e.g. `caco3`) is refused instead of guessed. Match the capitalization: `CaCO3`.
- **One arrow** — the balancer takes one arrow (`->`, `=`, `→`). A species on both sides is named in the error rather than balanced around.
- **Ideal solutions at 25 °C** — acid, base, buffer and titration results use concentrations, not activities, and Kw = 1.0 × 10⁻¹⁴. Litres in the converter use the molar volume at STP, 22.414 L/mol.

## Tech stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- React Router 7
- Vitest for the maths

## Getting started

```bash
cd client
npm install
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 5173. |
| `npm test` | Run the Vitest suite (`npx vitest run` for the same). |
| `npm run lint` | Lint with ESLint. |
| `npm run build` | Type-check and build the production bundle into `dist`. |
| `npm run preview` | Serve the built bundle. |

## Layout

```
client/src
  pages/        one page per tool, wired up in App.tsx
  components/   the screen for each tool, grouped by tool
  utils/        the maths: pure functions plus a .test.ts beside each
  data/         atomic masses and the 118-element table
```
