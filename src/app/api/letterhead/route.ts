import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { normalizeLetterhead } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Read-only letterhead for the logged-in user. */
export async function GET() {
  const session = await getSession();
  if (session?.role !== "user") return Response.json({ error: "Unauthorized" }, { status: 401 });
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({
    mobile: user.mobile,
    displayName: user.displayName,
    letterhead: normalizeLetterhead(user.letterheadConfig),
  });
}
