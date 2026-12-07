import mongoose from "mongoose";
import { BzReview } from "../models/review.model.js";
import { BzBusiness } from "../models/business.model.js";
import { BzProduct } from "../models/product.model.js";

const getUserId = (req) =>
  req.user?.id || req.user?._id || req.user?.userId;

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// Business order collection is separate from Khabar Dabar orders.
async function getCompletedBusinessOrder(orderId, buyerId) {
  if (!validId(orderId)) return null;

  const order = await mongoose.connection
    .collection("bz_orders")
    .findOne({
      _id: new mongoose.Types.ObjectId(orderId),
    });

  if (!order) return null;

  const buyer =
    order.buyer || order.buyerId || order.userId;

  const status = String(order.status || "").toLowerCase();

  if (
    String(buyer) !== String(buyerId) ||
    status !== "completed"
  ) {
    return null;
  }

  return order;
}

// ==========================================
// CREATE REVIEW
// ==========================================

export async function createReview(req, res, next) {
  try {
    const buyerId = getUserId(req);

    const {
      orderId,
      businessId,
      productId,
      rating,
      comment,
    } = req.body;

    if (!validId(orderId) || !validId(businessId)) {
      return res.status(400).json({
        message: "Valid order and business IDs are required.",
      });
    }

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be a whole number between 1 and 5.",
      });
    }

    if (typeof comment !== "string" || comment.length > 1000) {
      return res.status(400).json({
        message: "Review must be 1000 characters or less.",
      });
    }

    const order = await getCompletedBusinessOrder(
      orderId,
      buyerId
    );

    if (!order) {
      return res.status(403).json({
        message:
          "Only the buyer of a completed business order can review it.",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      status: "approved",
    });

    if (!business) {
      return res.status(404).json({
        message: "Approved business not found.",
      });
    }

    const orderBusiness =
      order.business || order.businessId;

    if (String(orderBusiness) !== String(businessId)) {
      return res.status(403).json({
        message: "This order does not belong to this business.",
      });
    }

    let product = null;

    if (productId) {
      if (!validId(productId)) {
        return res.status(400).json({
          message: "Invalid product ID.",
        });
      }

      product = await BzProduct.findOne({
        _id: productId,
        business: businessId,
      });

      if (!product) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }
    }

    const review = await BzReview.create({
      business: businessId,
      product: product?._id || null,
      order: orderId,
      buyer: buyerId,
      rating: Number(rating),
      comment: comment.trim(),
    });

    const stats = await BzReview.aggregate([
      {
        $match: {
          business: business._id,
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          ratingCount: { $sum: 1 },
        },
      },
    ]);

    const averageRating = stats[0]?.averageRating || 0;
    const ratingCount = stats[0]?.ratingCount || 0;

    await BzBusiness.updateOne(
      { _id: business._id },
      {
        $set: {
          averageRating: Number(averageRating.toFixed(2)),
          ratingCount,
        },
      }
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review,
      averageRating: Number(averageRating.toFixed(2)),
      ratingCount,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already reviewed this order.",
      });
    }

    next(error);
  }
}

// ==========================================
// GET BUSINESS REVIEWS
// ==========================================

export async function getBusinessReviews(req, res, next) {
  try {
    const { businessId } = req.params;

    if (!validId(businessId)) {
      return res.status(400).json({
        message: "Invalid business ID.",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      status: "approved",
    }).select("businessName averageRating ratingCount");

    if (!business) {
      return res.status(404).json({
        message: "Business not found.",
      });
    }

    const reviews = await BzReview.find({
      business: businessId,
    })
      .populate("buyer", "name")
      .populate("product", "productName")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      business,
      reviews,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// GET MY REVIEWS
// ==========================================

export async function getMyReviews(req, res, next) {
  try {
    const reviews = await BzReview.find({
      buyer: getUserId(req),
    })
      .populate("business", "businessName")
      .populate("product", "productName")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
}