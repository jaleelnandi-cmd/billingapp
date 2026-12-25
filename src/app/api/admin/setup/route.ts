import { getSession } from "@/lib/auth";
import { completeAdminSetup, getAdminState } from "@/lib/adminAccount";

export const dynamic = "force-dynamic";

const ID_RE = /^[A-Za-z0-9+]{3,60}$/;

/** One-time first-time admin setup. Only allowed while setupCompleted is false. */
export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Sign in as admin first" }, { status: 403 });
  if ((await getAdminState()).setupCompleted) {
    return Response.json({ error: "Setup is already complete" }, { status: 409 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    adminId?: string;
    password?: string;
    confirmPassword?: string;
  };
  const name = (body.name ?? "").trim();
  const adminId = (body.adminId ?? "").trim();
  const password = body.password ?? "";

  if (!name) return Response.json({ error: "Enter the admin name" }, { status: 400 });
  if (!ID_RE.test(adminId)) {
    return Response.json({ error: "Admin ID / Mobile must be 3–60 letters or digits" }, { status: 400 });
  }
  if (password.length < 6) return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  if (password !== body.confirmPassword) return Response.json({ error: "Passwords do not match" }, { status: 400 });

  await completeAdminSetup(name, adminId, password);
  return Response.json({ ok: true, adminId, name, setupCompleted: true });
}
