// Scientific expression engine: recursive-descent parser, no eval().
export type AngleMode = "deg" | "rad" | "grad";

export class CalcError extends Error {}

export interface EvalContext {
  angleMode: AngleMode;
  ans: number;
}

type Token =
  | { t: "num"; v: number }
  | { t: "id"; v: string }
  | { t: "op"; v: string };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
};

function tokenize(src: string): Token[] {
  const s = src
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–]/g, "-")
    .replace(/π/g, " pi ")
    .replace(/√/g, " sqrt ");
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) throw new CalcError("Bad number");
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      const m = /^[a-zA-Z_][a-zA-Z_0-9]*/.exec(s.slice(i))!;
      out.push({ t: "id", v: m[0].toLowerCase() });
      i += m[0].length;
      continue;
    }
    if ("+-*/^()!%,".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new CalcError(`Unexpected character '${c}'`);
  }
  return out;
}

function check(x: number): number {
  if (Number.isNaN(x)) throw new CalcError("Math error");
  if (!Number.isFinite(x)) throw new CalcError("Overflow");
  return x;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) throw new CalcError("Factorial needs a non-negative integer");
  if (n > 170) throw new CalcError("Overflow");
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

function ncr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n)
    throw new CalcError("nCr needs integers with 0 ≤ r ≤ n");
  const k = Math.min(r, n - r);
  let res = 1;
  for (let j = 1; j <= k; j++) res = (res * (n - k + j)) / j;
  return Math.round(res);
}

function npr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n)
    throw new CalcError("nPr needs integers with 0 ≤ r ≤ n");
  let res = 1;
  for (let j = 0; j < r; j++) res *= n - j;
  return res;
}

const QUARTER: Record<AngleMode, number> = { deg: 90, grad: 100, rad: Math.PI / 2 };
const TO_RAD: Record<AngleMode, number> = { deg: Math.PI / 180, grad: Math.PI / 200, rad: 1 };

// Exact values at multiples of a quarter turn (avoids sin(180°) = 1.2e-16).
function trig(kind: "sin" | "cos" | "tan", x: number, mode: AngleMode): number {
  const q = x / QUARTER[mode];
  const rq = Math.round(q);
  const rad = x * TO_RAD[mode];
  const snap = rq !== 0 && Math.abs(q - rq) < 1e-12;
  if (snap) {
    const k = ((rq % 4) + 4) % 4;
    const sin = [0, 1, 0, -1][k];
    const cos = [1, 0, -1, 0][k];
    if (kind === "sin") return sin;
    if (kind === "cos") return cos;
    if (cos === 0) throw new CalcError("tan undefined here");
    return sin / cos;
  }
  if (kind === "sin") return Math.sin(rad);
  if (kind === "cos") return Math.cos(rad);
  const c = Math.cos(rad);
  if (Math.abs(c) < 1e-15) throw new CalcError("tan undefined here");
  return Math.tan(rad);
}

const FROM_RAD: Record<AngleMode, number> = { deg: 180 / Math.PI, grad: 200 / Math.PI, rad: 1 };

