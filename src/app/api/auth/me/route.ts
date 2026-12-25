import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ role: null }, { status: 401 });
  if (session.role === "admin") return Response.json({ role: "admin" });
  return Response.json({ role: "user", mobile: session.mobile });
}
