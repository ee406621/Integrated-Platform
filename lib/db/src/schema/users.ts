import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("custom"),
  email: text("email"),
  active: boolean("active").notNull().default(true),
  isAdmin: boolean("is_admin").notNull().default(false),

  canViewDashboard: boolean("can_view_dashboard").notNull().default(true),
  canViewReports: boolean("can_view_reports").notNull().default(false),

  canViewProducts: boolean("can_view_products").notNull().default(true),
  canManageProducts: boolean("can_manage_products").notNull().default(false),

  canViewInventory: boolean("can_view_inventory").notNull().default(false),
  canManageInventory: boolean("can_manage_inventory").notNull().default(false),

  canCreateSales: boolean("can_create_sales").notNull().default(false),
  canCreateReturns: boolean("can_create_returns").notNull().default(false),
  canViewInvoices: boolean("can_view_invoices").notNull().default(false),

  canManageCustomers: boolean("can_manage_customers").notNull().default(false),
  canManageSuppliers: boolean("can_manage_suppliers").notNull().default(false),

  canManageUsers: boolean("can_manage_users").notNull().default(false),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
