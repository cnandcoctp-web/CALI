import { describe, expect, it } from "vitest";
import expected from "./expected.json";
import { EQUATIONS, SUBJECTS, equationsFor } from "../src/data";
import { checkAnswer, generateProblem, randomValue, seededRng, showValue } from "../src/practice/practice";

type Expected = Record<string, { inputs: Record<string, number>; answer: number }>;
const exp = expected as Expected;

describe("archive integrity", () => {
  it("has unique ids and covers all five subjects", () => {
    const ids = EQUATIONS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SUBJECTS) expect(equationsFor(s).length).toBeGreaterThanOrEqual(10);
    expect(equationsFor("all").length).toBe(EQUATIONS.length);
  });
  it("every equation has formula text, inputs, and an example covering every input", () => {
    for (const e of EQUATIONS) {
      expect(e.formula.length, e.id).toBeGreaterThan(3);
      expect(e.description.length, e.id).toBeGreaterThan(10);
      expect(e.inputs.length, e.id).toBeGreaterThan(0);
      const keys = e.inputs.map((i) => i.key).sort();
      expect(Object.keys(e.example).sort(), e.id).toEqual(keys);
      expect(new Set(keys).size, e.id).toBe(keys.length);
      for (const i of e.inputs) expect(i.min, `${e.id}.${i.key}`).toBeLessThan(i.max);
    }
  });
});

describe("worked examples match an independent Python implementation", () => {
  it("has an expected value for every equation and vice versa", () => {
    expect(Object.keys(exp).sort()).toEqual(EQUATIONS.map((e) => e.id).sort());
  });
  for (const e of EQUATIONS) {
    it(`${e.id}`, () => {
      const x = exp[e.id];
      expect(x.inputs).toEqual(e.example);
      const got = e.compute(e.example);
      const tol = Math.max(Math.abs(x.answer) * 1e-9, 1e-15);
      expect(Math.abs(got - x.answer)).toBeLessThanOrEqual(tol);
    });
  }
});

describe("domain handling", () => {
  const byId = (id: string) => EQUATIONS.find((e) => e.id === id)!;
  it("returns NaN outside the valid domain", () => {
    expect(byId("math-quadratic").compute({ a: 1, b: 0, c: 1 })).toBeNaN();
    expect(byId("math-heron").compute({ a: 1, b: 2, c: 10 })).toBeNaN();
    expect(byId("math-geo-sum").compute({ a: 1, r: 1, n: 4 })).toBeNaN();
    expect(byId("math-ncr").compute({ n: 3, r: 5 })).toBeNaN();
    expect(byId("phys-snell").compute({ n1: 1.5, theta1: 80, n2: 1 })).toBeNaN();
    expect(byId("phys-lens").compute({ f: 10, u: 10 })).toBeNaN();
    expect(byId("chem-ph").compute({ H: 0 })).toBeNaN();
    expect(byId("bio-q10").compute({ R1: 1, R2: 2, T1: 20, T2: 20 })).toBeNaN();
  });
});

describe("practice generation", () => {
  it("always yields finite answers with inputs inside the declared ranges (500 seeds each)", () => {
    for (const e of EQUATIONS) {
      for (let seed = 1; seed <= 500; seed++) {
        const p = generateProblem(e, seededRng(seed * 7919));
        expect(Number.isFinite(p.answer), `${e.id} seed ${seed}`).toBe(true);
        for (const i of e.inputs) {
          const val = p.values[i.key];
          expect(val, `${e.id}.${i.key}`).toBeGreaterThanOrEqual(i.min);
          expect(val, `${e.id}.${i.key}`).toBeLessThanOrEqual(i.max);
        }
      }
    }
  });
  it("is deterministic for a given seed", () => {
    const e = EQUATIONS[0];
    expect(generateProblem(e, seededRng(42)).values).toEqual(generateProblem(e, seededRng(42)).values);
  });
  it("randomValue respects decimals and bounds", () => {
    const v = { key: "x", symbol: "x", name: "x", unit: "", min: 0.1, max: 0.9, decimals: 2 };
    for (let s = 1; s < 200; s++) {
      const x = randomValue(v, seededRng(s));
      expect(x).toBeGreaterThanOrEqual(0.1);
      expect(x).toBeLessThanOrEqual(0.9);
      expect(Math.abs(x * 100 - Math.round(x * 100))).toBeLessThan(1e-9);
    }
  });
});

describe("answer checking", () => {
  it("accepts exact, rounded (within 1%), and expression answers", () => {
    expect(checkAnswer("12.566", 12.566370614).ok).toBe(true);
    expect(checkAnswer("12.5", 12.566370614).ok).toBe(true);
    expect(checkAnswer("4*pi", 4 * Math.PI).ok).toBe(true);
    expect(checkAnswer("1.0313e-4", 0.00010312609).ok).toBe(true);
    expect(checkAnswer("-89.1", -89.0587).ok).toBe(true);
  });
  it("rejects wrong answers and bad input with a message", () => {
    expect(checkAnswer("13", 12.566370614).ok).toBe(false);
    expect(checkAnswer("-12.566", 12.566370614).ok).toBe(false);
    expect(checkAnswer("", 5).ok).toBe(false);
    expect(checkAnswer("", 5).error).toBeTruthy();
    const bad = checkAnswer("abc", 5);
    expect(bad.ok).toBe(false);
    expect(bad.error).toBeTruthy();
    expect(checkAnswer("0", 0).ok).toBe(true);
    expect(checkAnswer("0.1", 0).ok).toBe(false);
  });
  it("formats values compactly", () => {
    expect(showValue(12.566370614359172)).toBe("12.5664");
    expect(showValue(0.00010312609204)).toBe("0.000103126");
    expect(showValue(89875517873681.77)).toBe("8.98755e13");
  });
});
