import { getSession } from "@/lib/auth";
import { getAdminState, updateAdminProfile, verifyCurrentPassword } from "@/lib/adminAccount";

export const dynamic = "force-dynamic";

const ID_RE = /^[A-Za-z0-9+]{3,60}$/;

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json(await getAdminState());
}

/** Edit Admin Name / ID / Mobile and optionally password (requires current password). */
export async function PUT(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });
  const state = await getAdminState();
  if (!state.setupCompleted) {
    return Response.json({ error: "Complete the admin setup first" }, { status: 409 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    adminId?: string;
    password?: string;
    currentPassword?: string;
  };
  const name = (body.name ?? "").trim();
  const adminId = (body.adminId ?? "").trim();
  const password = body.password ?? "";

  if (!name || name.length > 120) return Response.json({ error: "Enter your name" }, { status: 400 });
  if (!ID_RE.test(adminId)) {
    return Response.json({ error: "Admin ID / Mobile must be 3–60 letters or digits" }, { status: 400 });
  }
  if (password) {
    if (password.length < 6) return Response.json({ error: "New password must be at least 6 characters" }, { status: 400 });
    if (!(await verifyCurrentPassword(body.currentPassword ?? ""))) {
      return Response.json({ error: "Current password is incorrect" }, { status: 400 });
    }
  }

  await updateAdminProfile(name, adminId, password || undefined);
  return Response.json({ ok: true, adminId, name });
}
