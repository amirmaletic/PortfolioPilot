import { format, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { ArrowLeft, ClipboardCopy, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { euro, hoursInWeek, projectHealth, weekStart } from "@/lib/analysis";
import { useData } from "@/lib/data";
import type { Allocation, Person, Project } from "@/lib/types";
import { AllocationForm, ProjectForm } from "@/components/forms";
import { Bar, HealthBadge, PageHeader, Stat } from "@/components/ui";

const fmt = (s: string) => format(parseISO(s), "d MMM yyyy", { locale: nl });

export default function ProjectDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { projects, people, allocations, today, save, remove, loading } = useData();
  const [editing, setEditing] = useState(false);
  const [alloc, setAlloc] = useState<Partial<Allocation> | null>(null);
  const [copied, setCopied] = useState(false);

  const p = projects.find((x) => x.id === id);
  const team = useMemo(() => allocations.filter((a) => a.projectId === id), [allocations, id]);

  if (loading) return null;
  if (!p) return <p>Project niet gevonden. <Link className="text-brand" to="/portfolio">Terug naar portfolio</Link></p>;

  const h = projectHealth(p, today);
  const thisWeek = weekStart(today);
  const hoursNow = hoursInWeek(team, thisWeek);
  const personOf = (pid: string) => people.find((x) => x.id === pid);

  return (
    <>
      <Link to="/portfolio" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-brand">
        <ArrowLeft size={14} /> Portfolio
      </Link>
      <PageHeader
        title={`${p.code} ${p.name}`}
        subtitle={p.description}
        actions={
          <>
            <button
              className="btn-ghost"
              onClick={async () => {
                await navigator.clipboard.writeText(statusReport(p, h, team, people, today));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <ClipboardCopy size={16} /> {copied ? "Gekopieerd" : "Statusrapport kopiëren"}
            </button>
            <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil size={16} /> Bewerken</button>
            <button
              className="btn-danger"
              onClick={async () => {
                if (confirm(`${p.name} en alle inzet verwijderen?`)) {
                  await remove("projects", p.id);
                  nav("/portfolio");
                }
              }}
            >
              <Trash2 size={16} />
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Status" value={<HealthBadge status={h.status} />} hint={h.reasons[0] ?? "Ligt op koers"} />
        <Stat label="Voortgang" value={`${p.progress}%`} hint={`${Math.round(h.timeProgress * 100)}% van de doorlooptijd verstreken`} />
        <Stat label="Budget besteed" value={`${Math.round(h.budgetBurn * 100)}%`} tone={h.budgetBurn > 1 ? "bad" : undefined} hint={`${euro(p.actualCost)} van ${euro(p.budget)}`} />
        <Stat label="Inzet deze week" value={`${Math.round(hoursNow)} uur`} hint={`${team.length} toewijzingen`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Gegevens</h2>
          <dl className="grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-ink-faint">Projectmanager</dt><dd>{p.owner || "Onbekend"}</dd>
            <dt className="text-ink-faint">Sponsor</dt><dd>{p.sponsor || "Onbekend"}</dd>
            <dt className="text-ink-faint">Strategisch doel</dt><dd>{p.strategicGoal || "Geen"}</dd>
            <dt className="text-ink-faint">Fase</dt><dd className="capitalize">{p.phase}</dd>
            <dt className="text-ink-faint">Prioriteit</dt><dd>{p.priority} van 5</dd>
            <dt className="text-ink-faint">Looptijd</dt><dd>{fmt(p.startDate)} t/m {fmt(p.endDate)}</dd>
          </dl>
          {h.reasons.length > 0 && (
            <div className="mt-5 rounded-lg bg-slate-50 p-3">
              <div className="label">Waarom deze status</div>
              <ul className="list-inside list-disc text-sm text-ink-soft">{h.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          )}
        </section>

        <section className="card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Team en inzet</h2>
            <button className="btn-primary" onClick={() => setAlloc({ projectId: p.id })} disabled={people.length === 0}>
              <Plus size={16} /> Inplannen
            </button>
          </div>
          <table className="w-full">
            <thead><tr><th className="th">Medewerker</th><th className="th">Periode</th><th className="th text-right">Uren/week</th><th className="th w-48">Totale bezetting nu</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {team.map((a) => {
                const person = personOf(a.personId);
                const load = person ? hoursInWeek(allocations.filter((x) => x.personId === person.id), thisWeek) / person.hoursPerWeek : 0;
                return (
                  <tr key={a.id}>
                    <td className="td">{person?.name ?? "Onbekend"}<div className="text-xs text-ink-faint">{person?.role}</div></td>
                    <td className="td text-ink-soft">{fmt(a.startDate)} t/m {fmt(a.endDate)}</td>
                    <td className="td text-right tabular-nums">{a.hoursPerWeek}</td>
                    <td className="td">
                      <div className="mb-1 text-xs tabular-nums text-ink-soft">{Math.round(load * 100)}%</div>
                      <Bar value={load} tone={load > 1.05 ? "bad" : load > 0.9 ? "warn" : "ok"} />
                    </td>
                    <td className="td text-right">
                      <button className="btn-ghost p-1.5" onClick={() => setAlloc(a)} aria-label="Bewerken"><Pencil size={14} /></button>
                      <button className="btn-danger p-1.5" onClick={() => remove("allocations", a.id)} aria-label="Verwijderen"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                );
              })}
              {team.length === 0 && <tr><td colSpan={5} className="td py-6 text-center text-ink-soft">Nog niemand ingepland.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      {editing && (
        <ProjectForm
          initial={p}
          nextCode={p.code}
          onClose={() => setEditing(false)}
          onSave={async (np) => {
            await save("projects", np);
            setEditing(false);
          }}
        />
      )}
      {alloc && (
        <AllocationForm
          initial={alloc}
          people={people}
          projects={projects}
          onClose={() => setAlloc(null)}
          onSave={async (a) => {
            await save("allocations", a);
            setAlloc(null);
          }}
        />
      )}
    </>
  );
}

/** Genereert automatisch een tekstueel statusrapport voor stuurgroep of mail. */
export function statusReport(p: Project, h: ReturnType<typeof projectHealth>, team: Allocation[], people: Person[], today: Date) {
  const names = [...new Set(team.map((a) => people.find((x) => x.id === a.personId)?.name).filter(Boolean))];
  return [
    `Statusrapport ${p.code} ${p.name}`,
    `Datum: ${format(today, "d MMMM yyyy", { locale: nl })}`,
    `Status: ${h.status.toUpperCase()}`,
    "",
    `Fase: ${p.phase} | Prioriteit: ${p.priority}/5 | Looptijd: ${fmt(p.startDate)} t/m ${fmt(p.endDate)}`,
    `Voortgang: ${p.progress}% gereed, ${Math.round(h.timeProgress * 100)}% van de doorlooptijd verstreken`,
    `Financieel: ${euro(p.actualCost)} besteed van ${euro(p.budget)} (${Math.round(h.budgetBurn * 100)}%)`,
    "",
    h.reasons.length ? `Aandachtspunten:\n${h.reasons.map((r) => `• ${r}`).join("\n")}` : "Aandachtspunten: geen, project ligt op koers.",
    "",
    `Team: ${names.length ? names.join(", ") : "nog niemand ingepland"}`,
  ].join("\n");
}
