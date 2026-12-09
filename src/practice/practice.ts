import { evaluate, formatNumber } from "../engine/evaluate";
import type { Equation, Variable } from "../data/types";

export type Rng = () => number;

export interface Problem {
  equation: Equation;
  values: Record<string, number>;
  answer: number;
}

export const TOLERANCE = 0.01; // 1 % relative, so rounded intermediate values are accepted

export function randomValue(variable: Variable, rng: Rng): number {
  const d = variable.decimals ?? 0;
  const raw = variable.min + rng() * (variable.max - variable.min);
  const f = 10 ** d;
  const rounded = Math.round(raw * f) / f;
  return Math.min(variable.max, Math.max(variable.min, rounded));
}

/** Generates a problem whose answer is finite; retries when inputs fall outside the formula's domain. */
export function generateProblem(equation: Equation, rng: Rng = Math.random): Problem {
  for (let attempt = 0; attempt < 200; attempt++) {
    const values: Record<string, number> = {};
    for (const input of equation.inputs) values[input.key] = randomValue(input, rng);
    const answer = equation.compute(values);
    if (Number.isFinite(answer)) return { equation, values, answer };
  }
  throw new Error(`Could not generate a valid problem for ${equation.id}`);
}

export interface CheckResult {
  ok: boolean;
  parsed?: number;
  error?: string;
}

/** The answer box accepts numbers or expressions (e.g. 3.2e-5, 2*pi*4, 9.81*5). */
export function checkAnswer(input: string, answer: number): CheckResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: "Enter an answer first." };
  let parsed: number;
  try {
    parsed = evaluate(trimmed, { angleMode: "deg" });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not read that answer." };
  }
  const tol = answer === 0 ? 1e-9 : Math.abs(answer) * TOLERANCE;
  return { ok: Math.abs(parsed - answer) <= tol, parsed };
}

export function showValue(x: number): string {
  return formatNumber(Number(x.toPrecision(6)));
}

/** Mulberry32 seeded RNG (used by tests for reproducibility). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
