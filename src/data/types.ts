export type Subject = "mathematics" | "physics" | "chemistry" | "biology" | "geography";

export interface Variable {
  /** key used in code and example values */
  key: string;
  /** symbol shown to the user */
  symbol: string;
  name: string;
  unit: string;
  /** practice-mode random range */
  min: number;
  max: number;
  /** decimal places used when generating practice values (default 0) */
  decimals?: number;
}

export interface Equation {
  id: string;
  subject: Subject;
  topic: string;
  name: string;
  /** human-readable formula */
  formula: string;
  description: string;
  inputs: Variable[];
  output: { symbol: string; name: string; unit: string };
  /** returns NaN when the inputs are outside the formula's valid domain */
  compute: (v: Record<string, number>) => number;
  /** worked-example inputs shown in the archive (answer is computed) */
  example: Record<string, number>;
  notes?: string;
}

export const SUBJECT_LABELS: Record<Subject, string> = {
  mathematics: "Mathematics",
  physics: "Physics",
  chemistry: "Chemistry",
  biology: "Biology",
  geography: "Geography",
};

export const v = (
  key: string,
  symbol: string,
  name: string,
  unit: string,
  min: number,
  max: number,
  decimals = 0,
): Variable => ({ key, symbol, name, unit, min, max, decimals });
