import clsx from "clsx";
import { BarChart3, FolderKanban, LayoutDashboard, LogOut, RotateCcw, Users } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useData } from "@/lib/data";
import { resetDemo, supabase } from "@/lib/store";

const nav = [
  { to: "/", label: "Overzicht", icon: LayoutDashboard, end: true },
  { to: "/portfolio", label: "Portfolio", icon: FolderKanban },
  { to: "/capaciteit", label: "Capaciteit", icon: BarChart3 },
  { to: "/medewerkers", label: "Medewerkers", icon: Users },
];

export default function Layout() {
  const { mode, error } = useData();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5">
        <div className="mb-8 flex items-center gap-2 px-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <div>
            <div className="font-semibold leading-tight">Portfolio Pilot</div>
            <div className="text-xs text-ink-faint">Portfolio en capaciteit</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                  isActive ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-slate-100",
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-2 px-2 text-xs text-ink-faint">
          {mode === "demo" ? (
            <>
              <p className="rounded-lg bg-warn-soft p-2 text-warn">Demomodus: data staat alleen in deze browser.</p>
              <button
                className="btn-ghost w-full justify-start px-1 text-xs"
                onClick={() => {
                  resetDemo();
                  location.reload();
                }}
              >
                <RotateCcw size={14} /> Demodata herstellen
              </button>
            </>
          ) : (
            <button className="btn-ghost w-full justify-start px-1 text-xs" onClick={() => supabase?.auth.signOut()}>
              <LogOut size={14} /> Uitloggen
            </button>
          )}
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        {error && <div className="mb-4 rounded-lg bg-bad-soft p-3 text-sm text-bad">Er ging iets mis: {error}</div>}
        <Outlet />
      </main>
    </div>
  );
}
