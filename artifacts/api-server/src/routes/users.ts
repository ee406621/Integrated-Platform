import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, requireAdmin, hashPassword } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router = Router();

router.use(authenticate);
router.use(requireAdmin);

router.get("/users", async (_req, res) => {
  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      role: usersTable.role,
      email: usersTable.email,
      active: usersTable.active,
      isAdmin: usersTable.isAdmin,
      canViewDashboard: usersTable.canViewDashboard,
      canViewReports: usersTable.canViewReports,
      canViewProducts: usersTable.canViewProducts,
      canManageProducts: usersTable.canManageProducts,
      canViewInventory: usersTable.canViewInventory,
      canManageInventory: usersTable.canManageInventory,
      canCreateSales: usersTable.canCreateSales,
      canCreateReturns: usersTable.canCreateReturns,
      canViewInvoices: usersTable.canViewInvoices,
      canManageCustomers: usersTable.canManageCustomers,
      canManageSuppliers: usersTable.canManageSuppliers,
      canManageUsers: usersTable.canManageUsers,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .orderBy(usersTable.createdAt);
  res.json(users);
});

router.post("/users", async (req, res) => {
  const { username, password, name, role, email, permissions } = req.body as {
    username?: string; password?: string; name?: string;
    role?: string; email?: string; permissions?: Record<string, boolean>;
  };

  if (!username?.trim() || !password || password.length < 6 || !name?.trim()) {
    res.status(400).json({ error: "بيانات غير صالحة — اسم المستخدم والاسم وكلمة المرور مطلوبة (6 أحرف على الأقل)" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const perms = permissions ?? {};

  const [user] = await db
    .insert(usersTable)
    .values({
      username: username.trim(),
      passwordHash,
      name: name.trim(),
      role: role?.trim() || "مستخدم",
      email: email?.trim() || null,
      active: true,
      isAdmin: false,
      canViewDashboard: perms["viewDashboard"] ?? true,
      canViewReports: perms["viewReports"] ?? false,
      canViewProducts: perms["viewProducts"] ?? true,
      canManageProducts: perms["manageProducts"] ?? false,
      canViewInventory: perms["viewInventory"] ?? false,
      canManageInventory: perms["manageInventory"] ?? false,
      canCreateSales: perms["createSales"] ?? false,
      canCreateReturns: perms["createReturns"] ?? false,
      canViewInvoices: perms["viewInvoices"] ?? false,
      canManageCustomers: perms["manageCustomers"] ?? false,
      canManageSuppliers: perms["manageSuppliers"] ?? false,
      canManageUsers: false,
    })
    .returning();

  if (req.user) {
    await logActivity(req.user, "CREATE", "user", user.id, `أضاف مستخدم جديد: ${user.username} (${user.name})`);
  }

  res.status(201).json(user);
});

router.patch("/users/:id", async (req, res) => {
  const id = Number(req.params["id"]);
  const { password, name, role, email, active, permissions } = req.body as {
    password?: string; name?: string; role?: string;
    email?: string | null; active?: boolean; permissions?: Record<string, boolean>;
  };

  const updates: Record<string, unknown> = {};
  if (name?.trim()) updates["name"] = name.trim();
  if (role !== undefined) updates["role"] = role;
  if (email !== undefined) updates["email"] = email?.trim() || null;
  if (active !== undefined) updates["active"] = active;
  if (password && password.length >= 6) updates["passwordHash"] = await hashPassword(password);

  if (permissions) {
    if ("viewDashboard" in permissions) updates["canViewDashboard"] = permissions["viewDashboard"];
    if ("viewReports" in permissions) updates["canViewReports"] = permissions["viewReports"];
    if ("viewProducts" in permissions) updates["canViewProducts"] = permissions["viewProducts"];
    if ("manageProducts" in permissions) updates["canManageProducts"] = permissions["manageProducts"];
    if ("viewInventory" in permissions) updates["canViewInventory"] = permissions["viewInventory"];
    if ("manageInventory" in permissions) updates["canManageInventory"] = permissions["manageInventory"];
    if ("createSales" in permissions) updates["canCreateSales"] = permissions["createSales"];
    if ("createReturns" in permissions) updates["canCreateReturns"] = permissions["createReturns"];
    if ("viewInvoices" in permissions) updates["canViewInvoices"] = permissions["viewInvoices"];
    if ("manageCustomers" in permissions) updates["canManageCustomers"] = permissions["manageCustomers"];
    if ("manageSuppliers" in permissions) updates["canManageSuppliers"] = permissions["manageSuppliers"];
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "لا يوجد بيانات للتحديث" });
    return;
  }

  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "المستخدم غير موجود" }); return; }

  if (req.user) {
    await logActivity(req.user, "UPDATE", "user", id, `عدّل المستخدم: ${user.username}`);
  }
  res.json(user);
});

router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params["id"]);
  if (id === req.user?.id) {
    res.status(400).json({ error: "لا يمكنك حذف حسابك الخاص" });
    return;
  }

  const [deleted] = await db.select({ username: usersTable.username, name: usersTable.name }).from(usersTable).where(eq(usersTable.id, id));
  await db.delete(usersTable).where(eq(usersTable.id, id));

  if (req.user && deleted) {
    await logActivity(req.user, "DELETE", "user", id, `حذف المستخدم: ${deleted.username} (${deleted.name})`);
  }
  res.status(204).send();
});

export default router;
