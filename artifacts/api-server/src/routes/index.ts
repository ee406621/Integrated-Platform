import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import categoriesRouter from "./categories";
import suppliersRouter from "./suppliers";
import customersRouter from "./customers";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import invoicesRouter from "./invoices";
import dashboardRouter from "./dashboard";
import usersRouter from "./users";
import activityLogsRouter from "./activity-logs";
import branchesRouter from "./branches";
import stockTransfersRouter from "./stock-transfers";
import deliveryOrdersRouter from "./delivery-orders";
import { authenticate } from "../lib/auth.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(authenticate);
router.use(categoriesRouter);
router.use(suppliersRouter);
router.use(customersRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(invoicesRouter);
router.use(dashboardRouter);
router.use(usersRouter);
router.use(activityLogsRouter);
router.use(branchesRouter);
router.use(stockTransfersRouter);
router.use(deliveryOrdersRouter);

export default router;
