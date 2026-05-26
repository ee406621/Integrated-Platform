import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, checkPassword, hashPassword, buildPermissions, authenticate } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router = Router();

async function ensureDefaultAdmin() {
  const existing = await db.select().from(usersTable).limit(1);
  if (existing.length === 0) {
    const hash = await hashPassword("admin123");
    await db.insert(usersTable).values({
      username: "admin",
      passwordHash: hash,
      name: "مدير النظام",
      role: "admin",
      email: null,
      active: true,
      isAdmin: true,
      canViewDashboard: true, canViewReports: true, canViewProducts: true,
      canManageProducts: true, canViewInventory: true, canManageInventory: true,
      canCreateSales: true, canCreateReturns: true, canViewInvoices: true,
      canManageCustomers: true, canManageSuppliers: true, canManageUsers: true,
    });
  }
}

ensureDefaultAdmin().catch(() => {});

router.post("/auth/login", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username?.trim() || !password?.trim()) {
    res.status(400).json({ error: "يرجى إدخال اسم المستخدم وكلمة المرور" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username.trim())).limit(1);

  if (!user || !user.active) {
    res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    return;
  }

  const valid = await checkPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    return;
  }

  const permissions = buildPermissions(user);
  const authUser = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    email: user.email,
    isAdmin: user.isAdmin,
    permissions,
  };

  await logActivity(authUser, "LOGIN", "auth", undefined, "تسجيل دخول");

  const token = signToken(authUser);
  res.json({ token, user: authUser });
});

router.get("/auth/me", authenticate, (req, res) => {
  res.json(req.user);
});

router.post("/auth/logout", authenticate, async (req, res) => {
  if (req.user) await logActivity(req.user, "LOGOUT", "auth", undefined, "تسجيل خروج");
  res.json({ success: true });
});

export default router;
