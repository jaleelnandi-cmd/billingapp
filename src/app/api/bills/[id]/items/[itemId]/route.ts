import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { billItems, bills } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { loadBill, parseItemInput, recalcSlNos } from "@/lib/billing";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

async function ownItem(billId: number, itemId: number, userId: number) {
  const [row] = await db
    .select({ id: billItems.id })
    .from(billItems)
    .innerJoin(bills, eq(bills.id, billItems.billId))
    .where(and(eq(billItems.id, itemId), eq(billItems.billId, billId), eq(bills.userId, userId)))
    .limit(1);
  return row;
}

export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id, itemId } = await ctx.params;
  const billId = Number(id);
  if (!(await ownItem(billId, Number(itemId), session.userId))) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const parsed = parseItemInput(await req.json().catch(() => ({})));
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });

  await db
    .update(billItems)
    .set({
      itemName: parsed.itemName,
      quantity: String(parsed.quantity),
      rate: String(parsed.rate),
      amount: String(parsed.amount),
    })
    .where(eq(billItems.id, Number(itemId)));
  await db.update(bills).set({ updatedAt: new Date() }).where(eq(bills.id, billId));
  return Response.json({ bill: await loadBill(billId, session.userId) });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id, itemId } = await ctx.params;
  const billId = Number(id);
  if (!(await ownItem(billId, Number(itemId), session.userId))) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await db.delete(billItems).where(eq(billItems.id, Number(itemId)));
  await recalcSlNos(billId);
  await db.update(bills).set({ updatedAt: new Date() }).where(eq(bills.id, billId));
  return Response.json({ bill: await loadBill(billId, session.userId) });
}
