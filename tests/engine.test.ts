import { describe, expect, it } from "vitest";
import { CalcError, evaluate, evaluateToString, formatNumber } from "../src/engine/evaluate";

const ev = (s: string, mode: "deg" | "rad" | "grad" = "deg", ans = 0) =>
  evaluateToString(s, { angleMode: mode, ans });

describe("arithmetic and precedence", () => {
  it("basic ops", () => {
    expect(ev("2+3*4")).toBe("14");
    expect(ev("(2+3)*4")).toBe("20");
    expect(ev("10/4")).toBe("2.5");
    expect(ev("0.1+0.2")).toBe("0.3");
    expect(ev("7-10")).toBe("-3");
  });
  it("power is right-associative and binds tighter than unary minus", () => {
    expect(ev("2^3^2")).toBe("512");
    expect(ev("-2^2")).toBe("-4");
    expect(ev("2^-2")).toBe("0.25");
    expect(ev("(-2)^2")).toBe("4");
  });
  it("postfix factorial and percent", () => {
    expect(ev("5!")).toBe("120");
    expect(ev("0!")).toBe("1");
    expect(ev("50%")).toBe("0.5");
    expect(ev("200*15%")).toBe("30");
  });
  it("unicode operators and pi symbol", () => {
    expect(ev("6×7")).toBe("42");
    expect(ev("8÷2")).toBe("4");
    expect(ev("9−4")).toBe("5");
    expect(ev("2π")).toBe("6.28318530718");
    expect(ev("√(16)")).toBe("4");
  });
  it("scientific notation and implicit multiplication", () => {
    expect(ev("1.5e3")).toBe("1500");
    expect(ev("2e-3")).toBe("0.002");
    expect(ev("2(3+1)")).toBe("8");
    expect(ev("(1+1)(2+2)")).toBe("8");
    expect(ev("2pi")).toBe("6.28318530718");
    expect(ev("3sin(90)")).toBe("3");
  });
  it("ans", () => {
    expect(ev("ans*2", "deg", 21)).toBe("42");
  });
});

describe("angle modes", () => {
  it("degrees exact at quarter turns", () => {
    expect(ev("sin(30)")).toBe("0.5");
    expect(ev("sin(180)")).toBe("0");
    expect(ev("cos(90)")).toBe("0");
    expect(ev("cos(180)")).toBe("-1");
    expect(ev("sin(270)")).toBe("-1");
    expect(ev("tan(45)")).toBe("1");
    expect(ev("sin(-90)")).toBe("-1");
    expect(ev("cos(60)")).toBe("0.5");
    expect(ev("sin(3600)")).toBe("0");
  });
  it("radians", () => {
    expect(ev("sin(pi)", "rad")).toBe("0");
    expect(ev("cos(pi)", "rad")).toBe("-1");
    expect(ev("sin(pi/2)", "rad")).toBe("1");
    expect(ev("sin(1)", "rad")).toBe("0.841470984808");
    expect(ev("tan(pi/4)", "rad")).toBe("1");
  });
  it("gradians", () => {
    expect(ev("sin(100)", "grad")).toBe("1");
    expect(ev("cos(200)", "grad")).toBe("-1");
    expect(ev("tan(50)", "grad")).toBe("1");
  });
  it("inverse trig returns the active unit", () => {
    expect(ev("asin(0.5)")).toBe("30");
    expect(ev("acos(0)")).toBe("90");
    expect(ev("atan(1)")).toBe("45");
    expect(ev("atan(1)", "rad")).toBe("0.785398163397");
    expect(ev("atan(1)", "grad")).toBe("50");
  });
  it("tan at 90 degrees is an error", () => {
    expect(() => evaluate("tan(90)")).toThrow(CalcError);
    expect(() => evaluate("tan(270)")).toThrow(CalcError);
  });
  it("tiny angles are not snapped to zero", () => {
    expect(evaluate("sin(1e-13)", { angleMode: "rad" })).toBeCloseTo(1e-13, 20);
  });
});

describe("functions", () => {
  it("logs and exp", () => {
    expect(ev("ln(e)")).toBe("1");
    expect(ev("log(1000)")).toBe("3");
    expect(ev("log(8,2)")).toBe("3");
    expect(ev("log2(1024)")).toBe("10");
    expect(ev("exp(0)")).toBe("1");
  });
  it("roots and abs and rounding", () => {
    expect(ev("sqrt(144)")).toBe("12");
    expect(ev("cbrt(-27)")).toBe("-3");
    expect(ev("root(32,5)")).toBe("2");
    expect(ev("root(-8,3)")).toBe("-2");
    expect(ev("abs(-4.5)")).toBe("4.5");
    expect(ev("floor(2.7)")).toBe("2");
    expect(ev("ceil(2.1)")).toBe("3");
    expect(ev("round(2.5)")).toBe("3");
  });
  it("combinatorics and mod", () => {
    expect(ev("nCr(5,2)")).toBe("10");
    expect(ev("nPr(5,2)")).toBe("20");
    expect(ev("nCr(52,5)")).toBe("2598960");
    expect(ev("mod(10,3)")).toBe("1");
    expect(ev("mod(-1,5)")).toBe("4");
    expect(ev("fact(6)")).toBe("720");
  });
  it("hyperbolic", () => {
    expect(ev("sinh(0)")).toBe("0");
    expect(ev("cosh(0)")).toBe("1");
    expect(ev("tanh(0)")).toBe("0");
    expect(ev("asinh(0)")).toBe("0");
    expect(ev("acosh(1)")).toBe("0");
    expect(ev("atanh(0)")).toBe("0");
  });
});

describe("errors", () => {
  const bad = [
    "1/0",
    "sqrt(-1)",
    "ln(0)",
    "ln(-2)",
    "log(0)",
    "asin(2)",
    "acos(-2)",
    "(-1)!",
    "2.5!",
    "171!",
    "2+",
    "(2+3",
    "2+3)",
    "foo(2)",
    "x+1",
    "sin 30",
    "",
    "2 $ 3",
    "0^-1",
    "(-8)^(1/3)",
    "10^400",
    "nCr(3,5)",
    "mod(5,0)",
    "sin(1,2)",
    "root(-4,2)",
  ];
  for (const s of bad) {
    it(`rejects "${s}"`, () => {
      expect(() => evaluate(s)).toThrow(CalcError);
    });
  }
});

describe("formatNumber", () => {
  it("cleans float noise and uses exponent for extremes", () => {
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatNumber(30.000000000000004)).toBe("30");
    expect(formatNumber(1.5e15)).toBe("1.5e15");
    expect(formatNumber(2.5e-12)).toBe("2.5e-12");
    expect(formatNumber(-1234.5)).toBe("-1234.5");
    expect(formatNumber(0)).toBe("0");
  });
});
