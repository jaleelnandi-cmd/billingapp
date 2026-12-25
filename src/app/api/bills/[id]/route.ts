import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bills } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { loadBill } from "@/lib/billing";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const bill = await loadBill(Number(id), session.userId);
  if (!bill) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ bill });
}

/** Update customer name and/or bill date (header fields). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { customerName?: string; billDate?: string };
  const patch: Partial<typeof bills.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.customerName === "string") patch.customerName = body.customerName.trim().slice(0, 200);
  if (typeof body.billDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.billDate)) {
    patch.billDate = body.billDate;
  }
  const [row] = await db
    .update(bills)
    .set(patch)
    .where(and(eq(bills.id, Number(id)), eq(bills.userId, session.userId)))
    .returning({ id: bills.id });
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });
  const bill = await loadBill(row.id, session.userId);
  return Response.json({ bill });
}
