import { db, activityLogsTable } from "@workspace/db";
import type { AuthUser } from "./auth.js";

export async function logActivity(
  user: AuthUser,
  action: string,
  entity: string,
  entityId?: number,
  details?: string,
): Promise<void> {
  try {
    await db.insert(activityLogsTable).values({
      userId: user.id,
      username: user.username,
      userName: user.name,
      action,
      entity,
      entityId: entityId ?? null,
      details: details ?? null,
    });
  } catch {
    // non-fatal
  }
}
