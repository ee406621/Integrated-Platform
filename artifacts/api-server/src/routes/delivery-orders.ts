import { Router } from "express";
import { db, deliveryOrdersTable, deliveryOrderItemsTable, branchesTable, stockAlertsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { authenticate } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router = Router();
router.use(authenticate);

async function getOrderFull(id: number) {
  const [order] = await db
    .select({
      id: deliveryOrdersTable.id,
      orderNumber: deliveryOrdersTable.orderNumber,
      branchId: deliveryOrdersTable.branchId,
      branchName: branchesTable.name,
      customerName: deliveryOrdersTable.customerName,
      customerPhone: deliveryOrdersTable.customerPhone,
      deliveryAddress: deliveryOrdersTable.deliveryAddress,
      status: deliveryOrdersTable.status,
      deliveryPersonName: deliveryOrdersTable.deliveryPersonName,
      deliveryPersonPhone: deliveryOrdersTable.deliveryPersonPhone,
      receivedByName: deliveryOrdersTable.receivedByName,
      reviewedByName: deliveryOrdersTable.reviewedByName,
      dispatchedAt: deliveryOrdersTable.dispatchedAt,
      deliveredAt: deliveryOrdersTable.deliveredAt,
      notes: deliveryOrdersTable.notes,
      subtotal: deliveryOrdersTable.subtotal,
      total: deliveryOrdersTable.total,
      createdAt: deliveryOrdersTable.createdAt,
      updatedAt: deliveryOrdersTable.updatedAt,
    })
    .from(deliveryOrdersTable)
    .leftJoin(branchesTable, eq(deliveryOrdersTable.branchId, branchesTable.id))
    .where(eq(deliveryOrdersTable.id, id));

  if (!order) return null;
  const items = await db.select().from(deliveryOrderItemsTable).where(eq(deliveryOrderItemsTable.orderId, id));
  return { ...order, items };
}

router.get("/delivery-orders", async (req, res) => {
  const { branchId, status } = req.query as { branchId?: string; status?: string };
  let query = db
    .select({
      id: deliveryOrdersTable.id,
      orderNumber: deliveryOrdersTable.orderNumber,
      branchId: deliveryOrdersTable.branchId,
      branchName: branchesTable.name,
      customerName: deliveryOrdersTable.customerName,
      customerPhone: deliveryOrdersTable.customerPhone,
      deliveryAddress: deliveryOrdersTable.deliveryAddress,
      status: deliveryOrdersTable.status,
      deliveryPersonName: deliveryOrdersTable.deliveryPersonName,
      total: deliveryOrdersTable.total,
      dispatchedAt: deliveryOrdersTable.dispatchedAt,
      deliveredAt: deliveryOrdersTable.deliveredAt,
      createdAt: deliveryOrdersTable.createdAt,
    })
    .from(deliveryOrdersTable)
    .leftJoin(branchesTable, eq(deliveryOrdersTable.branchId, branchesTable.id))
    .$dynamic();

  if (branchId) query = query.where(eq(deliveryOrdersTable.branchId, Number(branchId))) as typeof query;
  if (status) query = query.where(eq(deliveryOrdersTable.status, status)) as typeof query;

  const orders = await query.orderBy(desc(deliveryOrdersTable.createdAt));
  res.json(orders);
});

router.get("/delivery-orders/:id", async (req, res) => {
  const full = await getOrderFull(Number(req.params["id"]));
  if (!full) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
  res.json(full);
});

router.post("/delivery-orders", async (req, res) => {
  const { branchId, customerName, customerPhone, deliveryAddress, items, notes } = req.body as {
    branchId?: number; customerName?: string; customerPhone?: string;
    deliveryAddress?: string; items?: Array<{ productId?: number; productName: string; quantity: number; unitPrice: number }>;
    notes?: string;
  };
  if (!branchId || !customerName?.trim() || !deliveryAddress?.trim() || !items?.length) {
    res.status(400).json({ error: "الفرع، العميل، العنوان، والمنتجات مطلوبة" }); return;
  }

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const orderNumber = `DEL-${Date.now()}`;

  const [order] = await db.insert(deliveryOrdersTable).values({
    orderNumber, branchId,
    customerName: customerName.trim(),
    customerPhone: customerPhone?.trim() || null,
    deliveryAddress: deliveryAddress.trim(),
    status: "received",
    receivedByName: req.user?.name ?? null,
    notes: notes ?? null,
    subtotal: String(subtotal),
    total: String(subtotal),
  }).returning();

  for (const item of items) {
    const total = item.unitPrice * item.quantity;
    await db.insert(deliveryOrderItemsTable).values({
      orderId: order.id,
      productId: item.productId ?? null,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      total: String(total),
    });
  }

  if (req.user) {
    await logActivity(req.user, "CREATE", "delivery_order", order.id,
      `استلم طلب دليفري ${orderNumber} | عميل: ${customerName}`);
  }

  const full = await getOrderFull(order.id);
  res.status(201).json(full);
});

const STATUS_TRANSITIONS: Record<string, string[]> = {
  received: ["preparing"],
  preparing: ["reviewing"],
  reviewing: ["dispatched"],
  dispatched: ["delivered"],
  delivered: [],
  cancelled: [],
};

router.patch("/delivery-orders/:id/status", async (req, res) => {
  const id = Number(req.params["id"]);
  const { status, deliveryPersonName, deliveryPersonPhone, notes } = req.body as Record<string, any>;

  const [order] = await db.select().from(deliveryOrdersTable).where(eq(deliveryOrdersTable.id, id));
  if (!order) { res.status(404).json({ error: "الطلب غير موجود" }); return; }

  const allowed = STATUS_TRANSITIONS[order.status] ?? [];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: `لا يمكن الانتقال من ${order.status} إلى ${status}` }); return;
  }

  const updates: Record<string, unknown> = { status, updatedAt: new Date() };
  if (status === "reviewing" && req.user) updates["reviewedByName"] = req.user.name;
  if (status === "dispatched") {
    if (!deliveryPersonName?.trim()) { res.status(400).json({ error: "اسم الدليفري مطلوب عند الإرسال" }); return; }
    updates["deliveryPersonName"] = deliveryPersonName.trim();
    updates["deliveryPersonPhone"] = deliveryPersonPhone?.trim() || null;
    updates["dispatchedAt"] = new Date();
  }
  if (status === "delivered") updates["deliveredAt"] = new Date();
  if (notes) updates["notes"] = notes;

  const [updated] = await db.update(deliveryOrdersTable).set(updates).where(eq(deliveryOrdersTable.id, id)).returning();
  const statusLabel: Record<string, string> = {
    preparing: "تجهيز", reviewing: "مراجعة", dispatched: "تم الإرسال", delivered: "تم التسليم"
  };
  if (req.user) {
    await logActivity(req.user, "UPDATE", "delivery_order", id,
      `${order.orderNumber}: ${statusLabel[status] ?? status}`);
  }

  const full = await getOrderFull(id);
  res.json(full);
});

router.delete("/delivery-orders/:id", async (req, res) => {
  if (!req.user?.isAdmin) { res.status(403).json({ error: "للمدير فقط" }); return; }
  const id = Number(req.params["id"]);
  await db.delete(deliveryOrdersTable).where(eq(deliveryOrdersTable.id, id));
  res.status(204).send();
});

router.get("/stock-alerts", async (req, res) => {
  const alerts = await db
    .select({
      id: stockAlertsTable.id,
      branchId: stockAlertsTable.branchId,
      branchName: branchesTable.name,
      productId: stockAlertsTable.productId,
      productName: stockAlertsTable.productName,
      currentQty: stockAlertsTable.currentQty,
      minQty: stockAlertsTable.minQty,
      status: stockAlertsTable.status,
      transferId: stockAlertsTable.transferId,
      createdAt: stockAlertsTable.createdAt,
    })
    .from(stockAlertsTable)
    .leftJoin(branchesTable, eq(stockAlertsTable.branchId, branchesTable.id))
    .orderBy(desc(stockAlertsTable.createdAt));
  res.json(alerts);
});

export default router;