type Fn = { min: number; max: number; f: (a: number[], ctx: EvalContext) => number };
const FUNCS: Record<string, Fn> = {
  sin: { min: 1, max: 1, f: ([x], c) => trig("sin", x, c.angleMode) },
  cos: { min: 1, max: 1, f: ([x], c) => trig("cos", x, c.angleMode) },
  tan: { min: 1, max: 1, f: ([x], c) => trig("tan", x, c.angleMode) },
  asin: {
    min: 1,
    max: 1,
    f: ([x], c) => {
      if (x < -1 || x > 1) throw new CalcError("asin needs -1 ≤ x ≤ 1");
      return Math.asin(x) * FROM_RAD[c.angleMode];
    },
  },
  acos: {
    min: 1,
    max: 1,
    f: ([x], c) => {
      if (x < -1 || x > 1) throw new CalcError("acos needs -1 ≤ x ≤ 1");
      return Math.acos(x) * FROM_RAD[c.angleMode];
    },
  },
  atan: { min: 1, max: 1, f: ([x], c) => Math.atan(x) * FROM_RAD[c.angleMode] },
  sinh: { min: 1, max: 1, f: ([x]) => Math.sinh(x) },
  cosh: { min: 1, max: 1, f: ([x]) => Math.cosh(x) },
  tanh: { min: 1, max: 1, f: ([x]) => Math.tanh(x) },
  asinh: { min: 1, max: 1, f: ([x]) => Math.asinh(x) },
  acosh: {
    min: 1,
    max: 1,
    f: ([x]) => {
      if (x < 1) throw new CalcError("acosh needs x ≥ 1");
      return Math.acosh(x);
    },
  },
  atanh: {
    min: 1,
    max: 1,
    f: ([x]) => {
      if (x <= -1 || x >= 1) throw new CalcError("atanh needs -1 < x < 1");
      return Math.atanh(x);
    },
  },
  ln: {
    min: 1,
    max: 1,
    f: ([x]) => {
      if (x <= 0) throw new CalcError("ln needs x > 0");
      return Math.log(x);
    },
  },
  log: {
    min: 1,
    max: 2,
    f: ([x, b]) => {
      if (x <= 0) throw new CalcError("log needs x > 0");
      if (b === undefined) return Math.log10(x);
      if (b <= 0 || b === 1) throw new CalcError("log base must be > 0 and ≠ 1");
      return Math.log(x) / Math.log(b);
    },
  },
  log2: {
    min: 1,
    max: 1,
    f: ([x]) => {
      if (x <= 0) throw new CalcError("log2 needs x > 0");
      return Math.log2(x);
    },
  },
  sqrt: {
    min: 1,
    max: 1,
    f: ([x]) => {
      if (x < 0) throw new CalcError("sqrt of a negative number");
      return Math.sqrt(x);
    },
  },
  cbrt: { min: 1, max: 1, f: ([x]) => Math.cbrt(x) },
  root: {
    min: 2,
    max: 2,
    f: ([x, n]) => {
      if (n === 0) throw new CalcError("root index cannot be 0");
      if (x < 0) {
        if (Number.isInteger(n) && Math.abs(n) % 2 === 1) return -Math.pow(-x, 1 / n);
        throw new CalcError("even root of a negative number");
      }
      return Math.pow(x, 1 / n);
    },
  },
  abs: { min: 1, max: 1, f: ([x]) => Math.abs(x) },
  exp: { min: 1, max: 1, f: ([x]) => Math.exp(x) },
  floor: { min: 1, max: 1, f: ([x]) => Math.floor(x) },
  ceil: { min: 1, max: 1, f: ([x]) => Math.ceil(x) },
  round: { min: 1, max: 1, f: ([x]) => Math.round(x) },
  fact: { min: 1, max: 1, f: ([x]) => factorial(x) },
  ncr: { min: 2, max: 2, f: ([n, r]) => ncr(n, r) },
  npr: { min: 2, max: 2, f: ([n, r]) => npr(n, r) },
  mod: {
    min: 2,
    max: 2,
    f: ([a, b]) => {
      if (b === 0) throw new CalcError("Division by zero");
      return ((a % b) + b) % b;
    },
  },
  deg2rad: { min: 1, max: 1, f: ([x]) => (x * Math.PI) / 180 },
  rad2deg: { min: 1, max: 1, f: ([x]) => (x * 180) / Math.PI },
};

export const FUNCTION_NAMES = Object.keys(FUNCS);

class Parser {
  private p = 0;
  constructor(
    private toks: Token[],
    private ctx: EvalContext,
  ) {}

  parse(): number {
    if (this.toks.length === 0) throw new CalcError("Empty expression");
    const v = this.expr();
    if (this.p < this.toks.length) throw new CalcError("Unexpected token");
    return v;
  }

