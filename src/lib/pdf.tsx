"use client";

import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import InvoicePages, { PAGE_H, PAGE_W } from "@/components/InvoicePages";
import type { BillDto } from "@/lib/types";

function sanitizeUnsupportedColors(doc: Document) {
  const all = doc.querySelectorAll<HTMLElement>("*");
  for (const el of all) {
    const cs = doc.defaultView?.getComputedStyle(el);
    if (!cs) continue;
    if (cs.color.includes("oklch") || cs.color.includes("lab")) {
      el.style.color = "#0f172a";
    }
    if (cs.backgroundColor.includes("oklch") || cs.backgroundColor.includes("lab")) {
      el.style.backgroundColor = "transparent";
    }
    if (cs.borderColor.includes("oklch") || cs.borderColor.includes("lab")) {
      el.style.borderColor = "#cbd5e1";
    }
  }
}

export async function buildBillPdf(bill: BillDto): Promise<Blob> {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-100000px";
  host.style.top = "0";
  host.style.width = `${PAGE_W}px`;
  document.body.appendChild(host);

  const root = createRoot(host);
  try {
    flushSync(() => root.render(<InvoicePages bill={bill} />));
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 200));

    const pages = Array.from(host.querySelectorAll<HTMLElement>("[data-invoice-page]"));
    if (pages.length === 0) {
      throw new Error("No [data-invoice-page] elements found.");
    }

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    const pageWmm = 210;
    const pageHmm = 297;

    for (let i = 0; i < pages.length; i++) {
      const canvas = await html2canvas(pages[i], {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        width: PAGE_W,
        height: PAGE_H,
        windowWidth: PAGE_W,
        onclone: (clonedDoc) => sanitizeUnsupportedColors(clonedDoc),
      });
      const img = canvas.toDataURL("image/jpeg", 0.95);
      if (i > 0) pdf.addPage("a4", "portrait");
      pdf.addImage(img, "JPEG", 0, 0, pageWmm, pageHmm, undefined, "FAST");
    }
    return pdf.output("blob");
  } finally {
    root.unmount();
    host.remove();
  }
}

export function pdfFileName(bill: BillDto): string {
  const safe = (bill.customerName || "customer").replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  return `Bill_${bill.billNumber}_${safe || "customer"}.pdf`;
}