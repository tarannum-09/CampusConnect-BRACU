import { BzBusiness } from "../models/business.model.js";
import { BzProduct } from "../models/product.model.js";

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getRating = (business) =>
  Number(business?.averageRating || 0);

// ========================================
// SEARCH AND FILTER BUSINESSES
// ========================================

export async function discoverBusinesses(req, res, next) {
  try {
    const {
      search = "",
      category = "",
      minRating = 0,
      maxRating = 5,
    } = req.query;

    const filter = { status: "approved" };

    if (category) filter.category = category;

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");

      filter.$or = [
        { businessName: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const businesses = await BzBusiness.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const results = businesses.filter((business) => {
      const rating = getRating(business);
      return rating >= Number(minRating) &&
        rating <= Number(maxRating);
    });

    return res.json({
      success: true,
      count: results.length,
      businesses: results,
    });
  } catch (error) {
    next(error);
  }
}

// ========================================
// SEARCH AND FILTER PRODUCTS
// ========================================

export async function discoverProducts(req, res, next) {
  try {
    const {
      search = "",
      category = "",
      minPrice = 0,
      maxPrice = Number.MAX_SAFE_INTEGER,
      minRating = 0,
      maxRating = 5,
    } = req.query;

    const filter = {
      isAvailable: true,
      stockQuantity: { $gt: 0 },
      price: {
        $gte: Number(minPrice),
        $lte: Number(maxPrice),
      },
    };

    if (
      !Number.isFinite(Number(minPrice)) ||
      !Number.isFinite(Number(maxPrice)) ||
      Number(minPrice) < 0 ||
      Number(maxPrice) < Number(minPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price range",
      });
    }

    if (category) filter.category = category;

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");

      filter.$or = [
        { productName: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const businesses = await BzBusiness.find({
      status: "approved",
    }).lean();

    const ratingBusinessIds = businesses
      .filter((business) => {
        const rating = getRating(business);
        return rating >= Number(minRating) &&
          rating <= Number(maxRating);
      })
      .map((business) => business._id);

    filter.business = { $in: ratingBusinessIds };

    const products = await BzProduct.find(filter)
      .populate({
        path: "business",
        select: "businessName category logo address averageRating ratingCount",
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
}