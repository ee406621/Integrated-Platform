import { Router } from "express";
import { db, stockTransfersTable, stockTransferItemsTable, branchesTable, productsTable, branchInventoryTable, stockAlertsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router = Router();
router.use(authenticate);

async function getTransferFull(id: number) {
  const [t] = await db
    .select({
      id: stockTransfersTable.id,
      transferNumber: stockTransfersTable.transferNumber,
      fromBranchId: stockTransfersTable.fromBranchId,
      fromBranchName: branchesTable.name,
      toBranchId: stockTransfersTable.toBranchId,
      status: stockTransfersTable.status,
      requestedByName: stockTransfersTable.requestedByName,
      approvedByName: stockTransfersTable.approvedByName,
      notes: stockTransfersTable.notes,
      createdAt: stockTransfersTable.createdAt,
      updatedAt: stockTransfersTable.updatedAt,
    })
    .from(stockTransfersTable)
    .leftJoin(branchesTable, eq(stockTransfersTable.fromBranchId, branchesTable.id))
    .where(eq(stockTransfersTable.id, id));

  if (!t) return null;

  const items = await db.select().from(stockTransferItemsTable).where(eq(stockTransferItemsTable.transferId, id));
  return { ...t, items };
}

router.get("/stock-transfers", async (_req, res) => {
  const transfers = await db
    .select({
      id: stockTransfersTable.id,
      transferNumber: stockTransfersTable.transferNumber,
      fromBranchId: stockTransfersTable.fromBranchId,
      toBranchId: stockTransfersTable.toBranchId,
      status: stockTransfersTable.status,
      requestedByName: stockTransfersTable.requestedByName,
      approvedByName: stockTransfersTable.approvedByName,
      notes: stockTransfersTable.notes,
      createdAt: stockTransfersTable.createdAt,
    })
    .from(stockTransfersTable)
    .orderBy(desc(stockTransfersTable.createdAt));

  const withBranches = await Promise.all(transfers.map(async (t) => {
    const [from] = t.fromBranchId
      ? await db.select({ name: branchesTable.name }).from(branchesTable).where(eq(branchesTable.id, t.fromBranchId))
      : [{ name: "المخزن الرئيسي" }];
    const [to] = await db.select({ name: branchesTable.name }).from(branchesTable).where(eq(branchesTable.id, t.toBranchId));
    const items = await db.select().from(stockTransferItemsTable).where(eq(stockTransferItemsTable.transferId, t.id));
    return { ...t, fromBranchName: from?.name ?? "غير محدد", toBranchName: to?.name ?? "غير محدد", items };
  }));

  res.json(withBranches);
});

router.get("/stock-transfers/:id", async (req, res) => {
  const full = await getTransferFull(Number(req.params["id"]));
  if (!full) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  res.json(full);
});

router.post("/stock-transfers", async (req, res) => {
  const { fromBranchId, toBranchId, items, notes } = req.body as {
    fromBranchId?: number; toBranchId?: number;
    items?: Array<{ productId: number; requestedQty: number }>;
    notes?: string;
  };
  if (!toBranchId || !items?.length) {
    res.status(400).json({ error: "الفرع المستلم والمنتجات مطلوبة" }); return;
  }

  const transferNumber = `TRF-${Date.now()}`;
  const [transfer] = await db.insert(stockTransfersTable).values({
    transferNumber, fromBranchId: fromBranchId ?? null, toBranchId,
    status: "pending",
    requestedByUserId: req.user?.id ?? null,
    requestedByName: req.user?.name ?? "غير معروف",
    notes: notes ?? null,
  }).returning();

  for (const item of items) {
    const [prod] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, item.productId));
    await db.insert(stockTransferItemsTable).values({
      transferId: transfer.id,
      productId: item.productId,
      productName: prod?.name ?? String(item.productId),
      requestedQty: item.requestedQty,
    });
  }

  if (req.user) {
    await logActivity(req.user, "CREATE", "stock_transfer", transfer.id, `طلب نقل بضاعة ${transferNumber}`);
  }

  const full = await getTransferFull(transfer.id);
  res.status(201).json(full);
});

