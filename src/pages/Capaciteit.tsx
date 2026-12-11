import clsx from "clsx";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { capacityMatrix, hoursInWeek, roleBalance, weekRange } from "@/lib/analysis";
import { useData } from "@/lib/data";
import { AllocationForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";

function cellClass(u: number) {
  if (u === 0) return "bg-slate-50 text-ink-faint";
  if (u > 1.05) return "bg-bad text-white";
  if (u > 0.9) return "bg-warn-soft text-warn";
  if (u >= 0.5) return "bg-ok-soft text-ok";
  return "bg-brand-soft text-brand";
}

export default function Capaciteit() {
  const { people, projects, allocations, today, save } = useData();
  const [horizon, setHorizon] = useState(12);
  const [team, setTeam] = useState("alle");
  const [role, setRole] = useState("alle");
  const [planning, setPlanning] = useState<{ personId?: string } | null>(null);

  const weeks = useMemo(() => weekRange(today, horizon), [today, horizon]);
  const teams = [...new Set(people.map((p) => p.team).filter(Boolean))].sort();
  const roles = [...new Set(people.map((p) => p.role))].sort();
  const visible = people.filter((p) => (team === "alle" || p.team === team) && (role === "alle" || p.role === role));
  const matrix = useMemo(() => capacityMatrix(visible, allocations, weeks), [visible, allocations, weeks]);
  const balance = useMemo(() => roleBalance(visible, allocations, weeks), [visible, allocations, weeks]);
  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? "Onbekend";

  return (
    <>
      <PageHeader
        title="Capaciteit"
        subtitle="Bezetting per medewerker per week. Overbelasting en tekorten per rol worden automatisch zichtbaar."
        actions={
          <button className="btn-primary" onClick={() => setPlanning({})} disabled={people.length === 0 || projects.length === 0}>
            <Plus size={16} /> Inplannen
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select className="input w-auto" value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} aria-label="Horizon">
          <option value={8}>8 weken</option>
          <option value={12}>12 weken</option>
          <option value={26}>26 weken</option>
        </select>
        <select className="input w-auto" value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team">
          <option value="alle">Alle teams</option>
          {teams.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Rol">
          <option value="alle">Alle rollen</option>
          {roles.map((r) => <option key={r}>{r}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-3 text-xs text-ink-soft">
          <Legend className="bg-brand-soft" label="< 50%" />
          <Legend className="bg-ok-soft" label="50 tot 90%" />
          <Legend className="bg-warn-soft" label="90 tot 105%" />
          <Legend className="bg-bad" label="> 105%" />
        </div>
      </div>

      <section className="card overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="th sticky left-0 z-10 min-w-56 bg-white">Medewerker</th>
              {weeks.map((w) => (
                <th key={w.toISOString()} className="th px-1 text-center font-medium normal-case">
                  <div>wk {format(w, "I")}</div>
                  <div className="text-[10px] font-normal text-ink-faint">{format(w, "d/M")}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.person.id}>
                <td className="td sticky left-0 z-10 border-t border-slate-100 bg-white">
                  <button className="text-left hover:text-brand" onClick={() => setPlanning({ personId: row.person.id })}>
                    <div className="font-medium">{row.person.name}</div>
                    <div className="text-xs text-ink-faint">{row.person.role} · {row.person.hoursPerWeek} u/wk</div>
                  </button>
                </td>
                {row.cells.map((c) => {
                  const own = allocations.filter((a) => a.personId === row.person.id && hoursInWeek([a], c.week) > 0);
                  const tip = own.map((a) => `${projectName(a.projectId)}: ${Math.round(hoursInWeek([a], c.week))} uur`).join("\n") || "Niet ingepland";
                  return (
                    <td key={c.week.toISOString()} className="border-t border-slate-100 p-0.5">
                      <div title={tip} className={clsx("flex h-10 min-w-12 items-center justify-center rounded-md text-xs font-semibold tabular-nums", cellClass(c.utilization))}>
                        {c.hours ? `${Math.round(c.utilization * 100)}%` : ""}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
            {matrix.length === 0 && <tr><td className="td py-8 text-center text-ink-soft" colSpan={weeks.length + 1}>Geen medewerkers in deze selectie.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card mt-6 p-5">
        <h2 className="font-semibold">Vraag en aanbod per rol</h2>
        <p className="mb-4 text-sm text-ink-soft">Ingeplande uren (balk) tegenover beschikbare uren (lijn). Rood betekent een tekort.</p>
        <div className="space-y-5">
          {balance.map((rb) => {
            const peak = Math.max(...rb.weeks.map((w) => Math.max(w.demand, w.supply)), 1);
            return (
              <div key={rb.role}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{rb.role}</span>
                  <span className="text-ink-faint">aanbod {rb.weeks[0]?.supply ?? 0} u/wk</span>
                </div>
                <div className="flex h-16 items-end gap-1">
                  {rb.weeks.map((w) => (
                    <div key={w.week.toISOString()} className="relative h-full flex-1" title={`Week ${format(w.week, "I")}: vraag ${Math.round(w.demand)} uur, aanbod ${w.supply} uur`}>
                      <div className="absolute inset-x-0 border-t-2 border-ink/40" style={{ bottom: `${(w.supply / peak) * 100}%` }} />
                      <div
                        className={clsx("absolute inset-x-0 bottom-0 rounded-t", w.demand > w.supply ? "bg-bad" : "bg-brand/70")}
                        style={{ height: `${(w.demand / peak) * 100}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {planning && (
        <AllocationForm
          initial={planning}
          people={people}
          projects={projects.filter((p) => p.phase !== "afgerond")}
          onClose={() => setPlanning(null)}
          onSave={async (a) => {
            await save("allocations", a);
            setPlanning(null);
          }}
        />
      )}
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={clsx("h-3 w-3 rounded", className)} /> {label}
    </span>
  );
}
