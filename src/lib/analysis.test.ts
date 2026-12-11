import { describe, expect, it } from "vitest";
import { buildSignals, capacityMatrix, hoursInWeek, projectHealth, roleBalance, timeProgress, weekRange } from "./analysis";
import { seedData } from "./seed";
import type { Allocation, Person, Project } from "./types";

const today = new Date("2026-06-15T12:00:00"); // maandag
const base: Project = {
  id: "x", code: "T1", name: "Test", description: "", owner: "", sponsor: "", strategicGoal: "",
  phase: "uitvoering", priority: 3, startDate: "2026-01-01", endDate: "2026-12-31",
  budget: 100000, actualCost: 0, progress: 0,
};

describe("projectHealth", () => {
  it("is groen als kosten en planning in lijn zijn met voortgang", () => {
    const tp = timeProgress(base, today);
    const p = { ...base, progress: Math.round(tp * 100), actualCost: tp * 100000 };
    expect(projectHealth(p, today).status).toBe("groen");
  });
  it("is rood bij budgetoverschrijding", () => {
    const h = projectHealth({ ...base, progress: 50, actualCost: 120000 }, today);
    expect(h.status).toBe("rood");
    expect(h.reasons[0]).toMatch(/Budget overschreden/);
  });
  it("is oranje als planning licht achterloopt", () => {
    const tp = timeProgress(base, today);
    const p = { ...base, progress: Math.round((tp - 0.15) * 100), actualCost: (tp - 0.15) * 100000 };
    expect(projectHealth(p, today).status).toBe("oranje");
  });
  it("is rood als einddatum verstreken is", () => {
    expect(projectHealth({ ...base, endDate: "2026-06-01", progress: 90, actualCost: 80000 }, today).status).toBe("rood");
  });
  it("negeert afgeronde projecten", () => {
    expect(projectHealth({ ...base, phase: "afgerond", actualCost: 999999 }, today).status).toBe("groen");
  });
});

describe("capaciteit", () => {
  const people: Person[] = [
    { id: "a", name: "A", role: "Dev", team: "", hoursPerWeek: 40 },
    { id: "b", name: "B", role: "Dev", team: "", hoursPerWeek: 40 },
  ];
  const allocs: Allocation[] = [
    { id: "1", personId: "a", projectId: "x", startDate: "2026-06-15", endDate: "2026-07-31", hoursPerWeek: 32 },
    { id: "2", personId: "a", projectId: "y", startDate: "2026-06-15", endDate: "2026-06-26", hoursPerWeek: 20 },
  ];

  it("telt uren per week en rekent gedeeltelijke weken naar rato", () => {
    const [w1] = weekRange(today, 1);
    expect(hoursInWeek(allocs, w1)).toBe(52);
    const partial: Allocation = { ...allocs[0], startDate: "2026-06-17" }; // wo t/m vr = 3 dagen
    expect(hoursInWeek([partial], w1)).toBeCloseTo(32 * 0.6);
  });

  it("berekent bezetting per persoon", () => {
    const m = capacityMatrix(people, allocs, weekRange(today, 3));
    expect(m[0].cells[0].utilization).toBeCloseTo(1.3);
    expect(m[0].cells[2].utilization).toBeCloseTo(0.8);
    expect(m[1].cells[0].hours).toBe(0);
  });

  it("signaleert overbelasting en stelt een collega met vrije uren voor", () => {
    const s = buildSignals([], people, allocs, today);
    const over = s.find((x) => x.id === "over-a");
    expect(over?.severity).toBe("hoog");
    expect(over?.suggestion).toContain("B (40 uur vrij)");
  });

  it("vergelijkt vraag en aanbod per rol", () => {
    const rb = roleBalance(people, allocs, weekRange(today, 1));
    expect(rb[0]).toMatchObject({ role: "Dev" });
    expect(rb[0].weeks[0]).toMatchObject({ supply: 80, demand: 52 });
  });

  it("signaleert lopend project zonder bezetting", () => {
    const s = buildSignals([{ ...base, progress: 45, actualCost: 45000 }], people, [], today);
    expect(s.some((x) => x.id === "staff-x")).toBe(true);
  });
});

describe("seed", () => {
  it("levert een demo die meerdere soorten signalen oplevert", () => {
    const d = seedData(today);
    const kinds = new Set(buildSignals(d.projects, d.people, d.allocations, today).map((s) => s.kind));
    expect(kinds.has("project")).toBe(true);
    expect(kinds.has("capaciteit")).toBe(true);
  });
});
