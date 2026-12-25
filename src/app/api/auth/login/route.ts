import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { verifyAdminLogin } from "@/lib/adminAccount";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { mobile?: string; password?: string } | null;
  const mobile = (body?.mobile ?? "").trim();
  const password = body?.password ?? "";
  if (!mobile || !password) {
    return Response.json({ error: "Mobile number and password are required" }, { status: 400 });
  }

  if (await verifyAdminLogin(mobile, password)) {
    await setSessionCookie({ role: "admin" });
    return Response.json({ role: "admin" });
  }

  const [user] = await db.select().from(users).where(eq(users.mobile, mobile)).limit(1);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: "Invalid mobile number or password" }, { status: 401 });
  }
  if (!user.enabled) {
    return Response.json({ error: "This account is disabled. Contact your admin." }, { status: 403 });
  }
  await setSessionCookie({ role: "user", userId: user.id, mobile: user.mobile });
  return Response.json({ role: "user" });
}
