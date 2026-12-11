import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DataStore, Dataset, Entity } from "./store";

interface DataCtx extends Dataset {
  mode: DataStore["mode"];
  today: Date;
  loading: boolean;
  error: string | null;
  save<E extends Entity>(entity: E, row: Dataset[E][number]): Promise<void>;
  remove(entity: Entity, id: string): Promise<void>;
  reload(): Promise<void>;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ store, children }: { store: DataStore; children: ReactNode }) {
  const [data, setData] = useState<Dataset>({ projects: [], people: [], allocations: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = useMemo(() => new Date(), []);

  const reload = useCallback(async () => {
    try {
      setData(await store.load());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [store]);

  useEffect(() => {
    reload();
  }, [reload]);

  const value: DataCtx = {
    ...data,
    mode: store.mode,
    today,
    loading,
    error,
    reload,
    async save(entity, row) {
      try {
        await store.upsert(entity, row);
        await reload();
      } catch (e) {
        setError((e as Error).message);
      }
    },
    async remove(entity, id) {
      try {
        await store.remove(entity, id);
        await reload();
      } catch (e) {
        setError((e as Error).message);
      }
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData buiten DataProvider");
  return v;
}
