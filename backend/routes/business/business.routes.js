// URLs for business profiles, admin approval and reviews (no logic here, only URL -> controller).
import { Router } from "express";
import * as business from "../../controllers/business/business.controller.js";
import * as admin from "../../controllers/business/admin.controller.js";
import * as product from "../../controllers/business/product.controller.js";
import * as review from "../../controllers/business/review.controller.js";
import { onlyAdmins } from "../../controllers/business/helpers.js";

const router = Router();

router.get("/categories", business.getCategories);                        // category list for forms and filters

// Module 1: business profiles
router.post("/businesses", business.createBusiness);                       // owner: create (status pending)
router.get("/businesses/mine", business.getMyBusinesses);                  // owner: my businesses
router.get("/businesses", business.getBusinesses);                         // user: search approved businesses
router.get("/businesses/:id", business.getBusiness);                       // user: one business
router.put("/businesses/:id", business.updateBusiness);                    // owner: edit (goes back to pending)

// Module 1: products of one business
router.post("/businesses/:businessId/products", product.addProduct);       // owner: add product
router.get("/businesses/:businessId/products", product.getBusinessProducts); // owner sees all, others see available

// Module 2: reviews of one business
router.get("/businesses/:businessId/reviews", review.getBusinessReviews);  // user: list reviews
router.post("/reviews", review.createReview);                              // buyer: review a completed order

// Module 1: admin approval (also used by the shared CampusConnect admin page)
router.get("/admin/pending", onlyAdmins, admin.getPendingBusinesses);
router.patch("/admin/:id/approve", onlyAdmins, admin.approveBusiness);
router.patch("/admin/:id/reject", onlyAdmins, admin.rejectBusiness);

export default router;
