import {
  addWeeks,
  differenceInCalendarDays,
  format,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfWeek,
} from "date-fns";
import type { Allocation, Health, Person, Project } from "./types";

export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const weekStart = (d: Date) => startOfWeek(d, { weekStartsOn: 1 });

/** Aandeel van de doorlooptijd dat verstreken is (0..1). */
export function timeProgress(p: Project, today: Date): number {
  const start = parseISO(p.startDate);
  const end = parseISO(p.endDate);
  const total = differenceInCalendarDays(end, start);
  if (total <= 0) return today >= end ? 1 : 0;
  const passed = differenceInCalendarDays(today, start);
  return Math.min(1, Math.max(0, passed / total));
}

export interface HealthResult {
  status: Health;
  reasons: string[];
  budgetBurn: number; // actualCost / budget
  timeProgress: number;
}

/**
 * Berekent automatisch de RAG status van een project:
 * vergelijkt besteed budget en verstreken tijd met de gerapporteerde voortgang.
 */
export function projectHealth(p: Project, today: Date): HealthResult {
  const tp = timeProgress(p, today);
  const progress = p.progress / 100;
  const burn = p.budget > 0 ? p.actualCost / p.budget : 0;
  const reasons: string[] = [];
  let score = 0; // 0 groen, 1 oranje, 2 rood
  const bump = (lvl: number, reason: string) => {
    score = Math.max(score, lvl);
    reasons.push(reason);
  };

  if (p.phase === "afgerond" || p.phase === "idee") {
    return { status: "groen", reasons, budgetBurn: burn, timeProgress: tp };
  }

  if (burn > 1) bump(2, `Budget overschreden (${Math.round(burn * 100)}% besteed)`);
  else if (burn - progress > 0.2) bump(2, `Kosten lopen ${Math.round((burn - progress) * 100)}%pt voor op voortgang`);
  else if (burn - progress > 0.1) bump(1, `Kosten lopen ${Math.round((burn - progress) * 100)}%pt voor op voortgang`);

  if (today > parseISO(p.endDate) && p.progress < 100) bump(2, "Einddatum verstreken, project niet afgerond");
  else if (tp - progress > 0.25) bump(2, `Planning loopt ${Math.round((tp - progress) * 100)}%pt achter`);
  else if (tp - progress > 0.1) bump(1, `Planning loopt ${Math.round((tp - progress) * 100)}%pt achter`);

  const status: Health = score === 2 ? "rood" : score === 1 ? "oranje" : "groen";
  return { status, reasons, budgetBurn: burn, timeProgress: tp };
}

/** Lijst van maandagen vanaf `from` voor `count` weken. */
export function weekRange(from: Date, count: number): Date[] {
  const first = weekStart(from);
  return Array.from({ length: count }, (_, i) => addWeeks(first, i));
}

/** Aandeel van de werkweek (ma t/m vr) waarin een allocatie actief is (0..1). */
function overlapFactor(a: Allocation, week: Date): number {
  const wStart = week;
  const wEnd = new Date(week.getTime() + 4 * 86400000); // vrijdag
  const s = maxDate([parseISO(a.startDate), wStart]);
  const e = minDate([parseISO(a.endDate), wEnd]);
  const days = differenceInCalendarDays(e, s) + 1;
  return days <= 0 ? 0 : Math.min(1, days / 5);
}

export function hoursInWeek(allocs: Allocation[], week: Date): number {
  return allocs.reduce((sum, a) => sum + a.hoursPerWeek * overlapFactor(a, week), 0);
}

export interface CapacityCell {
  week: Date;
  hours: number;
  utilization: number; // hours / capacity
}

export interface CapacityRow {
  person: Person;
  cells: CapacityCell[];
}

export function capacityMatrix(people: Person[], allocations: Allocation[], weeks: Date[]): CapacityRow[] {
  return people.map((person) => {
    const own = allocations.filter((a) => a.personId === person.id);
    return {
      person,
      cells: weeks.map((week) => {
        const hours = hoursInWeek(own, week);
        return { week, hours, utilization: person.hoursPerWeek > 0 ? hours / person.hoursPerWeek : 0 };
      }),
    };
  });
}

export interface RoleBalance {
  role: string;
  weeks: { week: Date; supply: number; demand: number }[];
}

export function roleBalance(people: Person[], allocations: Allocation[], weeks: Date[]): RoleBalance[] {
  const roles = [...new Set(people.map((p) => p.role))].sort();
  return roles.map((role) => {
    const members = people.filter((p) => p.role === role);
    const ids = new Set(members.map((m) => m.id));
    const allocs = allocations.filter((a) => ids.has(a.personId));
    return {
      role,
      weeks: weeks.map((week) => ({
        week,
        supply: members.reduce((s, m) => s + m.hoursPerWeek, 0),
        demand: hoursInWeek(allocs, week),
      })),
    };
  });
}

export type SignalKind = "project" | "capaciteit" | "bemensing";
export interface Signal {
  id: string;
  kind: SignalKind;
  severity: "hoog" | "middel";
  title: string;
  detail: string;
  link: string;
  suggestion?: string;
}

