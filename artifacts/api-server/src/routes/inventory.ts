import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, inventoryTransactionsTable, productsTable, suppliersTable } from "@workspace/db";
import {
  CreateInventoryTransactionBody,
  ListInventoryTransactionsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory", async (req, res): Promise<void> => {
  const qp = ListInventoryTransactionsQueryParams.safeParse(req.query);
  const { productId, type } = qp.success ? qp.data : {};

  let query = db
    .select({
      id: inventoryTransactionsTable.id,
      productId: inventoryTransactionsTable.productId,
      productName: productsTable.name,
      type: inventoryTransactionsTable.type,
      quantity: inventoryTransactionsTable.quantity,
      notes: inventoryTransactionsTable.notes,
      supplierId: inventoryTransactionsTable.supplierId,
      supplierName: suppliersTable.name,
      createdAt: inventoryTransactionsTable.createdAt,
    })
    .from(inventoryTransactionsTable)
    .leftJoin(productsTable, eq(inventoryTransactionsTable.productId, productsTable.id))
    .leftJoin(suppliersTable, eq(inventoryTransactionsTable.supplierId, suppliersTable.id))
    .$dynamic();

  if (productId) {
    query = query.where(eq(inventoryTransactionsTable.productId, productId));
  } else if (type) {
    query = query.where(eq(inventoryTransactionsTable.type, type));
  }

  const transactions = await query.orderBy(sql`${inventoryTransactionsTable.createdAt} DESC`);
  res.json(transactions);
});

router.post("/inventory", async (req, res): Promise<void> => {
  const parsed = CreateInventoryTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { productId, type, quantity } = parsed.data;

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  let newQuantity = product.quantity;
  if (type === "in") {
    newQuantity += quantity;
  } else if (type === "out") {
    newQuantity = Math.max(0, newQuantity - quantity);
  } else if (type === "adjustment") {
    newQuantity = quantity;
  }

  await db.update(productsTable).set({ quantity: newQuantity }).where(eq(productsTable.id, productId));

  const [transaction] = await db.insert(inventoryTransactionsTable).values(parsed.data).returning();

  const [full] = await db
    .select({
      id: inventoryTransactionsTable.id,
      productId: inventoryTransactionsTable.productId,
      productName: productsTable.name,
      type: inventoryTransactionsTable.type,
      quantity: inventoryTransactionsTable.quantity,
      notes: inventoryTransactionsTable.notes,
      supplierId: inventoryTransactionsTable.supplierId,
      supplierName: suppliersTable.name,
      createdAt: inventoryTransactionsTable.createdAt,
    })
    .from(inventoryTransactionsTable)
    .leftJoin(productsTable, eq(inventoryTransactionsTable.productId, productsTable.id))
    .leftJoin(suppliersTable, eq(inventoryTransactionsTable.supplierId, suppliersTable.id))
    .where(eq(inventoryTransactionsTable.id, transaction.id));

  res.status(201).json(full);
});

export default router;
