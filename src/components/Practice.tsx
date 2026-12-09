import { useEffect, useState } from "react";
import { equationsFor, SUBJECTS, SUBJECT_LABELS, type Subject } from "../data";
import { checkAnswer, generateProblem, showValue, type Problem } from "../practice/practice";

interface Score {
  correct: number;
  attempted: number;
  streak: number;
  best: number;
}
const EMPTY: Score = { correct: 0, attempted: 0, streak: 0, best: 0 };
const KEY = "scihub.score.v1";

function loadScore(): Score {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const s = JSON.parse(raw) as Partial<Score>;
    return {
      correct: Number(s.correct) || 0,
      attempted: Number(s.attempted) || 0,
      streak: Number(s.streak) || 0,
      best: Number(s.best) || 0,
    };
  } catch {
    return EMPTY;
  }
}
function saveScore(s: Score) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: score lasts for this session only */
  }
}

function newProblem(subject: Subject | "all"): Problem {
  const pool = equationsFor(subject);
  return generateProblem(pool[Math.floor(Math.random() * pool.length)]);
}

export default function Practice() {
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [problem, setProblem] = useState<Problem>(() => newProblem("all"));
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState<Score>(loadScore);

  useEffect(() => saveScore(score), [score]);

  function next(s: Subject | "all" = subject) {
    setProblem(newProblem(s));
    setInput("");
    setFeedback(null);
    setRevealed(false);
    setHint(false);
    setDone(false);
  }

  function record(ok: boolean) {
    setScore((s) => {
      const streak = ok ? s.streak + 1 : 0;
      return { correct: s.correct + (ok ? 1 : 0), attempted: s.attempted + 1, streak, best: Math.max(s.best, streak) };
    });
  }

  function check() {
    if (done) return;
    const r = checkAnswer(input, problem.answer);
    if (r.error) return setFeedback({ ok: false, text: r.error });
    if (r.ok) {
      record(true);
      setDone(true);
      setFeedback({ ok: true, text: `Correct! ${problem.equation.output.symbol} = ${showValue(problem.answer)} ${problem.equation.output.unit}` });
    } else {
      setFeedback({ ok: false, text: "Not quite. Check your units and try again, or reveal the solution." });
    }
  }

  function reveal() {
    if (!done) {
      record(false);
      setDone(true);
    }
    setRevealed(true);
  }

  const eq = problem.equation;
  const pct = score.attempted ? Math.round((score.correct / score.attempted) * 100) : 0;

  return (
    <section className="card practice">
      <div className="chips" role="group" aria-label="Subject">
        <button
          className={subject === "all" ? "on" : ""}
          onClick={() => {
            setSubject("all");
            next("all");
          }}
        >
          All
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s}
            className={subject === s ? "on" : ""}
            onClick={() => {
              setSubject(s);
              next(s);
            }}
          >
            {SUBJECT_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="score">
        <span>
          Score {score.correct}/{score.attempted} ({pct}%)
        </span>
        <span>Streak {score.streak}</span>
        <span>Best {score.best}</span>
        <button
          className="link"
          onClick={() => {
            setScore(EMPTY);
          }}
        >
          Reset
        </button>
      </div>

      <h2>{eq.name}</h2>
      <div className="tag">
        {SUBJECT_LABELS[eq.subject]} · {eq.topic}
      </div>
      <p>Given:</p>
      <ul className="given">
        {eq.inputs.map((i) => (
          <li key={i.key}>
            {i.symbol} ({i.name}) = <b>{showValue(problem.values[i.key])}</b> {i.unit}
          </li>
        ))}
      </ul>
      <p>
        Find <b>{eq.output.symbol}</b> ({eq.output.name}
        {eq.output.unit ? `, in ${eq.output.unit}` : ""}).
      </p>
      {hint && <p className="formula">{eq.formula}</p>}

      <div className="row gap">
        <input
          className="answer"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") check();
          }}
          placeholder="Your answer (numbers or expressions)"
          inputMode="text"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={done}
          aria-label="Your answer"
        />
        <button className="primary" onClick={check} disabled={done}>
          Check
        </button>
      </div>
      {feedback && (
        <p className={feedback.ok ? "ok" : "err"} role="status">
          {feedback.text}
        </p>
      )}
      {revealed && (
        <p className="example">
          <strong>Solution: </strong>
          {eq.formula} → {eq.output.symbol} = <b>{showValue(problem.answer)}</b> {eq.output.unit}
        </p>
      )}
      <div className="row gap">
        <button onClick={() => setHint(true)} disabled={hint}>
          Show formula
        </button>
        <button onClick={reveal} disabled={revealed}>
          Reveal solution
        </button>
        <button className="primary" onClick={() => next()}>
          {done ? "Next problem" : "Skip"}
        </button>
      </div>
      <p className="muted small">Answers within 1% are accepted. You can type expressions such as 9.81*5 or 2*pi*3.</p>
    </section>
  );
}
