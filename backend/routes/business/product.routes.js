// URLs for product search and for an owner changing one product.
import { Router } from "express";
import * as product from "../../controllers/business/product.controller.js";

const router = Router();

router.get("/products", product.searchProducts);                            // user: search available products
router.put("/products/:id", product.updateProduct);                         // owner: edit product
router.patch("/products/:id/availability", product.setProductAvailability); // owner: Available / Unavailable
router.delete("/products/:id", product.deleteProduct);                      // owner: delete product

export default router;
