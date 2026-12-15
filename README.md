# Chemora 🧪

A chemistry toolkit for students. Ten tools solve common problems in one place, with the working shown, so a result can be checked and not only copied.

**Full documentation: [client/README.md](client/README.md)** — every tool, the deliberate limits, the tech stack and the scripts.

## Tools at a glance

Reaction balancer · Stoichiometry · Molar mass · Percent composition · Acid–base and titration · Buffer · Solution Lab · Gas laws · Periodic table · Unit converter

## Quick start

```bash
cd client
npm install
npm run dev
```

Then open http://127.0.0.1:5173.

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Vitest for the maths.

## Layout

The app lives in `client/`. The maths lives in `client/src/utils`, as plain functions with a `.test.ts` beside each one.
