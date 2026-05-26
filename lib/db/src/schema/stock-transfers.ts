import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { branchesTable } from "./branches";
import { productsTable } from "./products";

export const stockTransfersTable = pgTable("stock_transfers", {
  id: serial("id").primaryKey(),
  transferNumber: text("transfer_number").notNull().unique(),
  fromBranchId: integer("from_branch_id").references(() => branchesTable.id),
  toBranchId: integer("to_branch_id").notNull().references(() => branchesTable.id),
  status: text("status").notNull().default("pending"),
  requestedByUserId: integer("requested_by_user_id"),
  requestedByName: text("requested_by_name").notNull(),
  approvedByUserId: integer("approved_by_user_id"),
  approvedByName: text("approved_by_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const stockTransferItemsTable = pgTable("stock_transfer_items", {
  id: serial("id").primaryKey(),
  transferId: integer("transfer_id").notNull().references(() => stockTransfersTable.id),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  productName: text("product_name").notNull(),
  requestedQty: integer("requested_qty").notNull(),
  approvedQty: integer("approved_qty"),
});

export type StockTransfer = typeof stockTransfersTable.$inferSelect;
export type StockTransferItem = typeof stockTransferItemsTable.$inferSelect;
