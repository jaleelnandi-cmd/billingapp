import { and, asc, desc, eq, max, sql } from "drizzle-orm";
import { db } from "@/db";
import { billItems, bills, users } from "@/db/schema";
import { normalizeLetterhead, type BillDto } from "@/lib/types";

export function parseItemInput(body: unknown) {
  const b = (body ?? {}) as { itemName?: string; quantity?: number | string; rate?: number | string };
  const itemName = (b.itemName ?? "").toString().trim();
  const quantity = Number(b.quantity);
  const rate = Number(b.rate);
  if (!itemName) return { error: "Item name is required" } as const;
  if (!Number.isFinite(quantity) || quantity <= 0) return { error: "Quantity must be greater than 0" } as const;
  if (!Number.isFinite(rate) || rate < 0) return { error: "Rate must be 0 or more" } as const;
  const amount = Math.round(quantity * rate * 100) / 100;
  return { itemName: itemName.slice(0, 300), quantity, rate, amount } as const;
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export async function loadBill(billId: number, userId: number): Promise<BillDto | null> {
  const [bill] = await db
    .select()
    .from(bills)
    .where(and(eq(bills.id, billId), eq(bills.userId, userId)))
    .limit(1);
  if (!bill) return null;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return null;

  const items = await db
    .select()
    .from(billItems)
    .where(eq(billItems.billId, bill.id))
    .orderBy(asc(billItems.slNo));

  return {
    id: bill.id,
    billNumber: bill.billNumber,
    customerName: bill.customerName,
    billDate: bill.billDate,
    status: bill.status === "final" ? "final" : "draft",
    mobile: user.mobile,
    displayName: user.displayName,
    letterhead: normalizeLetterhead(user.letterheadConfig),
    items: items.map((i) => ({
      id: i.id,
      slNo: i.slNo,
      itemName: i.itemName,
      quantity: Number(i.quantity),
      rate: Number(i.rate),
      amount: Number(i.amount),
    })),
  };
}

export async function createBill(userId: number): Promise<number> {
  const [row] = await db
    .select({ m: max(bills.billNumber) })
    .from(bills)
    .where(eq(bills.userId, userId));
  const next = (row?.m ?? 0) + 1;
  const [created] = await db
    .insert(bills)
    .values({ userId, billNumber: next, billDate: todayIso(), status: "draft" })
    .returning({ id: bills.id });
  return created.id;
}

/** Returns the user's latest draft, creating one if none exists. */
export async function getOrCreateDraft(userId: number): Promise<number> {
  const [draft] = await db
    .select({ id: bills.id })
    .from(bills)
    .where(and(eq(bills.userId, userId), eq(bills.status, "draft")))
    .orderBy(desc(bills.billNumber))
    .limit(1);
  if (draft) return draft.id;
  return createBill(userId);
}

export async function recalcSlNos(billId: number) {
  // Re-sequence Sl. No so that items are always 1, 2, 3 ... in order.
  const rows = await db
    .select({ id: billItems.id })
    .from(billItems)
    .where(eq(billItems.billId, billId))
    .orderBy(asc(billItems.slNo), asc(billItems.id));
  for (let i = 0; i < rows.length; i++) {
    await db
      .update(billItems)
      .set({ slNo: i + 1 })
      .where(eq(billItems.id, rows[i].id));
  }
  await db.execute(sql`select 1`);
}
