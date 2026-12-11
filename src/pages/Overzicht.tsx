import clsx from "clsx";
import { AlertTriangle, ArrowRight, Lightbulb, Users } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { buildSignals, euro, portfolioKpis, projectHealth } from "@/lib/analysis";
import { useData } from "@/lib/data";
import { Bar, HealthBadge, PageHeader, Stat } from "@/components/ui";

export default function Overzicht() {
  const { projects, people, allocations, today } = useData();
  const kpi = useMemo(() => portfolioKpis(projects, people, allocations, today), [projects, people, allocations, today]);
  const signals = useMemo(() => buildSignals(projects, people, allocations, today), [projects, people, allocations, today]);
  const burn = kpi.totalBudget ? kpi.totalSpent / kpi.totalBudget : 0;
  const util = kpi.avgUtilization;

  const goals = useMemo(() => {
    const m = new Map<string, { budget: number; count: number }>();
    for (const p of projects.filter((x) => x.phase !== "afgerond")) {
      const k = p.strategicGoal || "Geen doel";
      const v = m.get(k) ?? { budget: 0, count: 0 };
      m.set(k, { budget: v.budget + p.budget, count: v.count + 1 });
    }
    const total = [...m.values()].reduce((s, v) => s + v.budget, 0);
    return [...m.entries()].map(([goal, v]) => ({ goal, ...v, share: total ? v.budget / total : 0 })).sort((a, b) => b.budget - a.budget);
  }, [projects]);

  return (
    <>
      <PageHeader
        title="Overzicht"
        subtitle={`Stand van het portfolio op ${today.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}. Statussen en signalen worden automatisch berekend.`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Actieve projecten" value={kpi.active} hint={`${projects.length} in totaal`} />
        <Stat
          label="Gezondheid"
          value={
            <span className="flex gap-3 text-xl">
              <span className="text-ok">{kpi.byHealth.groen}</span>
              <span className="text-warn">{kpi.byHealth.oranje}</span>
              <span className="text-bad">{kpi.byHealth.rood}</span>
            </span>
          }
          hint="groen · oranje · rood"
        />
        <Stat label="Budget besteed" value={`${Math.round(burn * 100)}%`} hint={`${euro(kpi.totalSpent)} van ${euro(kpi.totalBudget)}`} />
        <Stat
          label="Bezetting komende 4 weken"
          value={`${Math.round(util * 100)}%`}
          tone={util > 1 ? "bad" : util > 0.9 ? "warn" : "ok"}
          hint={`${people.length} medewerkers`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Aandacht nodig</h2>
            <span className="text-xs text-ink-faint">{signals.length} signalen</span>
          </div>
          {signals.length === 0 ? (
            <p className="p-5 text-sm text-ink-soft">Alles loopt volgens plan. Geen signalen.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {signals.map((s) => (
                <li key={s.id} className="flex gap-4 px-5 py-4">
                  <div
                    className={clsx(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      s.severity === "hoog" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn",
                    )}
                  >
                    {s.kind === "project" ? <AlertTriangle size={16} /> : <Users size={16} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={s.link} className="font-medium hover:text-brand">{s.title}</Link>
                    <p className="text-sm text-ink-soft">{s.detail}</p>
                    {s.suggestion && (
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-brand">
                        <Lightbulb size={14} className="mt-0.5 shrink-0" /> {s.suggestion}
                      </p>
                    )}
                  </div>
                  <Link to={s.link} className="self-center text-ink-faint hover:text-brand" aria-label="Openen">
                    <ArrowRight size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Budget per strategisch doel</h2>
            <ul className="space-y-3">
              {goals.map((g) => (
                <li key={g.goal}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{g.goal} <span className="text-ink-faint">({g.count})</span></span>
                    <span className="tabular-nums text-ink-soft">{euro(g.budget)}</span>
                  </div>
                  <Bar value={g.share} />
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Hoogste prioriteit</h2>
            <ul className="space-y-3">
              {projects
                .filter((p) => p.phase !== "afgerond")
                .sort((a, b) => b.priority - a.priority)
                .slice(0, 5)
                .map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link to={`/projecten/${p.id}`} className="truncate hover:text-brand">
                      <span className="text-ink-faint">{p.code}</span> {p.name}
                    </Link>
                    <HealthBadge status={projectHealth(p, today).status} />
                  </li>
                ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
