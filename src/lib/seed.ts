import { addDays, addWeeks } from "date-fns";
import { iso, weekStart } from "./analysis";
import type { Allocation, Person, Project } from "./types";

/** Voorbeelddata relatief aan vandaag, zodat de demo altijd actueel oogt. */
export function seedData(today = new Date()) {
  const w = (n: number) => iso(addWeeks(weekStart(today), n));
  const d = (n: number) => iso(addDays(today, n));

  const projects: Project[] = [
    { id: "p1", code: "PRJ001", name: "ERP migratie", description: "Overstap van legacy ERP naar cloud ERP.", owner: "Sanne de Vries", sponsor: "CFO", strategicGoal: "Operational excellence", phase: "uitvoering", priority: 5, startDate: d(-180), endDate: d(120), budget: 850000, actualCost: 640000, progress: 52 },
    { id: "p2", code: "PRJ002", name: "Klantportaal 2.0", description: "Nieuw selfservice portaal voor zakelijke klanten.", owner: "Mark Jansen", sponsor: "CCO", strategicGoal: "Klantbeleving", phase: "uitvoering", priority: 4, startDate: d(-90), endDate: d(90), budget: 320000, actualCost: 150000, progress: 50 },
    { id: "p3", code: "PRJ003", name: "Data platform", description: "Centraal dataplatform voor rapportage en AI.", owner: "Fatima El Amrani", sponsor: "CIO", strategicGoal: "Datagedreven werken", phase: "uitvoering", priority: 4, startDate: d(-120), endDate: d(60), budget: 410000, actualCost: 260000, progress: 48 },
    { id: "p4", code: "PRJ004", name: "Duurzaam wagenpark", description: "Elektrificatie van het leasewagenpark.", owner: "Tom Bakker", sponsor: "COO", strategicGoal: "Duurzaamheid", phase: "initiatie", priority: 3, startDate: d(-20), endDate: d(200), budget: 180000, actualCost: 12000, progress: 8 },
    { id: "p5", code: "PRJ005", name: "Security awareness", description: "Organisatiebrede training en phishing simulaties.", owner: "Lisa Visser", sponsor: "CISO", strategicGoal: "Compliance", phase: "afronding", priority: 3, startDate: d(-200), endDate: d(14), budget: 60000, actualCost: 54000, progress: 92 },
    { id: "p6", code: "PRJ006", name: "Mobiele app buitendienst", description: "App voor monteurs met werkbonnen en planning.", owner: "Mark Jansen", sponsor: "COO", strategicGoal: "Operational excellence", phase: "uitvoering", priority: 4, startDate: d(-60), endDate: d(-5), budget: 140000, actualCost: 155000, progress: 85 },
    { id: "p7", code: "PRJ007", name: "AI klantenservice", description: "Verkenning van een AI assistent voor de klantenservice.", owner: "Fatima El Amrani", sponsor: "CCO", strategicGoal: "Klantbeleving", phase: "idee", priority: 2, startDate: d(30), endDate: d(240), budget: 90000, actualCost: 0, progress: 0 },
    { id: "p8", code: "PRJ008", name: "HR systeem vervanging", description: "Nieuw HR en salarissysteem.", owner: "Sanne de Vries", sponsor: "CHRO", strategicGoal: "Operational excellence", phase: "uitvoering", priority: 3, startDate: d(-30), endDate: d(150), budget: 230000, actualCost: 30000, progress: 15 },
    { id: "p9", code: "PRJ009", name: "Kantoor Utrecht", description: "Inrichting nieuwe vestiging.", owner: "Tom Bakker", sponsor: "COO", strategicGoal: "Groei", phase: "afgerond", priority: 2, startDate: d(-300), endDate: d(-40), budget: 120000, actualCost: 118000, progress: 100 },
  ];

  const people: Person[] = [
    { id: "m1", name: "Sanne de Vries", role: "Projectmanager", team: "PMO", hoursPerWeek: 36 },
    { id: "m2", name: "Mark Jansen", role: "Projectmanager", team: "PMO", hoursPerWeek: 40 },
    { id: "m3", name: "Tom Bakker", role: "Projectmanager", team: "PMO", hoursPerWeek: 32 },
    { id: "m4", name: "Fatima El Amrani", role: "Architect", team: "IT", hoursPerWeek: 36 },
    { id: "m5", name: "Kevin Smit", role: "Developer", team: "IT", hoursPerWeek: 40 },
    { id: "m6", name: "Noor Hendriks", role: "Developer", team: "IT", hoursPerWeek: 40 },
    { id: "m7", name: "Daan Mulder", role: "Developer", team: "IT", hoursPerWeek: 32 },
    { id: "m8", name: "Eva de Groot", role: "Business analist", team: "Business", hoursPerWeek: 36 },
    { id: "m9", name: "Lisa Visser", role: "Business analist", team: "Business", hoursPerWeek: 24 },
    { id: "m10", name: "Ruben Bos", role: "Tester", team: "IT", hoursPerWeek: 36 },
  ];

  let n = 0;
  const a = (personId: string, projectId: string, from: number, to: number, hoursPerWeek: number): Allocation => ({
    id: `a${++n}`,
    personId,
    projectId,
    startDate: w(from),
    endDate: iso(addDays(addWeeks(weekStart(today), to), 4)),
    hoursPerWeek,
  });

  const allocations: Allocation[] = [
    a("m1", "p1", -26, 17, 24), a("m1", "p8", -4, 21, 12),
    a("m2", "p2", -13, 13, 20), a("m2", "p6", -9, 2, 16),
    a("m3", "p4", -3, 28, 16), a("m3", "p9", -43, -6, 20),
    a("m4", "p3", -17, 9, 24), a("m4", "p1", -10, 6, 12), a("m4", "p2", 2, 8, 8),
    a("m5", "p1", -20, 17, 32), a("m5", "p6", -9, 3, 16),
    a("m6", "p2", -13, 13, 32), a("m6", "p3", 1, 9, 8),
    a("m7", "p3", -17, 9, 16),
    a("m8", "p1", -26, 10, 20), a("m8", "p8", -4, 21, 16),
    a("m9", "p5", -28, 2, 12), a("m9", "p2", 3, 12, 12),
    a("m10", "p6", -6, 1, 24), a("m10", "p1", 4, 17, 24), a("m10", "p2", 5, 12, 20),
  ];

  return { projects, people, allocations };
}
