import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { billItems, bills } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { loadBill } from "@/lib/billing";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

import { parseItemInput } from "@/lib/billing";

async function ownDraft(billId: number, userId: number) {
  const [b] = await db
    .select({ id: bills.id, status: bills.status })
    .from(bills)
    .where(and(eq(bills.id, billId), eq(bills.userId, userId)))
    .limit(1);
  return b;
}

/** Add a new item at the next Sl. No. */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const billId = Number(id);
  const bill = await ownDraft(billId, session.userId);
  if (!bill) return Response.json({ error: "Not found" }, { status: 404 });

  const parsed = parseItemInput(await req.json().catch(() => ({})));
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });

  const [m] = await db
    .select({ m: max(billItems.slNo) })
    .from(billItems)
    .where(eq(billItems.billId, billId));
  const slNo = (m?.m ?? 0) + 1;

  await db.insert(billItems).values({
    billId,
    slNo,
    itemName: parsed.itemName,
    quantity: String(parsed.quantity),
    rate: String(parsed.rate),
    amount: String(parsed.amount),
  });
  await db.update(bills).set({ updatedAt: new Date(), status: "draft" }).where(eq(bills.id, billId));
  return Response.json({ bill: await loadBill(billId, session.userId) }, { status: 201 });
}
