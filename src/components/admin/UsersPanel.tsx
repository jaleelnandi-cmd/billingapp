"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

export type AdminUser = {
  id: number;
  mobile: string;
  displayName: string;
  enabled: boolean;
};

export default function UsersPanel({
  selectedId,
  onDesign,
  onDeleted,
}: {
  selectedId: number | null;
  onDesign: (u: AdminUser) => void;
  onDeleted: (id: number) => void;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) setUsers((await res.json()).users);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function flash(type: "ok" | "err", text: string) {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  }

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, password, displayName }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return flash("err", data.error);
    flash("ok", `User ${mobile} created`);
    setMobile("");
    setPassword("");
    setDisplayName("");
    load();
  }

  async function patch(id: number, body: object, okText: string) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return flash("err", data.error || "Update failed");
    flash("ok", okText);
    load();
  }

  async function resetPassword(u: AdminUser) {
    const pwd = window.prompt(`New password for ${u.mobile} (min 6 characters):`);
    if (!pwd) return;
    await patch(u.id, { password: pwd }, `Password reset for ${u.mobile}`);
  }

  async function remove(u: AdminUser) {
    if (!window.confirm(`Delete user ${u.mobile} and all their bills? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    if (res.ok) {
      flash("ok", `Deleted ${u.mobile}`);
      onDeleted(u.id);
      load();
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold text-slate-950">Users</h2>
      <p className="mb-3 text-xs text-slate-600">Mobile number is the login ID.</p>

      <form onSubmit={createUser} className="mb-4 grid gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
        <input
          required
          inputMode="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="Mobile number (User ID)"
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <input
          required
          minLength={6}
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Set password (min 6)"
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Display name (optional)"
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <button disabled={busy} className="rounded-lg bg-blue-900 py-2.5 font-semibold text-white disabled:opacity-60">
          + Create user
        </button>
      </form>

      {msg && (
        <p
          className={`mb-3 rounded-lg px-3 py-2 text-sm font-medium ${
            msg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      <ul className="divide-y divide-slate-200">
        {users.length === 0 && <li className="py-4 text-center text-sm text-slate-500">No users yet.</li>}
        {users.map((u) => (
          <li key={u.id} className={`py-3 ${selectedId === u.id ? "rounded-lg bg-blue-50 px-2" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{u.mobile}</p>
                <p className="truncate text-xs text-slate-600">{u.displayName || "—"}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  u.enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                }`}
              >
                {u.enabled ? "Active" : "Disabled"}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
              <button onClick={() => onDesign(u)} className="rounded-md bg-blue-900 px-2.5 py-1.5 text-white">
                Design letterhead
              </button>
              <button
                onClick={() => patch(u.id, { enabled: !u.enabled }, u.enabled ? "User disabled" : "User enabled")}
                className="rounded-md bg-slate-200 px-2.5 py-1.5 text-slate-800"
              >
                {u.enabled ? "Disable" : "Enable"}
              </button>
              <button onClick={() => resetPassword(u)} className="rounded-md bg-amber-100 px-2.5 py-1.5 text-amber-900">
                Reset password
              </button>
              <button onClick={() => remove(u)} className="rounded-md bg-red-100 px-2.5 py-1.5 text-red-700">
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
