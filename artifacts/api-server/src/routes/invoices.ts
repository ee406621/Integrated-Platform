import { Router, type IRouter } from "express";
import { eq, sql, and } from "drizzle-orm";
import { db, invoicesTable, invoiceItemsTable, productsTable, customersTable, suppliersTable } from "@workspace/db";
import {
  CreateInvoiceBody,
  UpdateInvoiceBody,
  GetInvoiceParams,
  UpdateInvoiceParams,
  DeleteInvoiceParams,
  ListInvoicesQueryParams,
} from "@workspace/api-zod";
import { requirePerm } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router: IRouter = Router();

async function getInvoiceWithItems(id: number) {
  const [invoice] = await db
    .select({
      id: invoicesTable.id,
      invoiceNumber: invoicesTable.invoiceNumber,
      type: invoicesTable.type,
      status: invoicesTable.status,
      customerId: invoicesTable.customerId,
      customerName: customersTable.name,
      supplierId: invoicesTable.supplierId,
      supplierName: suppliersTable.name,
      subtotal: sql<number>`${invoicesTable.subtotal}::numeric`,
      discount: sql<number>`${invoicesTable.discount}::numeric`,
      tax: sql<number>`${invoicesTable.tax}::numeric`,
      total: sql<number>`${invoicesTable.total}::numeric`,
      notes: invoicesTable.notes,
      createdAt: invoicesTable.createdAt,
    })
    .from(invoicesTable)
    .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
    .leftJoin(suppliersTable, eq(invoicesTable.supplierId, suppliersTable.id))
    .where(eq(invoicesTable.id, id));

  if (!invoice) return null;

  const items = await db
    .select({
      id: invoiceItemsTable.id,
      productId: invoiceItemsTable.productId,
      productName: productsTable.name,
      quantity: invoiceItemsTable.quantity,
      unitPrice: sql<number>`${invoiceItemsTable.unitPrice}::numeric`,
      total: sql<number>`${invoiceItemsTable.total}::numeric`,
    })
    .from(invoiceItemsTable)
    .leftJoin(productsTable, eq(invoiceItemsTable.productId, productsTable.id))
    .where(eq(invoiceItemsTable.invoiceId, id));

  return { ...invoice, items };
}

router.get("/invoices", requirePerm("viewInvoices"), async (req, res): Promise<void> => {
  const qp = ListInvoicesQueryParams.safeParse(req.query);
  const { type, customerId, status } = qp.success ? qp.data : {};

  const conditions = [];
  if (type) conditions.push(eq(invoicesTable.type, type));
  if (customerId) conditions.push(eq(invoicesTable.customerId, customerId));
  if (status) conditions.push(eq(invoicesTable.status, status));

  const invoices = await db
    .select({
      id: invoicesTable.id,
      invoiceNumber: invoicesTable.invoiceNumber,
      type: invoicesTable.type,
      status: invoicesTable.status,
      customerId: invoicesTable.customerId,
      customerName: customersTable.name,
      supplierId: invoicesTable.supplierId,
      supplierName: suppliersTable.name,
      subtotal: sql<number>`${invoicesTable.subtotal}::numeric`,
      discount: sql<number>`${invoicesTable.discount}::numeric`,
      tax: sql<number>`${invoicesTable.tax}::numeric`,
      total: sql<number>`${invoicesTable.total}::numeric`,
      notes: invoicesTable.notes,
      createdAt: invoicesTable.createdAt,
    })
    .from(invoicesTable)
    .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
    .leftJoin(suppliersTable, eq(invoicesTable.supplierId, suppliersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${invoicesTable.createdAt} DESC`);

  const withItems = await Promise.all(
    invoices.map(async (inv) => {
      const items = await db
        .select({
          id: invoiceItemsTable.id,
          productId: invoiceItemsTable.productId,
          productName: productsTable.name,
          quantity: invoiceItemsTable.quantity,
          unitPrice: sql<number>`${invoiceItemsTable.unitPrice}::numeric`,
          total: sql<number>`${invoiceItemsTable.total}::numeric`,
        })
        .from(invoiceItemsTable)
        .leftJoin(productsTable, eq(invoiceItemsTable.productId, productsTable.id))
        .where(eq(invoiceItemsTable.invoiceId, inv.id));
      return { ...inv, items };
    })
  );

  res.json(withItems);
});

router.post("/invoices", async (req, res): Promise<void> => {
  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { items, type, customerId, supplierId, discount = 0, tax = 0, notes } = parsed.data;
  const user = req.user!;

  if (type === "sale" && !user.isAdmin && !user.permissions.createSales) {
    res.status(403).json({ error: "ليس لديك صلاحية إنشاء فواتير مبيعات" });
    return;
  }
  if (type === "return" && !user.isAdmin && !user.permissions.createReturns) {
    res.status(403).json({ error: "ليس لديك صلاحية إنشاء فواتير مرتجعات" });
    return;
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const total = subtotal - discount + tax;
  const invoiceNumber = `INV-${Date.now()}`;

  const [invoice] = await db.insert(invoicesTable).values({
    invoiceNumber, type, status: "pending",
    customerId: customerId ?? null,
    supplierId: supplierId ?? null,
    subtotal: String(subtotal),
    discount: String(discount),
    tax: String(tax),
    total: String(total),
    notes: notes ?? null,
  }).returning();

  for (const item of items) {
    const itemTotal = item.unitPrice * item.quantity;
    await db.insert(invoiceItemsTable).values({
      invoiceId: invoice.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      total: String(itemTotal),
    });

    if (type === "sale") {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      if (product) {
        await db.update(productsTable).set({ quantity: Math.max(0, product.quantity - item.quantity) }).where(eq(productsTable.id, item.productId));
      }
    }
  }

  const typeLabel = type === "sale" ? "مبيعات" : type === "return" ? "مرتجع" : "شراء";
  await logActivity(user, "CREATE", "invoice", invoice.id,
    `أنشأ فاتورة ${typeLabel} رقم ${invoiceNumber} | الإجمالي: ${total.toFixed(2)}`);

  const full = await getInvoiceWithItems(invoice.id);
  res.status(201).json(full);
});

router.get("/invoices/:id", requirePerm("viewInvoices"), async (req, res): Promise<void> => {
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const invoice = await getInvoiceWithItems(params.data.id);
  if (!invoice) { res.status(404).json({ error: "الفاتورة غير موجودة" }); return; }
  res.json(invoice);
});

router.patch("/invoices/:id", requirePerm("viewInvoices"), async (req, res): Promise<void> => {
  const params = UpdateInvoiceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status) updateData.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.discount !== undefined) updateData.discount = String(parsed.data.discount);
  if (parsed.data.tax !== undefined) updateData.tax = String(parsed.data.tax);

  const [updated] = await db.update(invoicesTable).set(updateData).where(eq(invoicesTable.id, params.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "الفاتورة غير موجودة" }); return; }

  if (req.user) {
    await logActivity(req.user, "UPDATE", "invoice", updated.id, `عدّل فاتورة ${updated.invoiceNumber}`);
  }

  const full = await getInvoiceWithItems(updated.id);
  res.json(full);
});

router.delete("/invoices/:id", async (req, res): Promise<void> => {
  const params = DeleteInvoiceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [deleted] = await db.delete(invoicesTable).where(eq(invoicesTable.id, params.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "الفاتورة غير موجودة" }); return; }

  if (req.user) {
    await logActivity(req.user, "DELETE", "invoice", deleted.id, `حذف فاتورة ${deleted.invoiceNumber}`);
  }
  res.sendStatus(204);
});

export default router;
