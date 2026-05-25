import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import suppliersRouter from "./suppliers";
import customersRouter from "./customers";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import invoicesRouter from "./invoices";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(categoriesRouter);
router.use(suppliersRouter);
router.use(customersRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(invoicesRouter);
router.use(dashboardRouter);

export default router;
