import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { hoursInWeek, weekStart } from "@/lib/analysis";
import { useData } from "@/lib/data";
import type { Person } from "@/lib/types";
import { PersonForm } from "@/components/forms";
import { Bar, PageHeader } from "@/components/ui";

export default function Medewerkers() {
  const { people, allocations, projects, today, save, remove } = useData();
  const [edit, setEdit] = useState<Person | "nieuw" | null>(null);
  const roles = [...new Set(people.map((p) => p.role))].sort();
  const week = weekStart(today);

  return (
    <>
      <PageHeader
        title="Medewerkers"
        subtitle="Beschikbare capaciteit per persoon. Basis voor de capaciteitsplanning."
        actions={<button className="btn-primary" onClick={() => setEdit("nieuw")}><Plus size={16} /> Nieuwe medewerker</button>}
      />
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-100">
            <tr><th className="th">Naam</th><th className="th">Rol</th><th className="th">Team</th><th className="th text-right">Uren/week</th><th className="th">Projecten nu</th><th className="th w-48">Bezetting deze week</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {people.map((p) => {
              const own = allocations.filter((a) => a.personId === p.id && hoursInWeek([a], week) > 0);
              const load = p.hoursPerWeek ? hoursInWeek(own, week) / p.hoursPerWeek : 0;
              return (
                <tr key={p.id}>
                  <td className="td font-medium">{p.name}</td>
                  <td className="td text-ink-soft">{p.role}</td>
                  <td className="td text-ink-soft">{p.team}</td>
                  <td className="td text-right tabular-nums">{p.hoursPerWeek}</td>
                  <td className="td text-sm text-ink-soft">{own.map((a) => projects.find((x) => x.id === a.projectId)?.code).join(", ") || "Geen"}</td>
                  <td className="td">
                    <div className="mb-1 text-xs tabular-nums text-ink-soft">{Math.round(load * 100)}%</div>
                    <Bar value={load} tone={load > 1.05 ? "bad" : load > 0.9 ? "warn" : "ok"} />
                  </td>
                  <td className="td text-right">
                    <button className="btn-ghost p-1.5" onClick={() => setEdit(p)} aria-label="Bewerken"><Pencil size={14} /></button>
                    <button
                      className="btn-danger p-1.5"
                      aria-label="Verwijderen"
                      onClick={() => confirm(`${p.name} en alle inzet verwijderen?`) && remove("people", p.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {people.length === 0 && <tr><td colSpan={7} className="td py-8 text-center text-ink-soft">Nog geen medewerkers.</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && (
        <PersonForm
          initial={edit === "nieuw" ? undefined : edit}
          roles={roles}
          onClose={() => setEdit(null)}
          onSave={async (p) => {
            await save("people", p);
            setEdit(null);
          }}
        />
      )}
    </>
  );
}
