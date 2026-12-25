import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession, hashPassword } from "@/lib/auth";
import { DEFAULT_LETTERHEAD } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
  const rows = await db
    .select({
      id: users.id,
      mobile: users.mobile,
      displayName: users.displayName,
      enabled: users.enabled,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.mobile));
  return Response.json({ users: rows });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as
    | { mobile?: string; password?: string; displayName?: string }
    | null;
  const mobile = (body?.mobile ?? "").replace(/\s+/g, "");
  const password = body?.password ?? "";
  if (!/^\+?\d{10,15}$/.test(mobile)) {
    return Response.json({ error: "Enter a valid mobile number (10–15 digits)" }, { status: 400 });
  }
  if (password.length < 6) {
    return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  try {
    const [row] = await db
      .insert(users)
      .values({
        mobile,
        passwordHash: await hashPassword(password),
        displayName: (body?.displayName ?? "").trim(),
        letterheadConfig: DEFAULT_LETTERHEAD,
      })
      .returning({ id: users.id, mobile: users.mobile });
    return Response.json({ user: row }, { status: 201 });
  } catch {
    return Response.json({ error: "A user with this mobile number already exists" }, { status: 409 });
  }
}
