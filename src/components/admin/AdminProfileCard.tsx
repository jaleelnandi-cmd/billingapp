"use client";

import { useEffect, useState, type FormEvent } from "react";
import PasswordField from "@/components/PasswordField";

type Props = {
  onSaved: (name: string, adminId: string) => void;
  onLogout: () => void;
};

/** Admin Profile / Edit Admin: name, ID/mobile, and optional password change. */
export default function AdminProfileCard({ onSaved, onLogout }: Props) {
  const [name, setName] = useState("");
  const [adminId, setAdminId] = useState("");
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/account", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setName(d.name ?? "");
        setAdminId(d.adminId ?? "");
      });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password) {
      if (password.length < 6) return setError("New password must be at least 6 characters");
      if (password !== confirm) return setError("New passwords do not match");
      if (!current) return setError("Enter your current password to change it");
    }
    setBusy(true);
    const res = await fetch("/api/admin/account", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, adminId, password, currentPassword: current }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Could not save");
    setCurrent("");
    setPassword("");
    setConfirm("");
    onSaved(data.name, data.adminId);
  }

  const input = "w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200";
  const label = "mb-1 block text-xs font-semibold text-slate-700";

  return (
    <section className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div>
        <h2 className="text-base font-bold text-slate-950">Admin profile</h2>
        <p className="text-[11px] text-slate-600">Edit your name, sign-in ID / mobile, or password anytime.</p>
      </div>

      <form onSubmit={save} className="grid gap-3">
        <div>
          <label className={label} htmlFor="p-name">Admin name</label>
          <input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="p-id">Admin User ID / Mobile number</label>
          <input id="p-id" required inputMode="tel" value={adminId} onChange={(e) => setAdminId(e.target.value)} className={input} />
        </div>

        <div className="grid gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">Change password (optional)</p>
          <PasswordField id="p-current" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
          <PasswordField id="p-new" label="New password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="min 6 characters" />
          <PasswordField id="p-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

        <button type="submit" disabled={busy} className="h-11 rounded-xl bg-blue-900 text-sm font-bold text-white disabled:opacity-60">
          {busy ? "Saving…" : "Save admin details"}
        </button>
      </form>

      <button onClick={onLogout} className="h-11 rounded-xl bg-slate-200 text-sm font-bold text-slate-900">
        Logout
      </button>
    </section>
  );
}
