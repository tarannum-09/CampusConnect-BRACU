// This file maps SSLCOMMERZ payment return and IPN callbacks for Study Section.
import express, { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import * as paymentCallback from "../../controllers/study/payment-callback.controller.js";

const router = Router();
const readGatewayForm = express.urlencoded({ extended: false });

// ===== FEATURE: Study Section SSLCOMMERZ callback routes - START =====
router.post("/sslcommerz/success", readGatewayForm, asyncHandler(paymentCallback.paymentSuccess));
router.post("/sslcommerz/fail", readGatewayForm, asyncHandler(paymentCallback.paymentNotCompleted("failed")));
router.post("/sslcommerz/cancel", readGatewayForm, asyncHandler(paymentCallback.paymentNotCompleted("cancelled")));
router.post("/sslcommerz/ipn", readGatewayForm, asyncHandler(paymentCallback.paymentNotification));
// ===== FEATURE: Study Section SSLCOMMERZ callback routes - END =====

export default router;
