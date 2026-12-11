import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedData } from "./seed";
import type { Allocation, Person, Project } from "./types";

export interface Dataset {
  projects: Project[];
  people: Person[];
  allocations: Allocation[];
}

export type Entity = "projects" | "people" | "allocations";
type Row<E extends Entity> = Dataset[E][number];

export interface DataStore {
  mode: "demo" | "supabase";
  load(): Promise<Dataset>;
  upsert<E extends Entity>(entity: E, row: Row<E>): Promise<Row<E>>;
  remove(entity: Entity, id: string): Promise<void>;
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ---------------- Demo: data in localStorage ---------------- */

const KEY = "portfolio-pilot-demo-v1";

export function createDemoStore(): DataStore {
  const read = (): Dataset => {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
    const data = seedData();
    localStorage.setItem(KEY, JSON.stringify(data));
    return data;
  };
  const write = (d: Dataset) => localStorage.setItem(KEY, JSON.stringify(d));
  return {
    mode: "demo",
    async load() {
      return read();
    },
    async upsert(entity, row) {
      const d = read();
      const list = d[entity] as { id: string }[];
      const i = list.findIndex((x) => x.id === row.id);
      if (i >= 0) list[i] = row;
      else list.push(row);
      write(d);
      return row;
    },
    async remove(entity, id) {
      const d = read();
      (d[entity] as { id: string }[]) = (d[entity] as { id: string }[]).filter((x) => x.id !== id);
      if (entity === "projects") d.allocations = d.allocations.filter((a) => a.projectId !== id);
      if (entity === "people") d.allocations = d.allocations.filter((a) => a.personId !== id);
      write(d);
    },
  };
}

export function resetDemo() {
  localStorage.removeItem(KEY);
}

/* ---------------- Supabase ---------------- */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;

// Mapping tussen camelCase in de app en snake_case in de database.
const toSnake = (s: string) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const mapKeys = (o: Record<string, unknown>, f: (s: string) => string) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]));

const NUMERIC = new Set(["budget", "actualCost", "hoursPerWeek", "progress", "priority"]);
const fromDb = <T>(r: Record<string, unknown>): T => {
  const { organisation_id: _o, created_at: _c, updated_at: _u, ...rest } = r;
  const out = mapKeys(rest, toCamel);
  for (const k of Object.keys(out)) if (NUMERIC.has(k)) out[k] = Number(out[k]);
  return out as T;
};

export function createSupabaseStore(client: SupabaseClient, organisationId: string): DataStore {
  const table = { projects: "projects", people: "people", allocations: "allocations" } as const;
  const check = <T>(res: { data: T; error: { message: string } | null }) => {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  };
  return {
    mode: "supabase",
    async load() {
      const [p, m, a] = await Promise.all([
        client.from("projects").select("*").order("code"),
        client.from("people").select("*").order("name"),
        client.from("allocations").select("*"),
      ]);
      return {
        projects: (check(p) ?? []).map((r) => fromDb<Project>(r)),
        people: (check(m) ?? []).map((r) => fromDb<Person>(r)),
        allocations: (check(a) ?? []).map((r) => fromDb<Allocation>(r)),
      };
    },
    async upsert(entity, row) {
      const payload = { ...mapKeys(row as unknown as Record<string, unknown>, toSnake), organisation_id: organisationId };
      const res = await client.from(table[entity]).upsert(payload).select().single();
      return fromDb(check(res) as Record<string, unknown>);
    },
    async remove(entity, id) {
      check(await client.from(table[entity]).delete().eq("id", id));
    },
  };
}
