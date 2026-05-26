import { Router, type IRouter } from "express";
import { eq, ilike, lte, sql } from "drizzle-orm";
import { db, productsTable, categoriesTable } from "@workspace/db";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  ListProductsQueryParams,
} from "@workspace/api-zod";
import { requirePerm } from "../lib/auth.js";
import { logActivity } from "../lib/log-activity.js";

const router: IRouter = Router();

const productWithCategory = {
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
};

router.get("/products", async (req, res): Promise<void> => {
  const qp = ListProductsQueryParams.safeParse(req.query);
  const { search, categoryId, lowStock } = qp.success ? qp.data : {};

  let query = db
    .select(productWithCategory)
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .$dynamic();

  if (search) {
    query = query.where(ilike(productsTable.name, `%${search}%`));
  } else if (categoryId) {
    query = query.where(eq(productsTable.categoryId, categoryId));
  } else if (lowStock) {
    query = query.where(lte(productsTable.quantity, productsTable.minQuantity));
  }

  const products = await query.orderBy(productsTable.name);
  res.json(products);
});

router.post("/products", requirePerm("manageProducts"), async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    ...parsed.data,
    price: String(parsed.data.price),
    costPrice: String(parsed.data.costPrice),
  }).returning();

  if (req.user) {
    await logActivity(req.user, "CREATE", "product", product.id, `أضاف منتج: ${product.name} (${product.sku})`);
  }

  const [full] = await db
    .select(productWithCategory)
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, product.id));

  res.status(201).json(full);
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db
    .select(productWithCategory)
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, params.data.id));
  if (!product) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }
  res.json(product);
});

router.patch("/products/:id", requirePerm("manageProducts"), async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.price !== undefined) updateData.price = String(parsed.data.price);
  if (parsed.data.costPrice !== undefined) updateData.costPrice = String(parsed.data.costPrice);

  const [updated] = await db.update(productsTable).set(updateData).where(eq(productsTable.id, params.data.id)).returning();
  if (!updated) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }

  if (req.user) {
    await logActivity(req.user, "UPDATE", "product", updated.id, `عدّل منتج: ${updated.name}`);
  }

  const [full] = await db
    .select(productWithCategory)
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, updated.id));

  res.json(full);
});

router.delete("/products/:id", requirePerm("manageProducts"), async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(productsTable).where(eq(productsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }

  if (req.user) {
    await logActivity(req.user, "DELETE", "product", deleted.id, `حذف منتج: ${deleted.name}`);
  }

  res.sendStatus(204);
});

export default router;
