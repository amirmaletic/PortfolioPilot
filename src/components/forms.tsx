import { useState } from "react";
import { addDays } from "date-fns";
import { iso } from "@/lib/analysis";
import { newId } from "@/lib/store";
import { PHASES, type Allocation, type Person, type Project } from "@/lib/types";
import { Field, Modal } from "./ui";

export function ProjectForm({
  initial,
  nextCode,
  onSave,
  onClose,
}: {
  initial?: Project;
  nextCode: string;
  onSave: (p: Project) => void;
  onClose: () => void;
}) {
  const today = new Date();
  const [p, setP] = useState<Project>(
    initial ?? {
      id: newId(),
      code: nextCode,
      name: "",
      description: "",
      owner: "",
      sponsor: "",
      strategicGoal: "",
      phase: "idee",
      priority: 3,
      startDate: iso(today),
      endDate: iso(addDays(today, 180)),
      budget: 0,
      actualCost: 0,
      progress: 0,
    },
  );
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP((x) => ({ ...x, [k]: v }));
  const invalid = !p.name.trim() || p.endDate < p.startDate;

  return (
    <Modal title={initial ? "Project bewerken" : "Nieuw project"} onClose={onClose}>
      <form
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) onSave(p);
        }}
      >
        <Field label="Code"><input className="input" value={p.code} onChange={(e) => set("code", e.target.value)} /></Field>
        <Field label="Naam"><input className="input" required value={p.name} onChange={(e) => set("name", e.target.value)} autoFocus /></Field>
        <Field label="Omschrijving" className="col-span-2">
          <textarea className="input" rows={2} value={p.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="Projectmanager"><input className="input" value={p.owner} onChange={(e) => set("owner", e.target.value)} /></Field>
        <Field label="Sponsor"><input className="input" value={p.sponsor} onChange={(e) => set("sponsor", e.target.value)} /></Field>
        <Field label="Strategisch doel"><input className="input" value={p.strategicGoal} onChange={(e) => set("strategicGoal", e.target.value)} /></Field>
        <Field label="Fase">
          <select className="input" value={p.phase} onChange={(e) => set("phase", e.target.value as Project["phase"])}>
            {PHASES.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
          </select>
        </Field>
        <Field label="Start"><input type="date" className="input" value={p.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
        <Field label="Einde"><input type="date" className="input" value={p.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
        <Field label="Budget (€)"><input type="number" min={0} className="input" value={p.budget} onChange={(e) => set("budget", Number(e.target.value))} /></Field>
        <Field label="Werkelijke kosten (€)"><input type="number" min={0} className="input" value={p.actualCost} onChange={(e) => set("actualCost", Number(e.target.value))} /></Field>
        <Field label={`Voortgang (${p.progress}%)`}>
          <input type="range" min={0} max={100} step={5} className="w-full" value={p.progress} onChange={(e) => set("progress", Number(e.target.value))} />
        </Field>
        <Field label="Prioriteit (1 t/m 5)">
          <select className="input" value={p.priority} onChange={(e) => set("priority", Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </Field>
        {p.endDate < p.startDate && <p className="col-span-2 text-sm text-bad">Einddatum ligt voor de startdatum.</p>}
        <div className="col-span-2 flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Annuleren</button>
          <button type="submit" className="btn-primary" disabled={invalid}>Opslaan</button>
        </div>
      </form>
    </Modal>
  );
}

export function PersonForm({ initial, onSave, onClose, roles }: { initial?: Person; roles: string[]; onSave: (p: Person) => void; onClose: () => void }) {
  const [p, setP] = useState<Person>(initial ?? { id: newId(), name: "", role: roles[0] ?? "", team: "", hoursPerWeek: 36 });
  const set = <K extends keyof Person>(k: K, v: Person[K]) => setP((x) => ({ ...x, [k]: v }));
  return (
    <Modal title={initial ? "Medewerker bewerken" : "Nieuwe medewerker"} onClose={onClose}>
      <form
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (p.name.trim() && p.role.trim()) onSave(p);
        }}
      >
        <Field label="Naam" className="col-span-2"><input className="input" required autoFocus value={p.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Rol">
          <input className="input" list="roles" required value={p.role} onChange={(e) => set("role", e.target.value)} />
          <datalist id="roles">{roles.map((r) => <option key={r} value={r} />)}</datalist>
        </Field>
        <Field label="Team"><input className="input" value={p.team} onChange={(e) => set("team", e.target.value)} /></Field>
        <Field label="Uren per week"><input type="number" min={1} max={60} className="input" value={p.hoursPerWeek} onChange={(e) => set("hoursPerWeek", Number(e.target.value))} /></Field>
        <div className="col-span-2 flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Annuleren</button>
          <button type="submit" className="btn-primary">Opslaan</button>
        </div>
      </form>
    </Modal>
  );
}

export function AllocationForm({
  initial,
  people,
  projects,
  onSave,
  onClose,
}: {
  initial: Partial<Allocation>;
  people: Person[];
  projects: Project[];
  onSave: (a: Allocation) => void;
  onClose: () => void;
}) {
  const project = projects.find((x) => x.id === initial.projectId);
  const [a, setA] = useState<Allocation>({
    id: initial.id ?? newId(),
    personId: initial.personId ?? people[0]?.id ?? "",
    projectId: initial.projectId ?? projects[0]?.id ?? "",
    startDate: initial.startDate ?? project?.startDate ?? iso(new Date()),
    endDate: initial.endDate ?? project?.endDate ?? iso(addDays(new Date(), 90)),
    hoursPerWeek: initial.hoursPerWeek ?? 16,
  });
  const set = <K extends keyof Allocation>(k: K, v: Allocation[K]) => setA((x) => ({ ...x, [k]: v }));
  const invalid = !a.personId || !a.projectId || a.endDate < a.startDate || a.hoursPerWeek <= 0;
  return (
    <Modal title={initial.id ? "Inzet bewerken" : "Medewerker inplannen"} onClose={onClose}>
      <form
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) onSave(a);
        }}
      >
        <Field label="Medewerker">
          <select className="input" value={a.personId} onChange={(e) => set("personId", e.target.value)}>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}
          </select>
        </Field>
        <Field label="Project">
          <select className="input" value={a.projectId} onChange={(e) => set("projectId", e.target.value)}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.code} {p.name}</option>)}
          </select>
        </Field>
        <Field label="Van"><input type="date" className="input" value={a.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
        <Field label="Tot en met"><input type="date" className="input" value={a.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
        <Field label="Uren per week"><input type="number" min={1} max={60} className="input" value={a.hoursPerWeek} onChange={(e) => set("hoursPerWeek", Number(e.target.value))} /></Field>
        <div className="col-span-2 flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Annuleren</button>
          <button type="submit" className="btn-primary" disabled={invalid}>Opslaan</button>
        </div>
      </form>
    </Modal>
  );
}
