"use client";

import { useEffect, useState } from "react";
import { ROWS_PER_PAGE, type BillDto, type BillItemDto } from "@/lib/types";
import { fmtMoney } from "@/components/InvoicePages";

type Props = {
  billId: number;
  mode: "add" | "edit";
  item?: BillItemDto;
  nextSlNo: number;
  onClose: () => void;
  onChanged: (bill: BillDto) => void;
};

/**
 * One-by-one item popup sized for a phone: header + scrolling body + pinned thumb-zone footer.
 * Step 1 enters fields with a live total; step 2 confirms or goes back to Edit/Fix.
 * In "add" mode, OK · Submit saves and advances to the next Sl. No.
 */
export default function ItemModal({ billId, mode, item, nextSlNo, onClose, onChanged }: Props) {
  const [slNo, setSlNo] = useState(item?.slNo ?? nextSlNo);
  const [name, setName] = useState(item?.itemName ?? "");
  const [qty, setQty] = useState(item ? String(item.quantity) : "");
  const [rate, setRate] = useState(item ? String(item.rate) : "");
  const [step, setStep] = useState<"edit" | "confirm">("edit");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const qtyN = Number(qty) || 0;
  const rateN = Number(rate) || 0;
  const total = Math.round(qtyN * rateN * 100) / 100;
  const page = Math.ceil(slNo / ROWS_PER_PAGE);
  const rowOnPage = ((slNo - 1) % ROWS_PER_PAGE) + 1;
  const atBreak = slNo % ROWS_PER_PAGE === 0;

  function review() {
    setError("");
    if (!name.trim()) return setError("Enter the item name");
    if (!(qtyN > 0)) return setError("Quantity must be greater than 0");
    if (!(rate !== "" && rateN >= 0)) return setError("Enter a valid rate");
    setStep("confirm");
  }

  async function submit() {
    setBusy(true);
    setError("");
    const payload = { itemName: name.trim(), quantity: qtyN, rate: rateN };
    const url = mode === "add" ? `/api/bills/${billId}/items` : `/api/bills/${billId}/items/${item!.id}`;
    const res = await fetch(url, {
      method: mode === "add" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setStep("edit");
      return setError(data.error || "Could not save item");
    }
    onChanged(data.bill);

    if (mode === "edit") return onClose();

    if (slNo % ROWS_PER_PAGE === 0) {
      setInfo(`Row ${ROWS_PER_PAGE} saved — page ${page} is full. Next item starts Page ${page + 1}.`);
    } else {
      setInfo(`Item ${slNo} saved ✓`);
    }
    setSlNo(slNo + 1);
    setName("");
    setQty("");
    setRate("");
    setStep("edit");
  }

  async function remove() {
    if (!item || !window.confirm(`Delete item ${item.slNo} (${item.itemName})?`)) return;
    setBusy(true);
    const res = await fetch(`/api/bills/${billId}/items/${item.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Delete failed");
    onChanged(data.bill);
    onClose();
  }

  const label = "mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600";
  const input =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200";

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60" role="dialog" aria-modal="true">
      <div className="flex max-h-[90dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-900 text-base font-extrabold text-white">
              {slNo}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-950">{mode === "add" ? `Sl. No ${slNo}` : `Edit Sl. No ${slNo}`}</p>
              <p className="text-[11px] text-slate-600">
                Page {page} · Row {rowOnPage} of {ROWS_PER_PAGE}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
            ✕
          </button>
        </div>

        {/* Scrolling body */}
        <div className="grid flex-1 content-start gap-3 overflow-y-auto px-4 py-3">
          {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{info}</p>}
          {atBreak && step === "edit" && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              ⚠ Row {ROWS_PER_PAGE} — page break. Items after this move to Page {page + 1}.
            </p>
          )}

          {step === "edit" ? (
            <>
              <div>
                <span className={label}>Item name</span>
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cement 50kg" className={input} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className={label}>Quantity</span>
                  <input type="number" inputMode="decimal" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" className={input} />
                </div>
                <div>
                  <span className={label}>Rate (₹)</span>
                  <input type="number" inputMode="decimal" min="0" step="any" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0.00" className={input} />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-white">
                <span className="text-xs font-semibold">Line total (Qty × Rate)</span>
                <span className="text-lg font-extrabold">₹ {fmtMoney(total)}</span>
              </div>
            </>
          ) : (
            <div className="grid gap-2.5 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Confirm item</p>
              <p className="break-words text-base font-bold text-slate-950">{name}</p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <p className="text-slate-500">Qty</p>
                  <p className="text-sm font-bold">{qtyN}</p>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <p className="text-slate-500">Rate</p>
                  <p className="text-sm font-bold">₹ {fmtMoney(rateN)}</p>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <p className="text-slate-500">Total</p>
                  <p className="text-sm font-bold">₹ {fmtMoney(total)}</p>
                </div>
              </div>
            </div>
          )}

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        </div>

        {/* Thumb-zone footer */}
        <div className="grid gap-2 border-t border-slate-200 bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          {step === "edit" ? (
            <div className="grid grid-cols-[1fr_1.4fr] gap-2">
              {mode === "edit" ? (
                <button onClick={remove} disabled={busy} className="h-12 rounded-xl bg-red-50 text-sm font-bold text-red-700">
                  Delete
                </button>
              ) : info ? (
                <button onClick={onClose} className="h-12 rounded-xl bg-slate-100 text-sm font-bold text-slate-800">
                  Done
                </button>
              ) : (
                <button onClick={onClose} className="h-12 rounded-xl bg-slate-100 text-sm font-bold text-slate-800">
                  Cancel
                </button>
              )}
              <button onClick={review} className="h-12 rounded-xl bg-blue-900 text-sm font-bold text-white active:scale-[0.99]">
                {mode === "add" ? "Review → OK" : "Review →"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setStep("edit")} disabled={busy} className="h-12 rounded-xl bg-slate-200 text-sm font-bold text-slate-900">
                ✎ Edit / Fix
              </button>
              <button onClick={submit} disabled={busy} className="h-12 rounded-xl bg-emerald-600 text-sm font-bold text-white disabled:opacity-60">
                {busy ? "Saving…" : mode === "add" ? "OK · Submit" : "Save changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
