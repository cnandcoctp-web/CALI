import { useMemo, useRef, useState } from "react";
import { evaluate, formatNumber, type AngleMode } from "../engine/evaluate";

interface HistoryItem {
  expr: string;
  result: string;
  value: number;
}

type Key = { label: string; insert?: string; action?: string; cls?: string };

const FUNC_KEYS: Key[] = [
  { label: "sin", insert: "sin(" }, { label: "cos", insert: "cos(" }, { label: "tan", insert: "tan(" },
  { label: "asin", insert: "asin(" }, { label: "acos", insert: "acos(" }, { label: "atan", insert: "atan(" },
  { label: "sinh", insert: "sinh(" }, { label: "cosh", insert: "cosh(" }, { label: "tanh", insert: "tanh(" },
  { label: "ln", insert: "ln(" }, { label: "log", insert: "log(" }, { label: "log₂", insert: "log2(" },
  { label: "√", insert: "sqrt(" }, { label: "∛", insert: "cbrt(" }, { label: "ʸ√x", insert: "root(" },
  { label: "x²", insert: "^2" }, { label: "xʸ", insert: "^" }, { label: "eˣ", insert: "exp(" },
  { label: "n!", insert: "!" }, { label: "nCr", insert: "nCr(" }, { label: "nPr", insert: "nPr(" },
  { label: "|x|", insert: "abs(" }, { label: "mod", insert: "mod(" }, { label: "1/x", insert: "1/(" },
  { label: "π", insert: "pi" }, { label: "e", insert: "e" }, { label: "Ans", insert: "ans" },
];

const PAD_KEYS: Key[] = [
  { label: "C", action: "clear", cls: "danger" }, { label: "⌫", action: "back", cls: "danger" }, { label: "(", insert: "(" }, { label: ")", insert: ")" },
  { label: "7", insert: "7" }, { label: "8", insert: "8" }, { label: "9", insert: "9" }, { label: "÷", insert: "/", cls: "op" },
  { label: "4", insert: "4" }, { label: "5", insert: "5" }, { label: "6", insert: "6" }, { label: "×", insert: "*", cls: "op" },
  { label: "1", insert: "1" }, { label: "2", insert: "2" }, { label: "3", insert: "3" }, { label: "−", insert: "-", cls: "op" },
  { label: "0", insert: "0" }, { label: ".", insert: "." }, { label: "EXP", insert: "e" }, { label: "+", insert: "+", cls: "op" },
  { label: "%", insert: "%" }, { label: ",", insert: "," }, { label: "±", action: "negate" }, { label: "=", action: "eval", cls: "eq" },
];

const MODES: AngleMode[] = ["deg", "rad", "grad"];

export default function Calculator() {
  const [expr, setExpr] = useState("");
  const [mode, setMode] = useState<AngleMode>("deg");
  const [ans, setAns] = useState(0);
  const [memory, setMemory] = useState(0);
  const [error, setError] = useState("");
  const [shown, setShown] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => {
    if (!expr.trim()) return "";
    try {
      return formatNumber(evaluate(expr, { angleMode: mode, ans }));
    } catch {
      return "";
    }
  }, [expr, mode, ans]);

  function insert(text: string) {
    setError("");
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    const next = expr.slice(0, start) + text + expr.slice(end);
    setExpr(next);
    requestAnimationFrame(() => {
      if (el) {
        el.focus({ preventScroll: true });
        const pos = start + text.length;
        el.setSelectionRange(pos, pos);
      }
    });
  }

  function run() {
    if (!expr.trim()) return;
    try {
      const value = evaluate(expr, { angleMode: mode, ans });
      const result = formatNumber(value);
      setAns(value);
      setShown(result);
      setError("");
      setHistory((h) => [{ expr, result, value }, ...h].slice(0, 50));
    } catch (e) {
      setShown("");
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  function press(k: Key) {
    if (k.insert !== undefined) return insert(k.insert);
    switch (k.action) {
      case "clear":
        setExpr("");
        setShown("");
        setError("");
        break;
      case "back":
        setExpr((s) => s.slice(0, -1));
        break;
      case "negate":
        setExpr((s) => (s.startsWith("-(") && s.endsWith(")") ? s.slice(2, -1) : s ? `-(${s})` : s));
        break;
      case "eval":
        run();
        break;
    }
  }

  function memAction(kind: "MC" | "MR" | "M+" | "M-") {
    if (kind === "MC") return setMemory(0);
    if (kind === "MR") return insert(formatNumber(memory));
    const base = shown && !error ? ans : preview ? Number(preview) : NaN;
    if (!Number.isFinite(base)) return setError("Nothing to store");
    setMemory((m) => m + (kind === "M+" ? base : -base));
  }

  return (
    <section className="calc card">
      <div className="calc-top">
        <div className="seg" role="group" aria-label="Angle mode">
          {MODES.map((m) => (
            <button key={m} className={m === mode ? "on" : ""} onClick={() => setMode(m)}>
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        <span className="muted">{memory !== 0 ? `M = ${formatNumber(memory)}` : ""}</span>
      </div>

      <input
        ref={inputRef}
        className="display"
        value={expr}
        onChange={(e) => {
          setExpr(e.target.value);
          setError("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") run();
        }}
        placeholder="Type or tap an expression"
        aria-label="Expression"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
      />
      <div className="result" aria-live="polite">
        {error ? <span className="err">{error}</span> : shown ? <span>= {shown}</span> : <span className="muted">{preview ? `≈ ${preview}` : " "}</span>}
      </div>

      <div className="mem">
        {(["MC", "MR", "M+", "M-"] as const).map((m) => (
          <button key={m} onClick={() => memAction(m)}>
            {m}
          </button>
        ))}
      </div>

      <div className="keys funcs">
        {FUNC_KEYS.map((k) => (
          <button key={k.label} onClick={() => press(k)}>
            {k.label}
          </button>
        ))}
      </div>
      <div className="keys pad">
        {PAD_KEYS.map((k) => (
          <button key={k.label} className={k.cls ?? ""} onClick={() => press(k)}>
            {k.label}
          </button>
        ))}
      </div>

      {history.length > 0 && (
        <div className="history">
          <div className="row between">
            <strong>History</strong>
            <button className="link" onClick={() => setHistory([])}>
              Clear
            </button>
          </div>
          <ul>
            {history.map((h, i) => (
              <li key={i}>
                <button className="link" onClick={() => setExpr(h.expr)} title="Reuse expression">
                  {h.expr}
                </button>
                <span> = </span>
                <button className="link" onClick={() => insert(h.result)} title="Insert result">
                  {h.result}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="muted small">
        Functions need brackets, e.g. sin(30). Implicit multiplication works (2π, 3(4+1)). Percent: 50% = 0.5. Left-to-right: 1/2π = (1/2)·π.
      </p>
    </section>
  );
}
