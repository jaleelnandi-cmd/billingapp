"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LetterheadView from "@/components/LetterheadView";
import ItemModal from "@/components/bill/ItemModal";
import { fmtMoney } from "@/components/InvoicePages";
import { ROWS_PER_PAGE, type BillDto, type BillItemDto } from "@/lib/types";

type ModalState = { mode: "add" } | { mode: "edit"; item: BillItemDto } | null;

export default function BillPage() {
  const router = useRouter();
  const [bill, setBill] = useState<BillDto | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const id = new URLSearchParams(window.location.search).get("id");
    const res = await fetch(id ? `/api/bills/${id}` : "/api/bills/current", { cache: "no-store" });
    if (res.status === 401) return router.replace("/login");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not load bill");
    } else {
      setBill(data.bill);
      setCustomerName(data.bill.customerName);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveHeader(patch: { customerName?: string; billDate?: string }) {
    if (!bill) return;
    const res = await fetch(`/api/bills/${bill.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) setBill(data.bill);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading) return <main className="grid min-h-screen place-items-center text-slate-500">Loading bill…</main>;
  if (!bill) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="mb-4 text-red-700">{error || "Bill not found"}</p>
          <button onClick={() => router.replace("/login")} className="rounded-xl bg-blue-900 px-4 py-2 font-semibold text-white">
            Back to login
          </button>
        </div>
      </main>
    );
  }

  const total = bill.items.reduce((s, i) => s + i.amount, 0);
  const pages = Math.max(1, Math.ceil(bill.items.length / ROWS_PER_PAGE));
  const card = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200";

  return (
    <main className="flex min-h-dvh flex-col pb-3">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div>
          <p className="text-xs text-slate-300">Logged in as {bill.mobile}</p>
          <p className="text-base font-bold">New Bill #{bill.billNumber}</p>
        </div>
        <button onClick={logout} className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">
          Logout
        </button>
      </header>

      <div className="grid gap-4 p-4">
        {/* Read-only letterhead designed by admin */}
        <section className={card}>
          <LetterheadView config={bill.letterhead} />
        </section>

        <section className={`${card} grid gap-3`}>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="cust">
              Customer name
            </label>
            <input
              id="cust"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              onBlur={() => customerName !== bill.customerName && saveHeader({ customerName })}
              placeholder="Enter customer name"
              className="w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">Bill no.</span>
              <div className="rounded-xl bg-slate-100 px-3 py-3 font-bold text-slate-900">{bill.billNumber}</div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="date">
                Date
              </label>
              <input
                id="date"
                type="date"
                value={bill.billDate}
                onChange={(e) => e.target.value && saveHeader({ billDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700"
              />
            </div>
          </div>
        </section>

        <section className={card}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-slate-950">Items</h2>
            <span className="text-xs font-semibold text-slate-600">
              {bill.items.length} item(s) · {pages} page(s)
            </span>
          </div>

          {bill.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No items yet. Tap <strong>+ Add Item</strong> below to start.
            </div>
          ) : (
            <ul className="overflow-hidden rounded-xl ring-1 ring-slate-200">
              <li className="grid grid-cols-[44px_1fr_auto] gap-2 bg-slate-800 px-3 py-2 text-xs font-bold text-white">
                <span>Sl</span>
                <span>Item</span>
                <span className="text-right">Amount</span>
              </li>
              {bill.items.map((it, idx) => (
                <li key={it.id}>
                  <button
                    onClick={() => setModal({ mode: "edit", item: it })}
                    className={`grid w-full grid-cols-[44px_1fr_auto] items-center gap-2 px-3 py-3 text-left ${
                      idx % 2 === 0 ? "bg-white" : "bg-slate-100"
                    } active:bg-blue-50`}
                  >
                    <span className="text-sm font-bold text-blue-900">{it.slNo}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-slate-900">{it.itemName}</span>
                      <span className="block text-xs text-slate-600">
                        {it.quantity} × ₹{fmtMoney(it.rate)}
                      </span>
                    </span>
                    <span className="text-right text-sm font-bold text-slate-900">₹ {fmtMoney(it.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {bill.items.length > 0 && <p className="mt-2 text-xs text-slate-500">Tap an item to edit or delete.</p>}
        </section>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </div>

      <div className="sticky bottom-0 z-30 mt-auto border-t border-slate-200 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mx-auto mb-2 flex max-w-xl items-center justify-between text-sm">
          <span className="text-slate-600">Total</span>
          <span className="text-lg font-extrabold text-slate-950">₹ {fmtMoney(total)}</span>
        </div>
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
          <button
            onClick={() => setModal({ mode: "add" })}
            className="h-12 rounded-xl border-2 border-blue-900 bg-white text-sm font-bold text-blue-900 active:scale-[0.99]"
          >
            + Add Item
          </button>
          <button
            onClick={() => router.push(`/bill/preview?id=${bill.id}`)}
            disabled={bill.items.length === 0}
            className="h-12 rounded-xl bg-emerald-600 text-sm font-bold text-white disabled:opacity-40 active:scale-[0.99]"
          >
            Finish ✓
          </button>
        </div>
      </div>

      {modal && (
        <ItemModal
          billId={bill.id}
          mode={modal.mode}
          item={modal.mode === "edit" ? modal.item : undefined}
          nextSlNo={bill.items.length + 1}
          onClose={() => setModal(null)}
          onChanged={(b) => {
            setBill(b);
            setCustomerName(b.customerName);
          }}
        />
      )}
    </main>
  );
}
