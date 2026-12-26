"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import LetterheadView from "@/components/LetterheadView";
import ItemModal from "@/components/bill/ItemModal";
import { fmtMoney } from "@/components/InvoicePages";
import { ROWS_PER_PAGE, type BillDto, type BillItemDto } from "@/lib/types";
import { getSavedBills, saveBillLocally, type SavedBill } from "@/lib/localBillStorage";

type ModalState = { mode: "add" } | { mode: "edit"; item: BillItemDto } | null;
type DocType = "CASH_INVOICE" | "QUOTATION";

const DOC_TYPE_STORAGE_KEY = "sks_bill_doc_types_v1";

function loadDocTypes(): Record<string, DocType> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DOC_TYPE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveDocType(key: string, docType: DocType) {
  if (typeof window === "undefined" || !key) return;
  const current = loadDocTypes();
  current[key] = docType;
  localStorage.setItem(DOC_TYPE_STORAGE_KEY, JSON.stringify(current));
}

export default function BillPage() {
  const router = useRouter();
  const [bill, setBill] = useState<BillDto | null>(null);
  const [docType, setDocType] = useState<DocType>("CASH_INVOICE");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [billNoInput, setBillNoInput] = useState("");
  const [savedBills, setSavedBills] = useState<SavedBill[]>([]);
  const [showBillList, setShowBillList] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const persistSnapshot = useCallback(
    (targetBill: BillDto, name: string, mobile: string, customBillNo?: string, nextDocType?: DocType) => {
      const totalAmt = targetBill.items.reduce((s, i) => s + i.amount, 0);
      const billKey = String(customBillNo ?? targetBill.billNumber);
      const resolvedDocType = nextDocType ?? docType;
      saveDocType(String(targetBill.id), resolvedDocType);
      saveDocType(billKey, resolvedDocType);

      const updated = saveBillLocally({
        billNo: billKey,
        date: targetBill.billDate,
        customerName: name,
        customerMobile: mobile,
        items: targetBill.items.map((it) => ({
          id: it.id,
          slNo: it.slNo,
          name: it.itemName,
          qty: it.quantity,
          rate: it.rate,
          amount: it.amount,
        })),
        total: totalAmt,
        billId: targetBill.id,
        docType: resolvedDocType,
      } as any);
      setSavedBills(updated);
    },
    [docType]
  );

  const load = useCallback(async () => {
    setSavedBills(getSavedBills());
    const id = new URLSearchParams(window.location.search).get("id");
    const res = await fetch(id ? `/api/bills/${id}` : "/api/bills/current", { cache: "no-store" });
    if (res.status === 401) return router.replace("/login");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not load bill");
    } else {
      const b: BillDto = data.bill;
      setBill(b);
      setCustomerName(b.customerName || "");
      const billNoStr = String(b.billNumber ?? "");
      setBillNoInput(billNoStr);
      const localMatch = getSavedBills().find(
        (sb: any) => sb.billId === b.id || String(sb.billNo) === billNoStr
      );
      setCustomerMobile(localMatch?.customerMobile || "");
      const docMap = loadDocTypes();
      const savedType = (localMatch as any)?.docType || docMap[b.id] || docMap[billNoStr];
      if (savedType === "QUOTATION" || savedType === "CASH_INVOICE") {
        setDocType(savedType);
      }
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveHeader(patch: { customerName?: string; billDate?: string; billNumber?: string }) {
    if (!bill) return;
    const res = await fetch(`/api/bills/${bill.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) {
      setBill(data.bill);
      const nextNo = String(data.bill.billNumber ?? billNoInput);
      setBillNoInput(nextNo);
      persistSnapshot(data.bill, customerName, customerMobile, nextNo, docType);
    } else if (patch.billNumber !== undefined) {
      persistSnapshot(bill, customerName, customerMobile, patch.billNumber, docType);
      setNotice("Bill no. saved locally (server did not update number).");
      setTimeout(() => setNotice(""), 3500);
    }
  }

  function handleDocTypeChange(nextType: DocType) {
    setDocType(nextType);
    if (bill) {
      persistSnapshot(bill, customerName, customerMobile, billNoInput || String(bill.billNumber), nextType);
    }
  }

  function handleSelectSavedBill(sb: SavedBill & { billId?: string; docType?: DocType }) {
    setShowBillList(false);
    setBillNoInput(String(sb.billNo));
    setCustomerName(sb.customerName || "");
    setCustomerMobile(sb.customerMobile || "");
    if (sb.docType === "QUOTATION" || sb.docType === "CASH_INVOICE") {
      setDocType(sb.docType);
    }
    if (sb.billId) {
      router.push(`/bill?id=${encodeURIComponent(sb.billId)}`);
    } else if (bill) {
      setBill({
        ...bill,
        billDate: sb.date || bill.billDate,
        customerName: sb.customerName || "",
      });
      setNotice(`Loaded local snapshot for Bill #${sb.billNo}`);
      setTimeout(() => setNotice(""), 3500);
    }
  }

  const matchedBills = useMemo(() => {
    const q = billNoInput.trim().toLowerCase();
    if (!q) return savedBills.slice(0, 15);
    return savedBills.filter(
      (b) =>
        String(b.billNo).toLowerCase().includes(q) ||
        (b.customerName || "").toLowerCase().includes(q) ||
        (b.customerMobile || "").includes(q)
    );
  }, [billNoInput, savedBills]);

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
  const displayBillNo = billNoInput || String(bill.billNumber);
  const isQuotation = docType === "QUOTATION";
  const docNumberLabel = isQuotation ? "Quotation No." : "Cash Invoice No.";

  return (
    <main className="flex min-h-dvh flex-col pb-3">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div>
          <p className="text-xs text-slate-300">Logged in as {bill.mobile}</p>
          <p className="text-base font-bold">
            {isQuotation ? "Quotation" : "Cash Invoice"} #{displayBillNo}
          </p>
        </div>
        <button onClick={logout} className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">
          Logout
        </button>
      </header>

      <div className="grid gap-4 p-4">
        <section className={card}>
          <LetterheadView config={bill.letterhead} />
        </section>

        <section className={`${card} grid gap-3`}>
          {/* Simple inline row selector above customer name */}
          <div className="rounded-xl border-2 border-slate-900 bg-white px-3 py-2">
            <select
              aria-label="Document type"
              value={docType}
              onChange={(e) => handleDocTypeChange(e.target.value as DocType)}
              className="w-full cursor-pointer bg-transparent text-center text-lg font-extrabold tracking-wide text-slate-950 outline-none"
            >
              <option value="CASH_INVOICE">CASH INVOICE</option>
              <option value="QUOTATION">QUOTATION</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="cust">
              Customer name
            </label>
            <input
              id="cust"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              onBlur={() => {
                if (customerName !== bill.customerName) saveHeader({ customerName });
                persistSnapshot(bill, customerName, customerMobile, displayBillNo, docType);
              }}
              placeholder="Enter customer name"
              className="w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="cust-mobile">
              Customer mobile number
            </label>
            <input
              id="cust-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={15}
              value={customerMobile}
              onChange={(e) => setCustomerMobile(e.target.value.replace(/[^\d+ ]/g, ""))}
              onBlur={() => persistSnapshot(bill, customerName, customerMobile, displayBillNo, docType)}
              placeholder="Enter customer mobile number"
              className="w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="bill-no">
                {docNumberLabel}
              </label>
              <input
                id="bill-no"
                value={billNoInput}
                onFocus={() => setShowBillList(true)}
                onBlur={() => {
                  setTimeout(() => setShowBillList(false), 160);
                  const trimmed = billNoInput.trim();
                  if (trimmed && trimmed !== String(bill.billNumber)) {
                    saveHeader({ billNumber: trimmed });
                  }
                }}
                onChange={(e) => {
                  setBillNoInput(e.target.value);
                  setShowBillList(true);
                }}
                placeholder={docNumberLabel}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-bold text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
              />

              {showBillList && matchedBills.length > 0 && (
                <ul className="absolute left-0 right-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
                  {matchedBills.map((sb, i) => (
                    <li key={`${sb.billNo}-${i}`}>
                      <button
                        type="button"
                        onMouseDown={() => handleSelectSavedBill(sb as any)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-blue-50"
                      >
                        <span className="font-bold text-blue-900">#{sb.billNo}</span>
                        <span className="mx-2 truncate text-slate-700">{sb.customerName || "No name"}</span>
                        <span className="shrink-0 text-[11px] text-slate-500">{sb.date}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600" htmlFor="date">
                Date
              </label>
              <input
                id="date"
                type="date"
                value={bill.billDate}
                onChange={(e) => {
                  if (!e.target.value) return;
                  saveHeader({ billDate: e.target.value });
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            Local phone cache: {savedBills.length}/50 bills saved (oldest auto-deleted after 50).
          </p>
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

        {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">{notice}</p>}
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
            onClick={() => {
              persistSnapshot(bill, customerName, customerMobile, displayBillNo, docType);
              router.push(`/bill/preview?id=${bill.id}`);
            }}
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
            setCustomerName(b.customerName || "");
            const nextNo = String(b.billNumber ?? billNoInput);
            setBillNoInput(nextNo);
            persistSnapshot(b, b.customerName || customerName, customerMobile, nextNo, docType);
          }}
        />
      )}
    </main>
  );
}

