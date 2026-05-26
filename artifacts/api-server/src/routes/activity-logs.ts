import { Router } from "express";
import { db, activityLogsTable } from "@workspace/db";
import { desc, eq, and, gte } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";

const router = Router();

router.get("/activity-logs", authenticate, async (req, res) => {
  const user = req.user!;
  if (!user.isAdmin && !user.permissions.viewReports) {
    res.status(403).json({ error: "ليس لديك صلاحية مشاهدة سجل النشاطات" });
    return;
  }

  const { userId, entity, days } = req.query as {
    userId?: string; entity?: string; days?: string;
  };

  let query = db
    .select()
    .from(activityLogsTable)
    .$dynamic();

  if (userId) {
    query = query.where(eq(activityLogsTable.userId, Number(userId))) as typeof query;
  }
  if (entity) {
    query = query.where(eq(activityLogsTable.entity, entity)) as typeof query;
  }
  if (days) {
    const since = new Date();
    since.setDate(since.getDate() - Number(days));
    query = query.where(gte(activityLogsTable.createdAt, since)) as typeof query;
  }

  const logs = await query.orderBy(desc(activityLogsTable.createdAt)).limit(500);
  res.json(logs);
});

export default router;