/** Verzamelt automatisch alles wat aandacht nodig heeft in het portfolio. */
export function buildSignals(
  projects: Project[],
  people: Person[],
  allocations: Allocation[],
  today: Date,
  horizonWeeks = 8,
): Signal[] {
  const signals: Signal[] = [];
  const weeks = weekRange(today, horizonWeeks);

  for (const p of projects) {
    const h = projectHealth(p, today);
    if (h.status !== "groen") {
      signals.push({
        id: `health-${p.id}`,
        kind: "project",
        severity: h.status === "rood" ? "hoog" : "middel",
        title: `${p.code} ${p.name} staat op ${h.status}`,
        detail: h.reasons.join(" · "),
        link: `/projecten/${p.id}`,
      });
    }
    if (p.phase === "uitvoering") {
      const current = allocations.filter((a) => a.projectId === p.id && hoursInWeek([a], weeks[0]) > 0);
      if (current.length === 0) {
        signals.push({
          id: `staff-${p.id}`,
          kind: "bemensing",
          severity: "hoog",
          title: `${p.code} ${p.name} heeft deze week geen bezetting`,
          detail: "Project is in uitvoering maar er is niemand op ingepland.",
          link: `/projecten/${p.id}`,
        });
      }
    }
  }

  const matrix = capacityMatrix(people, allocations, weeks);
  for (const row of matrix) {
    const over = row.cells.filter((c) => c.utilization > 1.05);
    if (over.length === 0) continue;
    const peak = over.reduce((a, b) => (b.utilization > a.utilization ? b : a));
    const excess = Math.round(peak.hours - row.person.hoursPerWeek);
    const peers = matrix
      .filter((r) => r.person.id !== row.person.id && r.person.role === row.person.role)
      .map((r) => {
        const cell = r.cells.find((c) => c.week.getTime() === peak.week.getTime())!;
        return { person: r.person, free: r.person.hoursPerWeek - cell.hours };
      })
      .filter((x) => x.free >= 4)
      .sort((a, b) => b.free - a.free);
    signals.push({
      id: `over-${row.person.id}`,
      kind: "capaciteit",
      severity: peak.utilization > 1.25 ? "hoog" : "middel",
      title: `${row.person.name} is overbelast in ${over.length} van de komende ${horizonWeeks} weken`,
      detail: `Piek ${Math.round(peak.utilization * 100)}% in week ${format(peak.week, "I")} (${excess} uur te veel).`,
      link: `/capaciteit`,
      suggestion: peers.length
        ? `Verschuif werk naar ${peers
            .slice(0, 2)
            .map((x) => `${x.person.name} (${Math.round(x.free)} uur vrij)`)
            .join(" of ")}.`
        : `Geen collega ${row.person.role} met vrije uren in die week. Overweeg inhuur of planning verschuiven.`,
    });
  }

  for (const rb of roleBalance(people, allocations, weeks)) {
    const short = rb.weeks.filter((w) => w.demand > w.supply);
    if (short.length === 0) continue;
    const worst = short.reduce((a, b) => (b.demand - b.supply > a.demand - a.supply ? b : a));
    signals.push({
      id: `role-${rb.role}`,
      kind: "capaciteit",
      severity: "hoog",
      title: `Tekort aan ${rb.role} in ${short.length} weken`,
      detail: `Vraag ${Math.round(worst.demand)} uur tegen ${Math.round(worst.supply)} uur aanbod in week ${format(worst.week, "I")}.`,
      link: `/capaciteit`,
      suggestion: "Prioriteer projecten of vraag extra capaciteit aan.",
    });
  }

  const order = { hoog: 0, middel: 1 };
  return signals.sort((a, b) => order[a.severity] - order[b.severity]);
}

export interface PortfolioKpis {
  active: number;
  totalBudget: number;
  totalSpent: number;
  byHealth: Record<Health, number>;
  avgUtilization: number;
}

export function portfolioKpis(
  projects: Project[],
  people: Person[],
  allocations: Allocation[],
  today: Date,
): PortfolioKpis {
  const active = projects.filter((p) => p.phase !== "afgerond" && p.phase !== "idee");
  const byHealth: Record<Health, number> = { groen: 0, oranje: 0, rood: 0 };
  for (const p of active) byHealth[projectHealth(p, today).status]++;
  const weeks = weekRange(today, 4);
  const matrix = capacityMatrix(people, allocations, weeks);
  const cap = people.reduce((s, p) => s + p.hoursPerWeek, 0) * weeks.length;
  const used = matrix.reduce((s, r) => s + r.cells.reduce((t, c) => t + c.hours, 0), 0);
  return {
    active: active.length,
    totalBudget: active.reduce((s, p) => s + p.budget, 0),
    totalSpent: active.reduce((s, p) => s + p.actualCost, 0),
    byHealth,
    avgUtilization: cap > 0 ? used / cap : 0,
  };
}

export const euro = (n: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
