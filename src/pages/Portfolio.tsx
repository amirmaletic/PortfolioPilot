import clsx from "clsx";
import { addMonths, differenceInCalendarDays, format, parseISO, startOfMonth } from "date-fns";
import { nl } from "date-fns/locale";
import { Download, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { euro, projectHealth } from "@/lib/analysis";
import { useData } from "@/lib/data";
import { PHASES, type Health, type Project } from "@/lib/types";
import { ProjectForm } from "@/components/forms";
import { Bar, HealthBadge, PageHeader } from "@/components/ui";

type View = "tabel" | "roadmap";

export default function Portfolio() {
  const { projects, today, save } = useData();
  const [view, setView] = useState<View>("tabel");
  const [q, setQ] = useState("");
  const [phase, setPhase] = useState<string>("actief");
  const [health, setHealth] = useState<string>("alle");
  const [creating, setCreating] = useState(false);

  const rows = useMemo(
    () =>
      projects
        .map((p) => ({ p, h: projectHealth(p, today) }))
        .filter(({ p, h }) => {
          if (q && !`${p.code} ${p.name} ${p.owner}`.toLowerCase().includes(q.toLowerCase())) return false;
          if (phase === "actief" && p.phase === "afgerond") return false;
          if (phase !== "actief" && phase !== "alle" && p.phase !== phase) return false;
          if (health !== "alle" && h.status !== health) return false;
          return true;
        })
        .sort((a, b) => b.p.priority - a.p.priority || a.p.code.localeCompare(b.p.code)),
    [projects, today, q, phase, health],
  );

  const nextCode = `PRJ${String(projects.length + 1).padStart(3, "0")}`;

  return (
    <>
      <PageHeader
        title="Portfolio"
        subtitle="Alle projecten met automatisch berekende status op basis van budget, planning en voortgang."
        actions={
          <>
            <button className="btn-ghost" onClick={() => exportCsv(rows.map((r) => r.p), today)}>
              <Download size={16} /> Exporteer CSV
            </button>
            <button className="btn-primary" onClick={() => setCreating(true)}>
              <Plus size={16} /> Nieuw project
            </button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" placeholder="Zoek op code, naam of PM" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={phase} onChange={(e) => setPhase(e.target.value)} aria-label="Fase">
          <option value="actief">Alle lopende</option>
          <option value="alle">Alle fasen</option>
          {PHASES.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
        <select className="input w-auto" value={health} onChange={(e) => setHealth(e.target.value)} aria-label="Status">
          <option value="alle">Alle statussen</option>
          <option value="groen">Groen</option>
          <option value="oranje">Oranje</option>
          <option value="rood">Rood</option>
        </select>
        <div className="ml-auto inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          {(["tabel", "roadmap"] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={clsx("rounded-md px-3 py-1.5 text-sm capitalize", view === v ? "bg-brand-soft font-medium text-brand" : "text-ink-soft")}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "tabel" ? <Table rows={rows} /> : <Roadmap rows={rows} today={today} />}

      {creating && (
        <ProjectForm
          nextCode={nextCode}
          onClose={() => setCreating(false)}
          onSave={async (p) => {
            await save("projects", p);
            setCreating(false);
          }}
        />
      )}
    </>
  );
}

type RowT = { p: Project; h: ReturnType<typeof projectHealth> };

function Table({ rows }: { rows: RowT[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[900px]">
        <thead className="border-b border-slate-100">
          <tr>
            <th className="th">Project</th>
            <th className="th">PM</th>
            <th className="th">Fase</th>
            <th className="th text-center">Prio</th>
            <th className="th w-40">Voortgang / tijd</th>
            <th className="th w-40">Budget</th>
            <th className="th">Einde</th>
            <th className="th">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(({ p, h }) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="td">
                <Link to={`/projecten/${p.id}`} className="font-medium hover:text-brand">{p.name}</Link>
                <div className="text-xs text-ink-faint">{p.code} · {p.strategicGoal}</div>
              </td>
              <td className="td text-ink-soft">{p.owner}</td>
              <td className="td capitalize text-ink-soft">{p.phase}</td>
              <td className="td text-center tabular-nums">{p.priority}</td>
              <td className="td">
                <div className="mb-1 flex justify-between text-xs tabular-nums text-ink-soft">
                  <span>{p.progress}%</span>
                  <span className="text-ink-faint">tijd {Math.round(h.timeProgress * 100)}%</span>
                </div>
                <Bar value={p.progress / 100} tone={h.timeProgress - p.progress / 100 > 0.1 ? "warn" : "brand"} />
              </td>
              <td className="td">
                <div className="mb-1 flex justify-between text-xs tabular-nums text-ink-soft">
                  <span>{Math.round(h.budgetBurn * 100)}%</span>
                  <span className="text-ink-faint">{euro(p.budget)}</span>
                </div>
                <Bar value={h.budgetBurn} tone={h.budgetBurn > 1 ? "bad" : h.budgetBurn - p.progress / 100 > 0.1 ? "warn" : "ok"} />
              </td>
              <td className="td tabular-nums text-ink-soft">{format(parseISO(p.endDate), "d MMM yyyy", { locale: nl })}</td>
              <td className="td"><HealthBadge status={h.status} title={h.reasons.join("\n")} /></td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={8} className="td py-8 text-center text-ink-soft">Geen projecten gevonden.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const barColor: Record<Health, string> = { groen: "bg-ok", oranje: "bg-warn", rood: "bg-bad" };

function Roadmap({ rows, today }: { rows: RowT[]; today: Date }) {
  if (rows.length === 0) return <div className="card p-8 text-center text-sm text-ink-soft">Geen projecten gevonden.</div>;
  const start = startOfMonth(new Date(Math.min(...rows.map((r) => parseISO(r.p.startDate).getTime()))));
  const end = addMonths(startOfMonth(new Date(Math.max(...rows.map((r) => parseISO(r.p.endDate).getTime())))), 1);
  const total = differenceInCalendarDays(end, start);
  const pos = (d: Date) => (differenceInCalendarDays(d, start) / total) * 100;
  const months: Date[] = [];
  for (let m = start; m < end; m = addMonths(m, 1)) months.push(m);

  return (
    <div className="card overflow-x-auto p-4">
      <div className="min-w-[900px]">
        <div className="relative ml-56 h-6 border-b border-slate-100">
          {months.map((m) => (
            <div key={m.toISOString()} className="absolute top-0 border-l border-slate-200 pl-1 text-xs text-ink-faint" style={{ left: `${pos(m)}%` }}>
              {format(m, "MMM yy", { locale: nl })}
            </div>
          ))}
        </div>
        <div className="relative">
          <div className="pointer-events-none absolute bottom-0 top-0 z-10 ml-56 w-[calc(100%-14rem)]">
            <div className="absolute bottom-0 top-0 border-l-2 border-dashed border-brand" style={{ left: `${pos(today)}%` }} title="Vandaag" />
          </div>
          {rows.map(({ p, h }) => {
            const l = pos(parseISO(p.startDate));
            const w = Math.max(0.5, pos(parseISO(p.endDate)) - l);
            return (
              <div key={p.id} className="flex h-10 items-center border-b border-slate-50">
                <Link to={`/projecten/${p.id}`} className="w-56 shrink-0 truncate pr-3 text-sm hover:text-brand">
                  <span className="text-ink-faint">{p.code}</span> {p.name}
                </Link>
                <div className="relative h-full flex-1">
                  <div
                    className={clsx("absolute top-2.5 h-5 overflow-hidden rounded-md opacity-90", barColor[h.status])}
                    style={{ left: `${l}%`, width: `${w}%` }}
                    title={`${p.startDate} t/m ${p.endDate} · ${p.progress}% gereed`}
                  >
                    <div className="h-full bg-white/30" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function exportCsv(projects: Project[], today: Date) {
  const head = ["Code", "Naam", "PM", "Sponsor", "Doel", "Fase", "Prioriteit", "Start", "Einde", "Budget", "Kosten", "Voortgang", "Status", "Toelichting"];
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = projects.map((p) => {
    const h = projectHealth(p, today);
    return [p.code, p.name, p.owner, p.sponsor, p.strategicGoal, p.phase, p.priority, p.startDate, p.endDate, p.budget, p.actualCost, p.progress, h.status, h.reasons.join("; ")]
      .map(esc)
      .join(";");
  });
  const blob = new Blob(["﻿" + [head.map(esc).join(";"), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `portfolio-${format(today, "yyyy-MM-dd")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