  private peek(): Token | undefined {
    return this.toks[this.p];
  }
  private isOp(v: string): boolean {
    const t = this.peek();
    return !!t && t.t === "op" && t.v === v;
  }

  private expr(): number {
    let v = this.term();
    for (;;) {
      if (this.isOp("+")) {
        this.p++;
        v = check(v + this.term());
      } else if (this.isOp("-")) {
        this.p++;
        v = check(v - this.term());
      } else return v;
    }
  }

  private term(): number {
    let v = this.unary();
    for (;;) {
      if (this.isOp("*")) {
        this.p++;
        v = check(v * this.unary());
      } else if (this.isOp("/")) {
        this.p++;
        const d = this.unary();
        if (d === 0) throw new CalcError("Division by zero");
        v = check(v / d);
      } else {
        const t = this.peek();
        // implicit multiplication: 2pi, 3(4), (1)(2), 2sin(30)
        if (t && ((t.t === "op" && t.v === "(") || t.t === "id")) {
          v = check(v * this.unary());
        } else return v;
      }
    }
  }

  private unary(): number {
    if (this.isOp("-")) {
      this.p++;
      return -this.unary();
    }
    if (this.isOp("+")) {
      this.p++;
      return this.unary();
    }
    return this.power();
  }

  private power(): number {
    const base = this.postfix();
    if (this.isOp("^")) {
      this.p++;
      const ex = this.unary(); // right-associative, allows 2^-3
      if (base === 0 && ex < 0) throw new CalcError("Division by zero");
      return check(Math.pow(base, ex));
    }
    return base;
  }

  private postfix(): number {
    let v = this.primary();
    for (;;) {
      if (this.isOp("!")) {
        this.p++;
        v = factorial(v);
      } else if (this.isOp("%")) {
        this.p++;
        v = v / 100;
      } else return v;
    }
  }

  private primary(): number {
    const t = this.peek();
    if (!t) throw new CalcError("Unexpected end of expression");
    if (t.t === "num") {
      this.p++;
      return t.v;
    }
    if (t.t === "op" && t.v === "(") {
      this.p++;
      const v = this.expr();
      if (!this.isOp(")")) throw new CalcError("Missing )");
      this.p++;
      return v;
    }
    if (t.t === "id") {
      this.p++;
      const fn = FUNCS[t.v];
      if (fn) {
        if (!this.isOp("(")) throw new CalcError(`${t.v} needs parentheses, e.g. ${t.v}(…)`);
        this.p++;
        const args: number[] = [this.expr()];
        while (this.isOp(",")) {
          this.p++;
          args.push(this.expr());
        }
        if (!this.isOp(")")) throw new CalcError("Missing )");
        this.p++;
        if (args.length < fn.min || args.length > fn.max)
          throw new CalcError(`${t.v} takes ${fn.min === fn.max ? fn.min : `${fn.min}-${fn.max}`} argument(s)`);
        return check(fn.f(args, this.ctx));
      }
      if (t.v === "ans") return this.ctx.ans;
      if (t.v in CONSTANTS) return CONSTANTS[t.v];
      throw new CalcError(`Unknown name '${t.v}'`);
    }
    throw new CalcError(`Unexpected '${t.v}'`);
  }
}

export function evaluate(expression: string, ctx: Partial<EvalContext> = {}): number {
  const full: EvalContext = { angleMode: ctx.angleMode ?? "deg", ans: ctx.ans ?? 0 };
  return new Parser(tokenize(expression), full).parse();
}

/** Round away floating-point noise (12 significant digits) and format for display. */
export function formatNumber(x: number): string {
  if (x === 0) return "0";
  const r = Number(x.toPrecision(12));
  const a = Math.abs(r);
  if (a >= 1e12 || a < 1e-9) {
    return r.toExponential().replace("e+", "e");
  }
  return String(r);
}

export function evaluateToString(expression: string, ctx: Partial<EvalContext> = {}): string {
  return formatNumber(evaluate(expression, ctx));
}
