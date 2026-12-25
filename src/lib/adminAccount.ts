import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminAccount } from "@/db/schema";
import { adminCredentials, hashPassword, verifyPassword } from "@/lib/auth";

/** IDs accepted by Demo Admin until the first-time setup is completed. */
export const DEMO_ADMIN_IDS = ["admin", "9000000000"];
export const DEMO_ADMIN_PASSWORD = "admin123";

export type AdminState = { adminId: string; name: string; setupCompleted: boolean };

async function getRow() {
  const [row] = await db.select().from(adminAccount).where(eq(adminAccount.id, 1)).limit(1);
  return row ?? null;
}

/** Row exists only after the one-time setup has been saved. */
export async function getAdminState(): Promise<AdminState> {
  const row = await getRow();
  if (!row) return { adminId: "admin", name: "", setupCompleted: false };
  return { adminId: row.adminId, name: row.name, setupCompleted: row.setupCompleted };
}

export async function verifyAdminLogin(id: string, password: string): Promise<boolean> {
  const row = await getRow();
  if (row) {
    return id === row.adminId && (await verifyPassword(password, row.passwordHash));
  }
  // Setup not completed yet: demo credentials authenticate.
  const demoPwd = adminCredentials().password || DEMO_ADMIN_PASSWORD;
  return DEMO_ADMIN_IDS.includes(id) && password === demoPwd;
}

export async function verifyCurrentPassword(password: string): Promise<boolean> {
  const row = await getRow();
  if (!row) return password === (adminCredentials().password || DEMO_ADMIN_PASSWORD);
  return verifyPassword(password, row.passwordHash);
}

/** One-time setup: replaces demo credentials and marks setup complete. */
export async function completeAdminSetup(name: string, adminId: string, password: string) {
  const passwordHash = await hashPassword(password);
  await db
    .insert(adminAccount)
    .values({ id: 1, adminId, name, passwordHash, setupCompleted: true, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: adminAccount.id,
      set: { adminId, name, passwordHash, setupCompleted: true, updatedAt: new Date() },
    });
}

/** Profile edit after setup. Password is optional; pass undefined to keep the current one. */
export async function updateAdminProfile(name: string, adminId: string, password?: string) {
  const row = await getRow();
  const passwordHash = password ? await hashPassword(password) : row!.passwordHash;
  await db
    .update(adminAccount)
    .set({ adminId, name, passwordHash, updatedAt: new Date() })
    .where(eq(adminAccount.id, 1));
}
