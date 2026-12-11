import type { Session } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import { Field } from "@/components/ui";
import { DataProvider } from "@/lib/data";
import { createDemoStore, createSupabaseStore, supabase, type DataStore } from "@/lib/store";
import Capaciteit from "@/pages/Capaciteit";
import Medewerkers from "@/pages/Medewerkers";
import Overzicht from "@/pages/Overzicht";
import Portfolio from "@/pages/Portfolio";
import ProjectDetail from "@/pages/ProjectDetail";

function Shell({ store }: { store: DataStore }) {
  return (
    <DataProvider store={store}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Overzicht />} />
            <Route path="portfolio" element={<Portfolio />} />
            <Route path="projecten/:id" element={<ProjectDetail />} />
            <Route path="capaciteit" element={<Capaciteit />} />
            <Route path="medewerkers" element={<Medewerkers />} />
            <Route path="*" element={<p>Pagina niet gevonden.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DataProvider>
  );
}

export default function App() {
  const demo = useMemo(() => (supabase ? null : createDemoStore()), []);
  if (demo) return <Shell store={demo} />;
  return <SupabaseGate />;
}

function SupabaseGate() {
  const client = supabase!;
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [orgId, setOrgId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = client.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    if (!session) return;
    client
      .from("memberships")
      .select("organisation_id")
      .eq("user_id", session.user.id)
      .limit(1)
      .then(({ data }) => setOrgId(data?.[0]?.organisation_id ?? null));
  }, [client, session]);

  const store = useMemo(() => (orgId ? createSupabaseStore(client, orgId) : null), [client, orgId]);

  if (session === undefined) return null;
  if (!session) return <Login />;
  if (orgId === undefined) return null;
  if (!store) return <CreateOrganisation onCreated={setOrgId} />;
  return <Shell store={store} />;
}

function Centered({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="text-lg font-semibold">Portfolio Pilot</span>
        </div>
        <h1 className="mb-4 text-xl font-semibold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Centered title={signup ? "Account aanmaken" : "Inloggen"}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMsg(null);
          const res = signup
            ? await supabase!.auth.signUp({ email, password })
            : await supabase!.auth.signInWithPassword({ email, password });
          setBusy(false);
          if (res.error) setMsg(res.error.message);
          else if (signup && !res.data.session) setMsg("Controleer je mail om je account te bevestigen.");
        }}
      >
        <Field label="E-mail"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Wachtwoord"><input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {msg && <p className="text-sm text-ink-soft">{msg}</p>}
        <button className="btn-primary w-full justify-center" disabled={busy}>{signup ? "Registreren" : "Inloggen"}</button>
        <button type="button" className="btn-ghost w-full justify-center" onClick={() => setSignup(!signup)}>
          {signup ? "Ik heb al een account" : "Nog geen account? Registreer"}
        </button>
      </form>
    </Centered>
  );
}

function CreateOrganisation({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <Centered title="Organisatie aanmaken">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const { data, error } = await supabase!.rpc("create_organisation", { org_name: name });
          if (error) setErr(error.message);
          else onCreated(data as string);
        }}
      >
        <p className="text-sm text-ink-soft">Je bent nog geen lid van een organisatie. Maak er een aan, je wordt automatisch beheerder.</p>
        <Field label="Naam organisatie"><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {err && <p className="text-sm text-bad">{err}</p>}
        <button className="btn-primary w-full justify-center">Aanmaken</button>
        <button type="button" className="btn-ghost w-full justify-center" onClick={() => supabase!.auth.signOut()}>Uitloggen</button>
      </form>
    </Centered>
  );
}
