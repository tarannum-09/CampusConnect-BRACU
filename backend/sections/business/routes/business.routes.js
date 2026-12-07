import { Router } from "express";

import {
  createBusinessProfile,
  getMyBusinessProfiles,
  updateBusinessProfile,
  deleteBusinessProfile,
  getPendingBusinesses,
  approveBusiness,
  rejectBusiness,
  getPublicBusinesses,
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct,
  getPublicProducts,
} from "../controllers/business.controller.js";

import {
  discoverBusinesses,
  discoverProducts,
} from "../controllers/discovery.controller.js";

import {
  createInquiry,
  getMyInquiries,
  getOwnerInquiries,
  getInquiryThread,
  replyToInquiry,
  closeInquiry,
} from "../controllers/inquiry.controller.js";

import {
  createReview,
  getBusinessReviews,
  getMyReviews,
} from "../controllers/review.controller.js";

import { requireLogin } from "../../../middleware/auth.middleware.js";
import { requireAdmin } from "../../../middleware/index.js";

const router = Router();

// ==========================================
// PRODUCT BODY COMPATIBILITY
// ==========================================

function normalizeProductBody(req, res, next) {
  const body = req.body || {};

  req.body = {
    ...body,
    productName: body.productName ?? body.name,
    stockQuantity: body.stockQuantity ?? body.stock,
    isAvailable: body.isAvailable ?? body.available,
    productImage: body.productImage ?? body.image,
  };

  if (req.params.businessId) {
    req.body.businessId = req.params.businessId;
  }

  next();
}

// ==========================================
// MODULE 2: DISCOVERY
// ==========================================

router.get("/discover/businesses", discoverBusinesses);

router.get("/discover/products", discoverProducts);

// ==========================================
// MODULE 2: INQUIRIES
// ==========================================

router.post(
  "/inquiries",
  requireLogin,
  createInquiry
);

router.get(
  "/inquiries/my",
  requireLogin,
  getMyInquiries
);

router.get(
  "/inquiries/inbox",
  requireLogin,
  getOwnerInquiries
);

router.get(
  "/inquiries/:id",
  requireLogin,
  getInquiryThread
);

router.post(
  "/inquiries/:id/replies",
  requireLogin,
  replyToInquiry
);

router.patch(
  "/inquiries/:id/close",
  requireLogin,
  closeInquiry
);

// ==========================================
// MODULE 2: REVIEWS & RATINGS
// ==========================================

router.get(
  "/reviews/my",
  requireLogin,
  getMyReviews
);

router.get(
  "/reviews/business/:businessId",
  getBusinessReviews
);

router.post(
  "/reviews",
  requireLogin,
  createReview
);

// ==========================================
// MODULE 1: BUSINESS PROFILES
// ==========================================

router.post(
  "/",
  requireLogin,
  createBusinessProfile
);

router.get(
  "/my",
  requireLogin,
  getMyBusinessProfiles
);

router.get(
  "/public",
  getPublicBusinesses
);

router.patch(
  "/:id",
  requireLogin,
  updateBusinessProfile
);

router.delete(
  "/:id",
  requireLogin,
  deleteBusinessProfile
);

// ==========================================
// MODULE 1: PRODUCT MANAGEMENT
// ==========================================

router.post(
  "/products",
  requireLogin,
  normalizeProductBody,
  createProduct
);

router.get(
  "/products/my/:businessId",
  requireLogin,
  getMyProducts
);

router.get(
  "/products/public",
  getPublicProducts
);

// Public products by business
router.get(
  "/public/:businessId/products",
  (req, res, next) => {
    req.query = {
      ...req.query,
      businessId: req.params.businessId,
    };

    next();
  },
  getPublicProducts
);

// Create product under a specific business
router.post(
  "/:businessId/products",
  requireLogin,
  normalizeProductBody,
  createProduct
);

// Get owner's products
router.get(
  "/:businessId/products",
  requireLogin,
  getMyProducts
);

// Update product
router.patch(
  "/products/:id",
  requireLogin,
  normalizeProductBody,
  updateProduct
);

router.put(
  "/products/:id",
  requireLogin,
  normalizeProductBody,
  updateProduct
);

// Update product availability
router.patch(
  "/products/:id/availability",
  requireLogin,
  (req, res, next) => {
    req.body = {
      isAvailable: req.body?.available ??
        req.body?.isAvailable,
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
// MODULE 1: ADMIN APPROVAL
// ==========================================

router.get(
  "/admin/pending",
  requireAdmin,
  getPendingBusinesses
);

router.patch(
  "/admin/:id/approve",
  requireAdmin,
  approveBusiness
);

router.patch(
  "/admin/:id/reject",
  requireAdmin,
  rejectBusiness
);

export default router;