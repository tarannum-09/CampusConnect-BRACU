import { Router } from "express";

import {
  createBusinessProfile,
  getMyBusinessProfiles,
  updateBusinessProfile,
  getPendingBusinesses,
  approveBusiness,
  rejectBusiness,
  getPublicBusinesses,
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct,
  getPublicProducts
} from "../controllers/business.controller.js";

import { requireLogin } from "../../../middleware/auth.middleware.js";
import { requireAdmin } from "../../../middleware/index.js";

const router = Router();

// ==========================================
// COMPATIBILITY HELPERS
// ==========================================

// Convert frontend product fields into backend fields.
function normalizeProductBody(req, res, next) {
  req.body = {
    ...req.body,

    productName:
      req.body.productName ?? req.body.name,

    stockQuantity:
      req.body.stockQuantity ?? req.body.stock,

    isAvailable:
      req.body.isAvailable ?? req.body.available,

    productImage:
      req.body.productImage ?? req.body.image
  };

  if (req.params.businessId) {
    req.body.businessId = req.params.businessId;
  }

  next();
}

// ==========================================
// BUSINESS PROFILE ROUTES
// ==========================================

// Create business
router.post(
  "/",
  requireLogin,
  createBusinessProfile
);

// Get my businesses
router.get(
  "/my",
  requireLogin,
  getMyBusinessProfiles
);

// Public approved businesses
router.get(
  "/public",
  getPublicBusinesses
);

// Update business
router.patch(
  "/:id",
  requireLogin,
  updateBusinessProfile
);

// ==========================================
// PRODUCT MANAGEMENT ROUTES
// ==========================================

// Create product using existing API
router.post(
  "/products",
  requireLogin,
  normalizeProductBody,
  createProduct
);

// Get my products using existing API
router.get(
  "/products/my/:businessId",
  requireLogin,
  getMyProducts
);

// FRONTEND COMPATIBILITY:
// GET /:businessId/products
router.get(
  "/:businessId/products",
  requireLogin,
  getMyProducts
);

// FRONTEND COMPATIBILITY:
// POST /:businessId/products
router.post(
  "/:businessId/products",
  requireLogin,
  normalizeProductBody,
  createProduct
);

// Public products
router.get(
  "/products/public",
  getPublicProducts
);

// FRONTEND COMPATIBILITY:
// GET /public/:businessId/products
router.get(
  "/public/:businessId/products",
  (req, res, next) => {
    req.query = {
      ...req.query,
      businessId: req.params.businessId
    };

    next();
  },
  getPublicProducts
);

// Update product
router.patch(
  "/products/:id",
  requireLogin,
  normalizeProductBody,
  updateProduct
);

// FRONTEND COMPATIBILITY:
// PUT /products/:id
router.put(
  "/products/:id",
  requireLogin,
  normalizeProductBody,
  updateProduct
);

// Change availability
router.patch(
  "/products/:id/availability",
  requireLogin,
  (req, res, next) => {
    req.body = {
      isAvailable: req.body.available
    };

    next();
  },
  updateProduct
);

// Delete product
router.delete(
  "/products/:id",
  requireLogin,
  deleteProduct
);

// ==========================================
// ADMIN APPROVAL ROUTES
// ==========================================

// Get pending businesses
router.get(
  "/admin/pending",
  requireAdmin,
  getPendingBusinesses
);

// Approve business
router.patch(
  "/admin/:id/approve",
  requireAdmin,
  approveBusiness
);

// Reject business
router.patch(
  "/admin/:id/reject",
  requireAdmin,
  rejectBusiness
);

export default router;