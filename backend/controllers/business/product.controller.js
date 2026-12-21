// Module 1, feature 2: owners add, edit, delete and toggle their products or services.
// Module 2, feature 1: users search available products by keyword, category, price and rating.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzProduct } from "../../models/business/product.model.js";
import { cleanText, escapeRegex, getUserId, isValidId } from "./helpers.js";
import { readProductInput } from "./product-input.js";

// Find a product that belongs to the logged-in owner, or null.
async function findOwnProduct(req) {
  if (!isValidId(req.params.id)) return null;
  return BzProduct.findOne({ _id: req.params.id, owner: getUserId(req) });
}

// ===== FEATURE: Product listing management - START =====
// Add a product to one of the owner's approved businesses.
export async function addProduct(req, res) {
  if (!isValidId(req.params.businessId)) return res.status(400).json({ message: "Invalid business ID" });
  const business = await BzBusiness.findOne({ _id: req.params.businessId, owner: getUserId(req) });
  if (!business) return res.status(404).json({ message: "Your business was not found" });
  if (business.status !== "approved") {
    return res.status(403).json({ message: "Your business must be approved before you add products" });
  }
  const { data, error } = readProductInput(req.body);
  if (error) return res.status(400).json({ message: error });

  const product = await BzProduct.create({ ...data, business: business._id, owner: business.owner });
  res.status(201).json({ message: "Product added", product });
}

// List a business's products. The owner sees all; other users see only available ones.
export async function getBusinessProducts(req, res) {
  if (!isValidId(req.params.businessId)) return res.status(400).json({ message: "Invalid business ID" });
  const business = await BzBusiness.findById(req.params.businessId);
  if (!business) return res.status(404).json({ message: "Business not found" });

  const isOwner = String(business.owner) === getUserId(req);
  if (!isOwner && business.status !== "approved") {
    return res.status(404).json({ message: "Business not found" });
  }
  const filter = { business: business._id };
  if (!isOwner) {
    filter.isAvailable = true;
    filter.stockQuantity = { $gt: 0 };
  }
  const products = await BzProduct.find(filter).sort({ createdAt: -1 });
  res.json({ products, isOwner });
}

// Replace all fields of the owner's product.
export async function updateProduct(req, res) {
  const product = await findOwnProduct(req);
  if (!product) return res.status(404).json({ message: "Product not found" });
  const { data, error } = readProductInput(req.body);
  if (error) return res.status(400).json({ message: error });

  Object.assign(product, data);
  await product.save();
  res.json({ message: "Product updated", product });
}

// Mark a product Available or Unavailable.
export async function setProductAvailability(req, res) {
  if (typeof req.body.isAvailable !== "boolean") {
    return res.status(400).json({ message: "isAvailable must be true or false" });
  }
  const product = await findOwnProduct(req);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (req.body.isAvailable && product.stockQuantity === 0) {
    return res.status(400).json({ message: "Add stock before marking this item Available" });
  }
  product.isAvailable = req.body.isAvailable;
  await product.save();
  res.json({ message: product.isAvailable ? "Marked Available" : "Marked Unavailable", product });
}

// Delete the owner's product.
export async function deleteProduct(req, res) {
  const product = await findOwnProduct(req);
  if (!product) return res.status(404).json({ message: "Product not found" });
  await product.deleteOne();
  res.json({ message: "Product deleted" });
}
// ===== FEATURE: Product listing management - END =====

// ===== FEATURE: Product search - START =====
// Search available products. Filters: keyword, category, minPrice, maxPrice, minRating (of the business).
export async function searchProducts(req, res) {
  const filter = { isAvailable: true, stockQuantity: { $gt: 0 } };
  const category = cleanText(req.query.category);
  if (category) filter.category = category;

  const keyword = escapeRegex(req.query.keyword).slice(0, 80);
  if (keyword) {
    filter.$or = [
      { productName: { $regex: keyword, $options: "i" } },
      { description: { $regex: keyword, $options: "i" } },
    ];
  }

  const minPrice = req.query.minPrice === undefined || req.query.minPrice === "" ? null : Number(req.query.minPrice);
  const maxPrice = req.query.maxPrice === undefined || req.query.maxPrice === "" ? null : Number(req.query.maxPrice);
  if ((minPrice !== null && !(minPrice >= 0)) || (maxPrice !== null && !(maxPrice >= 0))) {
    return res.status(400).json({ message: "Prices must be numbers (0 or more)" });
  }
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    return res.status(400).json({ message: "Minimum price cannot be more than maximum price" });
  }
  if (minPrice !== null || maxPrice !== null) {
    filter.price = {};
    if (minPrice !== null) filter.price.$gte = minPrice;
    if (maxPrice !== null) filter.price.$lte = maxPrice;
  }

  const minRating = Number(req.query.minRating || 0);
  if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5) {
    return res.status(400).json({ message: "Minimum rating must be between 0 and 5" });
  }

  // Only products of approved businesses with a high enough rating are shown.
  const businessIds = await BzBusiness.find({ status: "approved", averageRating: { $gte: minRating } }).distinct("_id");
  filter.business = { $in: businessIds };

  const products = await BzProduct.find(filter)
    .populate("business", "businessName category logo averageRating ratingCount")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ products });
}
// ===== FEATURE: Product search - END =====
