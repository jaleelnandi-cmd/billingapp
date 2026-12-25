import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bills } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { createBill, loadBill } from "@/lib/billing";

export const dynamic = "force-dynamic";

/** Marks the current draft as final (after download/share) and starts a fresh draft. */
export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { finalizeId?: number };
  if (body.finalizeId) {
    await db
      .update(bills)
      .set({ status: "final", updatedAt: new Date() })
      .where(and(eq(bills.id, body.finalizeId), eq(bills.userId, session.userId)));
  }
  const id = await createBill(session.userId);
  const bill = await loadBill(id, session.userId);
  return Response.json({ bill }, { status: 201 });
}
