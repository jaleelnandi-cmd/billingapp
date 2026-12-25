"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import InvoicePages, { PAGE_W, fmtMoney } from "@/components/InvoicePages";
import { buildBillPdf, pdfFileName } from "@/lib/pdf";
import { ROWS_PER_PAGE, type BillDto } from "@/lib/types";

type Busy = null | "download" | "share";

export default function PreviewPage() {
  const router = useRouter();
  const [bill, setBill] = useState<BillDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(0.5);
  const [confirmDownload, setConfirmDownload] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      router.replace("/bill");
      return;
    }
    fetch(`/api/bills/${id}`, { cache: "no-store" }).then(async (r) => {
      if (r.status === 401) return router.replace("/login");
      const d = await r.json();
      if (!r.ok) setMsg({ type: "err", text: d.error || "Bill not found" });
      else setBill(d.bill);
      setLoading(false);
    });
  }, [router]);

  // Scale the 794px A4 page to the measured width of the phone column (no horizontal overflow).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth - 16;
      setZoom(Math.max(0.3, Math.min(1, w / PAGE_W)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bill]);

  function flash(type: "ok" | "err", text: string) {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 5000);
  }

  function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function handleDownload() {
    if (!bill) return;
    setConfirmDownload(false);
    setBusy("download");
    try {
      const blob = await buildBillPdf(bill);
      downloadBlob(blob, pdfFileName(bill));
      setDone(true);
      flash("ok", "PDF downloaded to your phone.");
    } catch (e) { console.error(e); flash("err", e instanceof Error ? e.message : "Could not generate the PDF. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  function shareText(b: BillDto) {
    const total = b.items.reduce((s, i) => s + i.amount, 0);
    return `Bill No. ${b.billNumber}${b.customerName ? ` for ${b.customerName}` : ""}\nTotal: ₹ ${fmtMoney(total)}\nFrom ${b.displayName || b.mobile}`;
  }

  async function handleShare() {
    if (!bill) return;
    setBusy("share");
    try {
      const blob = await buildBillPdf(bill);
      const name = pdfFileName(bill);
      const file = new File([blob], name, { type: "application/pdf" });
      const text = shareText(bill);
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };

      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: `Bill ${bill.billNumber}`, text });
        setDone(true);
      } else {
        downloadBlob(blob, name);
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
        setDone(true);
        flash("ok", "PDF saved. Attach it in WhatsApp (file sharing isn't supported here).");
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") flash("err", "Sharing failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function startNewBill() {
    if (!bill) return;
    const res = await fetch("/api/bills/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finalizeId: bill.id }),
    });
    if (res.ok) router.replace("/bill");
  }

  if (loading) return <main className="grid min-h-dvh place-items-center text-sm text-slate-500">Preparing preview…</main>;
  if (!bill) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="mb-4 text-sm text-red-700">{msg?.text || "Bill not found"}</p>
          <button onClick={() => router.replace("/bill")} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white">
            Back to bill
          </button>
        </div>
      </main>
    );
  }

  const pages = Math.max(1, Math.ceil(bill.items.length / ROWS_PER_PAGE));
  const total = bill.items.reduce((s, i) => s + i.amount, 0);

  return (
    <main className="print-area flex min-h-dvh flex-col pt-3">
      <div className="no-print px-4">
        <p className="text-sm font-bold text-slate-900">Preview · Bill #{bill.billNumber}</p>
        <p className="text-[11px] text-slate-600">
          {pages} page(s) · {bill.items.length} item(s) · Total ₹ {fmtMoney(total)}
        </p>
      </div>

      {msg && (
        <p
          className={`no-print mx-4 mt-2 rounded-lg px-3 py-2 text-xs font-medium ${
            msg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      {/* A4 pages scaled to the phone width; scroll vertically through pages */}
      <div ref={stageRef} className="mt-3 w-full overflow-hidden px-2">
        <InvoicePages bill={bill} zoom={zoom} />
      </div>

      {done && (
        <div className="no-print px-4 pb-2">
          <button onClick={startNewBill} className="h-10 w-full rounded-lg bg-slate-900 text-sm font-semibold text-white">
            Start new bill (next number)
          </button>
        </div>
      )}

      {/* Bottom action bar, pinned to the bottom of the phone screen */}
      <nav className="no-print sticky bottom-0 z-30 mt-auto border-t border-slate-300 bg-white px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.12)]">
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => router.push(`/bill?id=${bill.id}`)}
            disabled={busy !== null}
            className="h-12 rounded-xl border-2 border-slate-800 bg-white text-xs font-bold text-slate-900 active:scale-[0.98] disabled:opacity-50"
          >
            ✎ Edit Bill
          </button>
          <button
            onClick={() => setConfirmDownload(true)}
            disabled={busy !== null}
            className="h-12 rounded-xl bg-blue-900 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            {busy === "download" ? "Creating…" : "⬇ Download PDF"}
          </button>
          <button
            onClick={handleShare}
            disabled={busy !== null}
            className="h-12 rounded-xl bg-emerald-600 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            {busy === "share" ? "Preparing…" : "↗ WhatsApp"}
          </button>
        </div>
      </nav>

      {confirmDownload && (
        <div className="no-print fixed inset-0 z-40 grid place-items-center bg-slate-950/60 p-4">
          <div className="w-full max-w-[340px] rounded-2xl bg-white p-4 shadow-2xl">
            <h2 className="text-base font-bold text-slate-950">Download PDF?</h2>
            <p className="mt-1 text-xs text-slate-600">
              Saves a {pages}-page PDF ({bill.items.length} item(s), {ROWS_PER_PAGE} rows per page) to your phone.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => setConfirmDownload(false)} className="h-11 rounded-lg bg-slate-200 text-sm font-semibold">
                Cancel
              </button>
              <button onClick={handleDownload} className="h-11 rounded-lg bg-blue-900 text-sm font-semibold text-white">
                Yes, download
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
