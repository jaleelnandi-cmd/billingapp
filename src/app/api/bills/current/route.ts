import { getSession } from "@/lib/auth";
import { getOrCreateDraft, loadBill } from "@/lib/billing";

export const dynamic = "force-dynamic";

/** Returns the logged-in user's current draft bill (creating it if needed). */
export async function GET() {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = await getOrCreateDraft(session.userId);
  const bill = await loadBill(id, session.userId);
  if (!bill) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ bill });
}
