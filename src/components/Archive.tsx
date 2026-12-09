import { useMemo, useState } from "react";
import { EQUATIONS, SUBJECTS, SUBJECT_LABELS, type Equation, type Subject } from "../data";
import { showValue } from "../practice/practice";

function TryIt({ eq }: { eq: Equation }) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(eq.inputs.map((i) => [i.key, String(eq.example[i.key])])),
  );
  const nums: Record<string, number> = {};
  let valid = true;
  for (const i of eq.inputs) {
    const raw = vals[i.key]?.trim();
    const n = raw === "" || raw === undefined ? NaN : Number(raw);
    if (!Number.isFinite(n)) valid = false;
    nums[i.key] = n;
  }
  const result = valid ? eq.compute(nums) : NaN;
  return (
    <div className="tryit">
      <strong>Try it</strong>
      <div className="grid">
        {eq.inputs.map((i) => (
          <label key={i.key}>
            <span>
              {i.symbol} <span className="muted">{i.unit}</span>
            </span>
            <input
              inputMode="decimal"
              value={vals[i.key] ?? ""}
              onChange={(e) => setVals({ ...vals, [i.key]: e.target.value })}
              aria-label={`${i.name}${i.unit ? ` (${i.unit})` : ""}`}
            />
          </label>
        ))}
      </div>
      <div className="out">
        {eq.output.symbol} ={" "}
        {Number.isFinite(result) ? (
          <b>
            {showValue(result)} {eq.output.unit}
          </b>
        ) : (
          <span className="muted">{valid ? "no valid result for these inputs" : "enter numbers in every box"}</span>
        )}
      </div>
    </div>
  );
}

function Card({ eq }: { eq: Equation }) {
  const example = eq.compute(eq.example);
  return (
    <details className="eq card">
      <summary>
        <span className="name">{eq.name}</span>
        <span className="tag">{eq.topic}</span>
        <span className="formula">{eq.formula}</span>
      </summary>
      <p>{eq.description}</p>
      <table>
        <thead>
          <tr>
            <th>Symbol</th>
            <th>Quantity</th>
            <th>Unit</th>
          </tr>
        </thead>
        <tbody>
          {eq.inputs.map((i) => (
            <tr key={i.key}>
              <td>{i.symbol}</td>
              <td>{i.name}</td>
              <td>{i.unit || "–"}</td>
            </tr>
          ))}
          <tr className="outrow">
            <td>{eq.output.symbol}</td>
            <td>{eq.output.name} (result)</td>
            <td>{eq.output.unit || "–"}</td>
          </tr>
        </tbody>
      </table>
      <p className="example">
        <strong>Worked example: </strong>
        {eq.inputs.map((i) => `${i.symbol} = ${showValue(eq.example[i.key])}${i.unit ? " " + i.unit : ""}`).join(", ")} →{" "}
        <b>
          {eq.output.symbol} = {showValue(example)} {eq.output.unit}
        </b>
      </p>
      {eq.notes && <p className="muted small">{eq.notes}</p>}
      <TryIt eq={eq} />
    </details>
  );
}

export default function Archive() {
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return EQUATIONS.filter(
      (e) =>
        (subject === "all" || e.subject === subject) &&
        (!needle || `${e.name} ${e.topic} ${e.formula} ${e.description}`.toLowerCase().includes(needle)),
    );
  }, [subject, q]);

  return (
    <section>
      <div className="chips" role="group" aria-label="Subject">
        <button className={subject === "all" ? "on" : ""} onClick={() => setSubject("all")}>
          All
        </button>
        {SUBJECTS.map((s) => (
          <button key={s} className={subject === s ? "on" : ""} onClick={() => setSubject(s)}>
            {SUBJECT_LABELS[s]}
          </button>
        ))}
      </div>
      <input className="search" type="search" placeholder="Search equations…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search equations" />
      <p className="muted small">
        {list.length} equation{list.length === 1 ? "" : "s"}
      </p>
      {list.map((e) => (
        <Card key={e.id} eq={e} />
      ))}
      {list.length === 0 && <p className="muted">No equations match.</p>}
    </section>
  );
}
