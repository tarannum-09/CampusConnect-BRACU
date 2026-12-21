// URLs for orders, order status changes and owner analytics.
import { Router } from "express";
import * as order from "../../controllers/business/order.controller.js";
import * as orderStatus from "../../controllers/business/order-status.controller.js";
import * as analytics from "../../controllers/business/analytics.controller.js";

const router = Router();

router.post("/orders", order.placeOrder);                         // buyer: place order
router.get("/orders", order.getOrders);                           // ?box=sent (bought) or ?box=received (my businesses)
router.patch("/orders/:id/status", orderStatus.updateOrderStatus); // owner: move status
router.get("/analytics", analytics.getAnalytics);                 // owner: ?businessId=&from=&to=&groupBy=day|month

export default router;
