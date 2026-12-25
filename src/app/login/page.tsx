"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveAuth } from "@/lib/clientAuth";

export default function LoginPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      saveAuth({ role: "user", id: mobile.trim() });
      router.replace(data.role === "admin" ? "/admin" : "/bill");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-4 py-6">
      <form onSubmit={onSubmit} className="w-full rounded-2xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <div className="mb-4 flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-900 text-base font-bold text-white">B</div>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-950">BillPro</h1>
            <p className="text-xs text-slate-600">Sign in to create your bills</p>
          </div>
        </div>

        <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="mobile">
          Mobile number (User ID)
        </label>
        <input
          id="mobile"
          inputMode="tel"
          autoComplete="username"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          required
          className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
          placeholder="9876543210"
        />

        <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
        />

        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-lg bg-blue-900 text-sm font-semibold text-white active:scale-[0.99] disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-3 text-center">
        <Link href="/admin/login" className="text-xs text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline">
          Admin
        </Link>
      </div>
    </main>
  );
}
