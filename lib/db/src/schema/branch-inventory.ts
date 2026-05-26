import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { branchesTable } from "./branches";
import { productsTable } from "./products";

export const branchInventoryTable = pgTable("branch_inventory", {
  id: serial("id").primaryKey(),
  branchId: integer("branch_id").notNull().references(() => branchesTable.id),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: integer("quantity").notNull().default(0),
  minQuantity: integer("min_quantity").notNull().default(5),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BranchInventory = typeof branchInventoryTable.$inferSelect;