router.patch("/stock-transfers/:id/approve", async (req, res) => {
  if (!req.user?.isAdmin && !req.user?.permissions.manageInventory) {
    res.status(403).json({ error: "ليس لديك صلاحية الموافقة" }); return;
  }
  const id = Number(req.params["id"]);
  const { approvedItems } = req.body as { approvedItems?: Array<{ itemId: number; approvedQty: number }> };

  const [transfer] = await db.select().from(stockTransfersTable).where(eq(stockTransfersTable.id, id));
  if (!transfer) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  if (transfer.status !== "pending") { res.status(400).json({ error: "الطلب ليس في انتظار الموافقة" }); return; }

  if (approvedItems) {
    for (const ai of approvedItems) {
      await db.update(stockTransferItemsTable).set({ approvedQty: ai.approvedQty }).where(eq(stockTransferItemsTable.id, ai.itemId));
    }
  }

  const [updated] = await db.update(stockTransfersTable)
    .set({ status: "approved", approvedByUserId: req.user.id, approvedByName: req.user.name, updatedAt: new Date() })
    .where(eq(stockTransfersTable.id, id)).returning();

  if (req.user) await logActivity(req.user, "UPDATE", "stock_transfer", id, `وافق على طلب النقل ${transfer.transferNumber}`);
  res.json(updated);
});

router.patch("/stock-transfers/:id/complete", async (req, res) => {
  const id = Number(req.params["id"]);
  const [transfer] = await db.select().from(stockTransfersTable).where(eq(stockTransfersTable.id, id));
  if (!transfer) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  if (transfer.status !== "approved") { res.status(400).json({ error: "يجب الموافقة على الطلب أولاً" }); return; }

  const items = await db.select().from(stockTransferItemsTable).where(eq(stockTransferItemsTable.transferId, id));

  for (const item of items) {
    const qty = item.approvedQty ?? item.requestedQty;

    if (transfer.fromBranchId) {
      const [fromInv] = await db.select().from(branchInventoryTable)
        .where(and(eq(branchInventoryTable.branchId, transfer.fromBranchId), eq(branchInventoryTable.productId, item.productId)));
      if (fromInv) {
        await db.update(branchInventoryTable).set({ quantity: Math.max(0, fromInv.quantity - qty), updatedAt: new Date() })
          .where(eq(branchInventoryTable.id, fromInv.id));
      }
    }

    const [toInv] = await db.select().from(branchInventoryTable)
      .where(and(eq(branchInventoryTable.branchId, transfer.toBranchId), eq(branchInventoryTable.productId, item.productId)));
    if (toInv) {
      await db.update(branchInventoryTable).set({ quantity: toInv.quantity + qty, updatedAt: new Date() })
        .where(eq(branchInventoryTable.id, toInv.id));
    } else {
      await db.insert(branchInventoryTable).values({
        branchId: transfer.toBranchId, productId: item.productId, quantity: qty, minQuantity: 5,
      });
    }
  }

  await db.update(stockAlertsTable)
    .set({ status: "resolved" })
    .where(and(eq(stockAlertsTable.branchId, transfer.toBranchId), eq(stockAlertsTable.status, "pending")));

  const [updated] = await db.update(stockTransfersTable)
    .set({ status: "completed", updatedAt: new Date() })
    .where(eq(stockTransfersTable.id, id)).returning();

  if (req.user) await logActivity(req.user, "UPDATE", "stock_transfer", id, `اكتمل طلب النقل ${transfer.transferNumber}`);
  res.json(updated);
});

router.patch("/stock-transfers/:id/reject", async (req, res) => {
  if (!req.user?.isAdmin && !req.user?.permissions.manageInventory) {
    res.status(403).json({ error: "ليس لديك صلاحية الرفض" }); return;
  }
  const id = Number(req.params["id"]);
  const [updated] = await db.update(stockTransfersTable)
    .set({ status: "rejected", approvedByName: req.user!.name, updatedAt: new Date() })
    .where(eq(stockTransfersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  if (req.user) await logActivity(req.user, "UPDATE", "stock_transfer", id, `رفض طلب النقل`);
  res.json(updated);
});

export default router;
