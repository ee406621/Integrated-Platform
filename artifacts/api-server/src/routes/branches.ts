import { Router } from "express";
import { db, branchesTable, branchInventoryTable, productsTable, usersTable, stockAlertsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router = Router();
router.use(authenticate);

router.get("/branches", async (_req, res) => {
  const branches = await db
    .select({
      id: branchesTable.id,
      name: branchesTable.name,
      code: branchesTable.code,
      type: branchesTable.type,
      hasDelivery: branchesTable.hasDelivery,
      address: branchesTable.address,
      phone: branchesTable.phone,
      managerId: branchesTable.managerId,
      managerName: usersTable.name,
      active: branchesTable.active,
      createdAt: branchesTable.createdAt,
    })
    .from(branchesTable)
    .leftJoin(usersTable, eq(branchesTable.managerId, usersTable.id))
    .orderBy(branchesTable.name);
  res.json(branches);
});

router.get("/branches/:id", async (req, res) => {
  const id = Number(req.params["id"]);
  const [branch] = await db
    .select({
      id: branchesTable.id,
      name: branchesTable.name,
      code: branchesTable.code,
      type: branchesTable.type,
      hasDelivery: branchesTable.hasDelivery,
      address: branchesTable.address,
      phone: branchesTable.phone,
      managerId: branchesTable.managerId,
      managerName: usersTable.name,
      active: branchesTable.active,
      createdAt: branchesTable.createdAt,
    })
    .from(branchesTable)
    .leftJoin(usersTable, eq(branchesTable.managerId, usersTable.id))
    .where(eq(branchesTable.id, id));
  if (!branch) { res.status(404).json({ error: "الفرع غير موجود" }); return; }
  res.json(branch);
});

router.post("/branches", async (req, res) => {
  if (!req.user?.isAdmin) { res.status(403).json({ error: "للمدير فقط" }); return; }
  const { name, code, type, hasDelivery, address, phone, managerId } = req.body as Record<string, any>;
  if (!name?.trim() || !code?.trim() || !type) {
    res.status(400).json({ error: "الاسم والكود والنوع مطلوبة" }); return;
  }
  const [branch] = await db.insert(branchesTable).values({
    name: name.trim(), code: code.trim().toUpperCase(), type,
    hasDelivery: hasDelivery ?? false,
    address: address?.trim() || null, phone: phone?.trim() || null,
    managerId: managerId ?? null, active: true,
  }).returning();
  if (req.user) await logActivity(req.user, "CREATE", "branch", branch.id, `أضاف فرع: ${branch.name} (${branch.code})`);
  res.status(201).json(branch);
});

router.patch("/branches/:id", async (req, res) => {
  if (!req.user?.isAdmin) { res.status(403).json({ error: "للمدير فقط" }); return; }
  const id = Number(req.params["id"]);
  const { name, hasDelivery, address, phone, managerId, active } = req.body as Record<string, any>;
  const updates: Record<string, unknown> = {};
  if (name?.trim()) updates["name"] = name.trim();
  if (hasDelivery !== undefined) updates["hasDelivery"] = hasDelivery;
  if (address !== undefined) updates["address"] = address?.trim() || null;
  if (phone !== undefined) updates["phone"] = phone?.trim() || null;
  if (managerId !== undefined) updates["managerId"] = managerId || null;
  if (active !== undefined) updates["active"] = active;
  const [branch] = await db.update(branchesTable).set(updates).where(eq(branchesTable.id, id)).returning();
  if (!branch) { res.status(404).json({ error: "الفرع غير موجود" }); return; }
  res.json(branch);
});

router.delete("/branches/:id", async (req, res) => {
  if (!req.user?.isAdmin) { res.status(403).json({ error: "للمدير فقط" }); return; }
  const id = Number(req.params["id"]);
  await db.delete(branchesTable).where(eq(branchesTable.id, id));
  res.status(204).send();
});

router.get("/branches/:id/inventory", async (req, res) => {
  const branchId = Number(req.params["id"]);
  const inventory = await db
    .select({
      id: branchInventoryTable.id,
      productId: branchInventoryTable.productId,
      productName: productsTable.name,
      productSku: productsTable.sku,
      quantity: branchInventoryTable.quantity,
      minQuantity: branchInventoryTable.minQuantity,
      unit: productsTable.unit,
      updatedAt: branchInventoryTable.updatedAt,
    })
    .from(branchInventoryTable)
    .leftJoin(productsTable, eq(branchInventoryTable.productId, productsTable.id))
    .where(eq(branchInventoryTable.branchId, branchId))
    .orderBy(productsTable.name);
  res.json(inventory);
});

router.post("/branches/:id/inventory/adjust", async (req, res) => {
  const branchId = Number(req.params["id"]);
  const { productId, quantity, minQuantity } = req.body as Record<string, any>;
  if (!productId || quantity === undefined) {
    res.status(400).json({ error: "المنتج والكمية مطلوبان" }); return;
  }

  const [existing] = await db.select()
    .from(branchInventoryTable)
    .where(and(eq(branchInventoryTable.branchId, branchId), eq(branchInventoryTable.productId, productId)));

  let record;
  if (existing) {
    [record] = await db.update(branchInventoryTable)
      .set({ quantity, ...(minQuantity !== undefined ? { minQuantity } : {}), updatedAt: new Date() })
      .where(eq(branchInventoryTable.id, existing.id)).returning();
  } else {
    [record] = await db.insert(branchInventoryTable)
      .values({ branchId, productId, quantity, minQuantity: minQuantity ?? 5 }).returning();
  }

  const [prod] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, productId));
  if (req.user) {
    await logActivity(req.user, "INVENTORY_ADJUST", "branch_inventory", record.id,
      `تعديل مخزون فرع ${branchId} | المنتج: ${prod?.name ?? productId} | الكمية: ${quantity}`);
  }

  if (record.quantity <= record.minQuantity) {
    const existing_alert = await db.select().from(stockAlertsTable)
      .where(and(eq(stockAlertsTable.branchId, branchId), eq(stockAlertsTable.productId, productId), eq(stockAlertsTable.status, "pending")));
    if (existing_alert.length === 0) {
      await db.insert(stockAlertsTable).values({
        branchId, productId, productName: prod?.name ?? String(productId),
        currentQty: record.quantity, minQty: record.minQuantity, status: "pending",
      });
    }
  }

  res.json(record);
});

export default router;
