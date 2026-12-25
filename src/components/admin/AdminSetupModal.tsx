"use client";

import { useState, type FormEvent } from "react";
import PasswordField from "@/components/PasswordField";

/** One-time first-time admin setup. Blocks the dashboard until saved. */
export default function AdminSetupModal({ onDone }: { onDone: (name: string, adminId: string) => void }) {
  const [name, setName] = useState("");
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Enter your admin name");
    if (!/^[A-Za-z0-9+]{3,60}$/.test(adminId.trim())) return setError("Admin ID / Mobile must be 3–60 letters or digits");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords do not match");

    setBusy(true);
    const res = await fetch("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, adminId, password, confirmPassword: confirm }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Setup failed. Try again.");
    onDone(data.name, data.adminId);
  }

  const input = "w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200";
  const label = "mb-1 block text-xs font-semibold text-slate-700";

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/70 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="setup-title">
      <form onSubmit={save} className="flex max-h-[92dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="border-b border-slate-200 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-900">One-time setup</p>
          <h2 id="setup-title" className="text-base font-bold text-slate-950">Set up your admin account</h2>
          <p className="text-[11px] text-slate-600">You're signed in with the demo admin. Replace it with your own details.</p>
        </div>

        <div className="grid gap-3 overflow-y-auto px-4 py-4">
          <div>
            <label className={label} htmlFor="setup-name">Admin name</label>
            <input id="setup-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="e.g. Rajan Kumar" />
          </div>
          <div>
            <label className={label} htmlFor="setup-id">Admin User ID / Mobile number</label>
            <input id="setup-id" inputMode="tel" value={adminId} onChange={(e) => setAdminId(e.target.value)} className={input} placeholder="e.g. 9876543210" />
          </div>
          <PasswordField id="setup-pwd" label="Admin password" value={password} onChange={setPassword} autoComplete="new-password" minLength={6} placeholder="min 6 characters" />
          <PasswordField id="setup-confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={6} placeholder="re-enter password" />
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        </div>

        <div className="border-t border-slate-200 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          <button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-blue-900 text-sm font-bold text-white disabled:opacity-60">
            {busy ? "Saving…" : "Save setup & open dashboard"}
          </button>
        </div>
      </form>
    </div>
  );
}
