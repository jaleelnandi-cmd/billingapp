import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession, hashPassword } from "@/lib/auth";
import { normalizeLetterhead } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function adminOnly() {
  const session = await getSession();
  return session?.role === "admin";
}

export async function GET(_req: Request, ctx: Ctx) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  const [user] = await db.select().from(users).where(eq(users.id, Number(id))).limit(1);
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({
    user: {
      id: user.id,
      mobile: user.mobile,
      displayName: user.displayName,
      enabled: user.enabled,
      letterhead: normalizeLetterhead(user.letterheadConfig),
    },
  });
}

/**
 * PATCH body may contain any of: enabled, password (reset), displayName, letterhead.
 */
export async function PATCH(req: Request, ctx: Ctx) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as {
    enabled?: boolean;
    password?: string;
    displayName?: string;
    letterhead?: unknown;
  };

  const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
  if (typeof body.displayName === "string") patch.displayName = body.displayName.trim().slice(0, 120);
  if (body.password !== undefined) {
    if (body.password.length < 6) {
      return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }
    patch.passwordHash = await hashPassword(body.password);
  }
  if (body.letterhead !== undefined) {
    patch.letterheadConfig = normalizeLetterhead(body.letterhead);
  }

  const [updated] = await db
    .update(users)
    .set(patch)
    .where(eq(users.id, Number(id)))
    .returning({ id: users.id });
  if (!updated) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await adminOnly())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  await db.delete(users).where(eq(users.id, Number(id)));
  return Response.json({ ok: true });
}
