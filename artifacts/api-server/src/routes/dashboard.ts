import { Router, type IRouter } from "express";
import { eq, sql, lte, desc } from "drizzle-orm";
import { db, productsTable, customersTable, suppliersTable, invoicesTable, invoiceItemsTable, categoriesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [totalProducts] = await db.select({ count: sql<number>`COUNT(*)` }).from(productsTable);
  const [totalCustomers] = await db.select({ count: sql<number>`COUNT(*)` }).from(customersTable);
  const [totalSuppliers] = await db.select({ count: sql<number>`COUNT(*)` }).from(suppliersTable);
  const [totalInvoices] = await db.select({ count: sql<number>`COUNT(*)` }).from(invoicesTable);
  const [lowStockCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(productsTable).where(lte(productsTable.quantity, productsTable.minQuantity));

  const [revenueResult] = await db
    .select({ total: sql<number>`COALESCE(SUM(total::numeric), 0)` })
    .from(invoicesTable)
    .where(eq(invoicesTable.type, "sale"));

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [monthlyRevResult] = await db
    .select({ total: sql<number>`COALESCE(SUM(total::numeric), 0)` })
    .from(invoicesTable)
    .where(sql`type = 'sale' AND created_at >= ${monthStart.toISOString()}`);

  const [monthlyPurchResult] = await db
    .select({ total: sql<number>`COALESCE(SUM(total::numeric), 0)` })
    .from(invoicesTable)
    .where(sql`type = 'purchase' AND created_at >= ${monthStart.toISOString()}`);

  res.json({
    totalProducts: Number(totalProducts?.count ?? 0),
    totalCustomers: Number(totalCustomers?.count ?? 0),
    totalSuppliers: Number(totalSuppliers?.count ?? 0),
    totalRevenue: Number(revenueResult?.total ?? 0),
    totalInvoices: Number(totalInvoices?.count ?? 0),
    lowStockCount: Number(lowStockCount?.count ?? 0),
    monthlyRevenue: Number(monthlyRevResult?.total ?? 0),
    monthlyPurchases: Number(monthlyPurchResult?.total ?? 0),
  });
});

router.get("/dashboard/low-stock", async (_req, res): Promise<void> => {
  const products = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      sku: productsTable.sku,
      barcode: productsTable.barcode,
      description: productsTable.description,
      price: sql<number>`${productsTable.price}::numeric`,
      costPrice: sql<number>`${productsTable.costPrice}::numeric`,
      quantity: productsTable.quantity,
      minQuantity: productsTable.minQuantity,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      unit: productsTable.unit,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(lte(productsTable.quantity, productsTable.minQuantity))
    .orderBy(productsTable.quantity);
  res.json(products);
});

router.get("/dashboard/recent-invoices", async (_req, res): Promise<void> => {
  const invoices = await db
    .select({
      id: invoicesTable.id,
      invoiceNumber: invoicesTable.invoiceNumber,
      type: invoicesTable.type,
      status: invoicesTable.status,
      customerId: invoicesTable.customerId,
      customerName: customersTable.name,
      supplierId: invoicesTable.supplierId,
      total: sql<number>`${invoicesTable.total}::numeric`,
      subtotal: sql<number>`${invoicesTable.subtotal}::numeric`,
      discount: sql<number>`${invoicesTable.discount}::numeric`,
      tax: sql<number>`${invoicesTable.tax}::numeric`,
      notes: invoicesTable.notes,
      createdAt: invoicesTable.createdAt,
    })
    .from(invoicesTable)
    .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
    .orderBy(desc(invoicesTable.createdAt))
    .limit(10);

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
      return { ...inv, items, supplierName: null };
    })
  );

  res.json(withItems);
});

router.get("/dashboard/sales-by-category", async (_req, res): Promise<void> => {
  const result = await db
    .select({
      categoryName: categoriesTable.name,
      totalSales: sql<number>`COUNT(${invoiceItemsTable.id})`,
      totalAmount: sql<number>`COALESCE(SUM(${invoiceItemsTable.total}::numeric), 0)`,
    })
    .from(invoiceItemsTable)
    .innerJoin(invoicesTable, eq(invoiceItemsTable.invoiceId, invoicesTable.id))
    .innerJoin(productsTable, eq(invoiceItemsTable.productId, productsTable.id))
    .innerJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(invoicesTable.type, "sale"))
    .groupBy(categoriesTable.name)
    .orderBy(sql`COALESCE(SUM(${invoiceItemsTable.total}::numeric), 0) DESC`);

  res.json(result);
});

export default router;
