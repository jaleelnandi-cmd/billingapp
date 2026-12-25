"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import UsersPanel, { type AdminUser } from "@/components/admin/UsersPanel";
import LetterheadDesigner from "@/components/admin/LetterheadDesigner";
import AdminProfileCard from "@/components/admin/AdminProfileCard";
import AdminSetupModal from "@/components/admin/AdminSetupModal";
import { logoutTo, saveAuth } from "@/lib/clientAuth";

type Tab = "users" | "letterhead" | "profile";
const TABS: { id: Tab; label: string }[] = [
  { id: "users", label: "Users" },
  { id: "letterhead", label: "Letterhead" },
  { id: "profile", label: "Admin Profile" },
];

export default function AdminPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [setupDone, setSetupDone] = useState(true);
  const [adminName, setAdminName] = useState("");
  const [tab, setTab] = useState<Tab>("users");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(text: string) {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      const me = await fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json().catch(() => ({})));
      if (!alive) return;
      if (me.role !== "admin") return router.replace("/admin/login");
      const acc = await fetch("/api/admin/account", { cache: "no-store" }).then((r) => r.json());
      if (!alive) return;
      setAdminName(acc.name || "");
      setSetupDone(!!acc.setupCompleted);
      saveAuth({ role: "admin", id: acc.adminId, name: acc.name });
      setReady(true);
    })();
    return () => {
      alive = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [router]);

  if (!ready) return <main className="grid min-h-dvh place-items-center text-sm text-slate-500">Loading admin…</main>;

  return (
    <main className="flex min-h-dvh flex-col gap-3 px-4 py-4">
      {!setupDone && (
        <AdminSetupModal
          onDone={(name, id) => {
            setAdminName(name);
            setSetupDone(true);
            saveAuth({ role: "admin", id, name });
            setTab("users");
            showToast("Admin setup saved. Demo credentials replaced.");
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed left-1/2 top-3 z-[80] w-[calc(100%-2rem)] max-w-[388px] -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-lg">
          ✓ {toast}
        </div>
      )}

      <header className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-slate-950">Admin dashboard</h1>
          <p className="truncate text-[11px] text-slate-600">{adminName ? `Signed in as ${adminName}` : "Create users & design letterheads"}</p>
        </div>
        <button onClick={() => logoutTo("/admin/login")} className="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white">
          Logout
        </button>
      </header>

      {/* Admin menu */}
      <nav className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" aria-label="Admin menu">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`h-9 rounded-lg text-xs font-bold ${tab === t.id ? "bg-blue-900 text-white" : "text-slate-700"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "users" && (
        <UsersPanel
          selectedId={selected?.id ?? null}
          onDesign={(u) => {
            setSelected(u);
            setTab("letterhead");
          }}
          onDeleted={(id) => {
            if (selected?.id === id) setSelected(null);
          }}
        />
      )}

      {tab === "letterhead" &&
        (selected ? (
          <LetterheadDesigner key={selected.id} user={selected} onClose={() => setTab("users")} />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
            Choose a user in <button onClick={() => setTab("users")} className="font-bold text-blue-900 underline">Users</button> and tap <strong>Design letterhead</strong>.
          </div>
        ))}

      {tab === "profile" && (
        <AdminProfileCard
          onSaved={(name, id) => {
            setAdminName(name);
            saveAuth({ role: "admin", id, name });
            showToast("Admin details saved");
          }}
          onLogout={() => logoutTo("/admin/login")}
        />
      )}
    </main>
  );
}
