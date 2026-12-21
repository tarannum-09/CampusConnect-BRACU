// This file sends Khabar Dabar order URLs to their KD controllers.
import express, { Router } from "express";
import { asyncHandler, requireKhabarDabarAdmin } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as order from "../../controllers/khabar-dabar/order.controller.js";
import * as payment from "../../controllers/khabar-dabar/payment.controller.js";
import * as paymentCallback from "../../controllers/khabar-dabar/payment-callback.controller.js";

const router = Router();

// ===== FEATURE: KD order and pickup routes - START =====
router.post("/orders", requireLogin, asyncHandler(payment.initiatePayment));             // student: start sandbox checkout
router.post("/orders/:id/retry-payment", requireLogin, asyncHandler(payment.retryPayment));
router.get("/orders/:id", requireLogin, asyncHandler(order.getOrder));                   // student: own order; admin: any
router.get("/orders", requireKhabarDabarAdmin, asyncHandler(order.getOrders));                      // admin: incoming orders
router.patch("/orders/:id/status", requireKhabarDabarAdmin, asyncHandler(order.updateOrderStatus)); // admin: preparation status
router.patch("/orders/:id/pickup-verify", requireKhabarDabarAdmin, asyncHandler(order.verifyPickup)); // admin: verify token and complete
// ===== FEATURE: KD order and pickup routes - END =====

const readGatewayForm = express.urlencoded({ extended: false });
// ===== FEATURE: SSLCOMMERZ payment callback routes - START =====
router.post("/payments/sslcommerz/success", readGatewayForm, asyncHandler(paymentCallback.paymentSuccess));
router.post("/payments/sslcommerz/fail", readGatewayForm, paymentCallback.paymentNotCompleted("failed"));
router.post("/payments/sslcommerz/cancel", readGatewayForm, paymentCallback.paymentNotCompleted("cancelled"));
router.post("/payments/sslcommerz/ipn", readGatewayForm, asyncHandler(paymentCallback.paymentNotification));
// ===== FEATURE: SSLCOMMERZ payment callback routes - END =====

export default router;
