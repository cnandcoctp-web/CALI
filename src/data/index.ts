import { biology } from "./biology";
import { chemistry } from "./chemistry";
import { geography } from "./geography";
import { mathematics } from "./mathematics";
import { physics } from "./physics";
import type { Equation, Subject } from "./types";

export * from "./types";

export const SUBJECTS: Subject[] = ["mathematics", "physics", "chemistry", "biology", "geography"];

export const EQUATIONS: Equation[] = [...mathematics, ...physics, ...chemistry, ...biology, ...geography];

export function equationsFor(subject: Subject | "all"): Equation[] {
  return subject === "all" ? EQUATIONS : EQUATIONS.filter((e) => e.subject === subject);
}
