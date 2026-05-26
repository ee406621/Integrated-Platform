import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, requireRole, hashPassword } from "../lib/auth.js";

const router = Router();

router.use(authenticate);
router.use(requireRole("admin"));

const VALID_ROLES = ["admin", "manager", "cashier"] as const;
type Role = typeof VALID_ROLES[number];

router.get("/users", async (_req, res) => {
  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      role: usersTable.role,
      email: usersTable.email,
      active: usersTable.active,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .orderBy(usersTable.createdAt);
  res.json(users);
});

router.post("/users", async (req, res) => {
  const { username, password, name, role, email } = req.body as {
    username?: string; password?: string; name?: string;
    role?: string; email?: string;
  };
  if (!username?.trim() || !password || password.length < 6 || !name?.trim() || !VALID_ROLES.includes(role as Role)) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(usersTable)
    .values({ username: username.trim(), passwordHash, name: name.trim(), role: role as Role, email: email?.trim() || null, active: true })
    .returning({
      id: usersTable.id, username: usersTable.username, name: usersTable.name,
      role: usersTable.role, email: usersTable.email, active: usersTable.active, createdAt: usersTable.createdAt,
    });
  res.status(201).json(user);
});

router.patch("/users/:id", async (req, res) => {
  const id = Number(req.params["id"]);
  const { password, name, role, email, active } = req.body as {
    password?: string; name?: string; role?: string;
    email?: string | null; active?: boolean;
  };

  const updates: Record<string, unknown> = {};
  if (name?.trim()) updates["name"] = name.trim();
  if (role && VALID_ROLES.includes(role as Role)) updates["role"] = role;
  if (email !== undefined) updates["email"] = email?.trim() || null;
  if (active !== undefined) updates["active"] = active;
  if (password && password.length >= 6) updates["passwordHash"] = await hashPassword(password);

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "لا يوجد بيانات للتحديث" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, id))
    .returning({
      id: usersTable.id, username: usersTable.username, name: usersTable.name,
      role: usersTable.role, email: usersTable.email, active: usersTable.active, createdAt: usersTable.createdAt,
    });

  if (!user) { res.status(404).json({ error: "المستخدم غير موجود" }); return; }
  res.json(user);
});

router.delete("/users/:id", async (req, res) => {
  const id = Number(req.params["id"]);
  if (id === req.user?.id) {
    res.status(400).json({ error: "لا يمكنك حذف حسابك الخاص" });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.status(204).send();
});

export default router;
