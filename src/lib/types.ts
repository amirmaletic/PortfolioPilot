export type Phase = "idee" | "initiatie" | "uitvoering" | "afronding" | "afgerond";

export const PHASES: { value: Phase; label: string }[] = [
  { value: "idee", label: "Idee" },
  { value: "initiatie", label: "Initiatie" },
  { value: "uitvoering", label: "Uitvoering" },
  { value: "afronding", label: "Afronding" },
  { value: "afgerond", label: "Afgerond" },
];

export interface Project {
  id: string;
  code: string;
  name: string;
  description: string;
  owner: string;
  sponsor: string;
  strategicGoal: string;
  phase: Phase;
  /** 1 (laag) t/m 5 (hoog) */
  priority: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  budget: number;
  actualCost: number;
  /** Gerapporteerde voortgang 0..100 */
  progress: number;
}

export interface Person {
  id: string;
  name: string;
  role: string;
  team: string;
  hoursPerWeek: number;
}

export interface Allocation {
  id: string;
  personId: string;
  projectId: string;
  startDate: string;
  endDate: string;
  hoursPerWeek: number;
}

export type Health = "groen" | "oranje" | "rood";
