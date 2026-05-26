import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env["SESSION_SECRET"] ?? "warehouse-secret-key";

export interface UserPermissions {
  viewDashboard: boolean;
  viewReports: boolean;
  viewProducts: boolean;
  manageProducts: boolean;
  viewInventory: boolean;
  manageInventory: boolean;
  createSales: boolean;
  createReturns: boolean;
  viewInvoices: boolean;
  manageCustomers: boolean;
  manageSuppliers: boolean;
  manageUsers: boolean;
}

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: string;
  email: string | null;
  isAdmin: boolean;
  permissions: UserPermissions;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "1d" });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function checkPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function buildPermissions(u: {
  isAdmin: boolean;
  canViewDashboard: boolean;
  canViewReports: boolean;
  canViewProducts: boolean;
  canManageProducts: boolean;
  canViewInventory: boolean;
  canManageInventory: boolean;
  canCreateSales: boolean;
  canCreateReturns: boolean;
  canViewInvoices: boolean;
  canManageCustomers: boolean;
  canManageSuppliers: boolean;
  canManageUsers: boolean;
}): UserPermissions {
  if (u.isAdmin) {
    return {
      viewDashboard: true, viewReports: true, viewProducts: true,
      manageProducts: true, viewInventory: true, manageInventory: true,
      createSales: true, createReturns: true, viewInvoices: true,
      manageCustomers: true, manageSuppliers: true, manageUsers: true,
    };
  }
  return {
    viewDashboard: u.canViewDashboard,
    viewReports: u.canViewReports,
    viewProducts: u.canViewProducts,
    manageProducts: u.canManageProducts,
    viewInventory: u.canViewInventory,
    manageInventory: u.canManageInventory,
    createSales: u.canCreateSales,
    createReturns: u.canCreateReturns,
    viewInvoices: u.canViewInvoices,
    manageCustomers: u.canManageCustomers,
    manageSuppliers: u.canManageSuppliers,
    manageUsers: u.canManageUsers,
  };
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers["authorization"];
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: "غير مصرح — يرجى تسجيل الدخول" });
    return;
  }

  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: "رمز التحقق غير صالح أو منتهي الصلاحية" });
    return;
  }

  req.user = user;
  next();
}

export function requirePerm(perm: keyof UserPermissions) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) { res.status(401).json({ error: "غير مصرح" }); return; }
    if (req.user.isAdmin) { next(); return; }
    if (!req.user.permissions[perm]) {
      res.status(403).json({ error: "ليس لديك صلاحية للقيام بهذا الإجراء" });
      return;
    }
    next();
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user?.isAdmin) {
    res.status(403).json({ error: "هذه الصفحة للمدير فقط" });
    return;
  }
  next();
}
