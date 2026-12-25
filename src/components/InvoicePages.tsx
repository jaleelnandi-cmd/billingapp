import LetterheadView from "@/components/LetterheadView";
import { amountInWords } from "@/lib/words";
import { ROWS_PER_PAGE, type BillDto, type BillItemDto } from "@/lib/types";

export const PAGE_W = 794; // A4 @96dpi
export const PAGE_H = 1123;

export function fmtMoney(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function chunkRows(items: BillItemDto[]): BillItemDto[][] {
  const pages: BillItemDto[][] = [];
  for (let i = 0; i < items.length; i += ROWS_PER_PAGE) pages.push(items.slice(i, i + ROWS_PER_PAGE));
  if (pages.length === 0) pages.push([]);
  return pages;
}

const TH: React.CSSProperties = {
  background: "#1e293b",
  color: "#fff",
  fontSize: 12,
  fontWeight: 700,
  padding: "6px 6px",
  border: "1px solid #334155",
  textAlign: "center",
};

const TD: React.CSSProperties = {
  height: 28,
  padding: "0 6px",
  fontSize: 12,
  border: "1px solid #cbd5e1",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  color: "#0f172a",
};

export default function InvoicePages({
  bill,
  zoom = 1,
}: {
  bill: BillDto;
  zoom?: number;
}) {
  const pages = chunkRows(bill.items);
  const total = bill.items.reduce((s, i) => s + i.amount, 0);
  const totalPages = pages.length;

  return (
    <div className="invoice-pages">
      {pages.map((rows, pIdx) => {
        const isLast = pIdx === totalPages - 1;
        const slots: (BillItemDto | null)[] = [...rows];
        while (slots.length < ROWS_PER_PAGE) slots.push(null);

        return (
          <div
            key={pIdx}
            className="invoice-page"
            data-invoice-page
            style={{
              width: PAGE_W,
              height: PAGE_H,
              background: "#ffffff",
              padding: "34px 44px 30px",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              position: "relative",
              overflow: "hidden",
              margin: "0 auto 16px",
              boxShadow: zoom === 1 ? "none" : "0 4px 18px rgba(15,23,42,0.18)",
              zoom,
              pageBreakAfter: "always",
              breakAfter: "page",
            }}
          >
            <LetterheadView config={bill.letterhead} />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                marginTop: 10,
                marginBottom: 8,
                fontSize: 13,
                color: "#0f172a",
              }}
            >
              <div>
                <span style={{ color: "#475569" }}>Customer: </span>
                <strong>{bill.customerName || "—"}</strong>
              </div>
              <div style={{ textAlign: "right" }}>
                <div>
                  <span style={{ color: "#475569" }}>Bill No: </span>
                  <strong>{bill.billNumber}</strong>
                </div>
                <div>
                  <span style={{ color: "#475569" }}>Date: </span>
                  <strong>{fmtDate(bill.billDate)}</strong>
                </div>
              </div>
            </div>

            {/* Table stretches to fill available vertical space up to the footer */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
              <table
                style={{
                  width: "100%",
                  height: "100%",
                  borderCollapse: "collapse",
                  tableLayout: "fixed",
                }}
              >
                <colgroup>
                  <col style={{ width: 56 }} />
                  <col />
                  <col style={{ width: 70 }} />
                  <col style={{ width: 100 }} />
                  <col style={{ width: 120 }} />
                </colgroup>
                <thead>
                  <tr style={{ height: 32 }}>
                    <th style={TH}>Sl. No</th>
                    <th style={{ ...TH, textAlign: "left" }}>Item Name</th>
                    <th style={TH}>Qty</th>
                    <th style={TH}>Rate (₹)</th>
                    <th style={TH}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((it, i) => (
                    <tr
                      key={i}
                      style={{
                        height: 28,
                        background: i % 2 === 0 ? "#ffffff" : "#f1f5f9",
                      }}
                    >
                      <td style={{ ...TD, textAlign: "center" }}>{it ? it.slNo : ""}</td>
                      <td style={{ ...TD, textAlign: "left" }}>{it ? it.itemName : ""}</td>
                      <td style={{ ...TD, textAlign: "right" }}>{it ? it.quantity : ""}</td>
                      <td style={{ ...TD, textAlign: "right" }}>{it ? fmtMoney(it.rate) : ""}</td>
                      <td style={{ ...TD, textAlign: "right" }}>{it ? fmtMoney(it.amount) : ""}</td>
                    </tr>
                  ))}
                  {/* Final filler row stretches seamlessly to the bottom border */}
                  <tr style={{ height: "100%" }}>
                    <td style={{ border: "1px solid #cbd5e1", background: "#ffffff" }} />
                    <td style={{ border: "1px solid #cbd5e1", background: "#ffffff" }} />
                    <td style={{ border: "1px solid #cbd5e1", background: "#ffffff" }} />
                    <td style={{ border: "1px solid #cbd5e1", background: "#ffffff" }} />
                    <td style={{ border: "1px solid #cbd5e1", background: "#ffffff" }} />
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 0 }}>
              {isLast ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 16,
                      borderTop: "2px solid #0f172a",
                      paddingTop: 8,
                    }}
                  >
                    <div style={{ fontSize: 13, maxWidth: "62%" }}>
                      <span style={{ color: "#475569" }}>Amount in words: </span>
                      <strong>{amountInWords(total)}</strong>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, whiteSpace: "nowrap" }}>
                      Grand Total: ₹ {fmtMoney(total)}
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 46 }}>
                    <div style={{ textAlign: "center", width: 220, fontSize: 13 }}>
                      <div style={{ borderTop: "1px solid #0f172a", paddingTop: 4 }}>Authorized Signatory</div>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "right", fontSize: 12, color: "#475569", fontStyle: "italic" }}>
                  Continued on next page…
                </div>
              )}
              <div style={{ marginTop: 10, fontSize: 11, color: "#64748b" }}>
                Page {pIdx + 1} of {totalPages}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}