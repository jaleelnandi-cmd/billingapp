"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import PasswordField from "@/components/PasswordField";
import { saveAuth } from "@/lib/clientAuth";

const DEMO_ID = "admin";
const DEMO_PWD = "admin123";

export default function AdminLoginPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already signed in as admin? Go straight to the dashboard.
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((d) => d.role === "admin" && router.replace("/admin"));
  }, [router]);

  async function attempt(id: string, pwd: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: id.trim(), password: pwd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign-in failed");
        return;
      }
      if (data.role !== "admin") {
        setError("This account is not an admin account");
        return;
      }
      saveAuth({ role: "admin", id: id.trim() });
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!adminId.trim() || !password) return setError("Enter your Admin ID and password");
    attempt(adminId, password);
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-4 py-6">
      <form onSubmit={onSubmit} noValidate className="w-full rounded-2xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-900">Admin</p>
          <h1 className="text-lg font-bold text-slate-950">Admin sign-in</h1>
        </div>

        <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="adminId">
          Admin ID / Mobile
        </label>
        <input
          id="adminId"
          autoComplete="username"
          inputMode="text"
          value={adminId}
          onChange={(e) => setAdminId(e.target.value)}
          className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
          placeholder="admin or 9000000000"
        />

        <div className="mb-4">
          <PasswordField id="adminPwd" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="h-11 w-full rounded-lg bg-blue-900 text-sm font-semibold text-white disabled:opacity-60">
          {loading ? "Signing in…" : "Sign in as Admin"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAdminId(DEMO_ID);
            setPassword(DEMO_PWD);
            attempt(DEMO_ID, DEMO_PWD);
          }}
          disabled={loading}
          className="mt-2 h-10 w-full rounded-lg border border-dashed border-blue-900 text-xs font-semibold text-blue-900 disabled:opacity-60"
        >
          ⚡ Demo Admin (admin / admin123)
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-500">Demo also accepts ID 9000000000 with admin123.</p>
      </form>

      <div className="mt-3 text-center">
        <Link href="/login" className="text-xs text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline">
          ← Back to user sign-in
        </Link>
      </div>
    </main>
  );
}
