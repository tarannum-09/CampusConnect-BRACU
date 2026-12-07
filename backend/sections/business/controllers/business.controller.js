import mongoose from "mongoose";

import { BzBusiness } from "../models/business.model.js";
import { BzProduct } from "../models/product.model.js";
import { User } from "../../../models/user.model.js";

// ==========================================
// COMMON HELPERS
// ==========================================

const getUserId = (req) =>
  req.user?.id || req.user?._id || req.user?.userId;

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getVerifiedUser = async (userId) => {
  if (!userId) return null;

  const user = await User.findById(userId);

  if (
    !user ||
    user.status !== "active" ||
    !user.emailVerified
  ) {
    return null;
  }

  return user;
};

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

// ==========================================
// 1. CREATE BUSINESS PROFILE
// ==========================================

export async function createBusinessProfile(req, res, next) {
  try {
    const userId = getUserId(req);
    const user = await getVerifiedUser(userId);

    if (!user) {
      return res.status(403).json({
        message: "Only verified active users can create a business profile",
      });
    }

    const {
      businessName,
      category,
      description,
      contact,
      operatingHours,
      address,
      website,
      logo,
    } = req.body;

    if (
      typeof businessName !== "string" ||
      !businessName.trim() ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        message: "Business name and category are required",
      });
    }

    const business = await BzBusiness.create({
      owner: userId,
      businessName: businessName.trim(),
      category: category.trim(),
      description,
      contact,
      operatingHours,
      address,
      website,
      logo,
      status: "pending",
    });

    return res.status(201).json({
      message: "Business profile submitted for approval",
      business,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 2. GET MY BUSINESS PROFILES
// ==========================================

export async function getMyBusinessProfiles(req, res, next) {
  try {
    const userId = getUserId(req);

    const businesses = await BzBusiness.find({
      owner: userId,
    }).sort({ createdAt: -1 });

    return res.json({ businesses });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 3. UPDATE BUSINESS PROFILE
// ==========================================

export async function updateBusinessProfile(req, res, next) {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid business ID",
      });
    }

    const allowedFields = [
      "businessName",
      "category",
      "description",
      "contact",
      "operatingHours",
      "address",
      "website",
      "logo",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        message: "No valid fields provided",
      });
    }

    if (
      updates.businessName !== undefined &&
      (
        typeof updates.businessName !== "string" ||
        !updates.businessName.trim()
      )
    ) {
      return res.status(400).json({
        message: "Invalid business name",
      });
    }

    if (
      updates.category !== undefined &&
      (
        typeof updates.category !== "string" ||
        !updates.category.trim()
      )
    ) {
      return res.status(400).json({
        message: "Invalid business category",
      });
    }

    const business = await BzBusiness.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: userId,
      },
      {
        $set: {
          ...updates,
          status: "pending",
          approvedBy: null,
          reviewedAt: null,
          rejectionReason: "",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!business) {
      return res.status(404).json({
        message: "Business not found",
      });
    }

    return res.json({
      message: "Business updated and submitted for review",
      business,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 4. ADMIN: GET PENDING BUSINESSES
// ==========================================

export async function getPendingBusinesses(req, res, next) {
  try {
    const businesses = await BzBusiness.find({
      status: "pending",
    })
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    return res.json({ businesses });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 5. ADMIN: APPROVE BUSINESS
// ==========================================

export async function approveBusiness(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid business ID",
      });
    }

    const business = await BzBusiness.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: "approved",
          approvedBy: getUserId(req),
          reviewedAt: new Date(),
          rejectionReason: "",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!business) {
      return res.status(404).json({
        message: "Business not found",
      });
    }

    return res.json({
      message: "Business approved successfully",
      business,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 6. ADMIN: REJECT BUSINESS
// ==========================================

export async function rejectBusiness(req, res, next) {
  try {
    const { rejectionReason } = req.body;

    if (
      typeof rejectionReason !== "string" ||
      !rejectionReason.trim()
    ) {
      return res.status(400).json({
        message: "Rejection reason is required",
      });
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid business ID",
      });
    }

    const business = await BzBusiness.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: "rejected",
          approvedBy: getUserId(req),
          reviewedAt: new Date(),
          rejectionReason: rejectionReason.trim(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!business) {
      return res.status(404).json({
        message: "Business not found",
      });
    }

    return res.json({
      message: "Business rejected successfully",
      business,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 7. GET PUBLIC APPROVED BUSINESSES
// ==========================================

export async function getPublicBusinesses(req, res, next) {
  try {
    const { category, search } = req.query;

    const filter = {
      status: "approved",
    };

    if (category) {
      filter.category = category;
    }

    if (search) {
      const safeSearch = escapeRegex(search);

      filter.$or = [
        {
          businessName: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          description: {
            $regex: safeSearch,
            $options: "i",
          },
        },
      ];
    }

    const businesses = await BzBusiness.find(filter)
      .sort({ createdAt: -1 });

    return res.json({ businesses });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 8. CREATE PRODUCT
// ==========================================

export async function createProduct(req, res, next) {
  try {
    const userId = getUserId(req);

    const {
      businessId,
      productName,
      category,
      description,
      price,
      stockQuantity,
      isAvailable,
      productImage,
      sku,
    } = req.body;

    if (!isValidId(businessId)) {
      return res.status(400).json({
        message: "Valid business ID is required",
      });
    }

    if (
      typeof productName !== "string" ||
      !productName.trim()
    ) {
      return res.status(400).json({
        message: "Product name is required",
      });
    }

    if (
      price === undefined ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        message: "Valid product price is required",
      });
    }

    const quantity =
      stockQuantity === undefined || stockQuantity === ""
        ? 0
        : Number(stockQuantity);

    if (
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      return res.status(400).json({
        message: "Stock quantity must be a non-negative whole number",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      owner: userId,
    });

    if (!business) {
      return res.status(404).json({
        message: "Your business profile was not found",
      });
    }

    if (business.status !== "approved") {
      return res.status(403).json({
        message: "Your business must be approved before adding public products",
      });
    }

    const product = await BzProduct.create({
      business: business._id,
      owner: userId,
      productName: productName.trim(),
      category,
      description,
      price: Number(price),
      stockQuantity: quantity,
      isAvailable: quantity > 0 && isAvailable !== false,
      productImage,
      sku,
    });

    return res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 9. GET MY BUSINESS PRODUCTS
// ==========================================

export async function getMyProducts(req, res, next) {
  try {
    const userId = getUserId(req);
    const { businessId } = req.params;

    if (!isValidId(businessId)) {
      return res.status(400).json({
        message: "Invalid business ID",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      owner: userId,
    });

    if (!business) {
      return res.status(404).json({
        message: "Business not found",
      });
    }

    const products = await BzProduct.find({
      business: businessId,
      owner: userId,
    }).sort({ createdAt: -1 });

    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 10. UPDATE PRODUCT
// ==========================================

export async function updateProduct(req, res, next) {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const allowedFields = [
      "productName",
      "category",
      "description",
      "price",
      "stockQuantity",
      "isAvailable",
      "productImage",
      "sku",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        message: "No valid product fields provided",
      });
    }

    if (
      updates.productName !== undefined &&
      (
        typeof updates.productName !== "string" ||
        !updates.productName.trim()
      )
    ) {
      return res.status(400).json({
        message: "Product name cannot be empty",
      });
    }

    if (
      updates.price !== undefined &&
      (
        updates.price === "" ||
        !Number.isFinite(Number(updates.price)) ||
        Number(updates.price) < 0
      )
    ) {
      return res.status(400).json({
        message: "Invalid product price",
      });
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }

    if (updates.stockQuantity !== undefined) {
      updates.stockQuantity = Number(updates.stockQuantity);

      if (
        !Number.isInteger(updates.stockQuantity) ||
        updates.stockQuantity < 0
      ) {
        return res.status(400).json({
          message: "Invalid stock quantity",
        });
      }
    }

    if (
      updates.isAvailable !== undefined &&
      typeof updates.isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        message: "Availability must be true or false",
      });
    }

    // Load the existing product so save middleware runs.
    const product = await BzProduct.findOne({
      _id: req.params.id,
      owner: userId,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    Object.assign(product, updates);

    // Automatically synchronize availability with stock.
    if (product.stockQuantity === 0) {
      product.isAvailable = false;
    } else if (updates.stockQuantity !== undefined &&
               updates.isAvailable === undefined) {
      product.isAvailable = true;
    }

    await product.save();

    return res.json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 11. DELETE PRODUCT
// ==========================================

export async function deleteProduct(req, res, next) {
  try {
    const userId = getUserId(req);

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const product = await BzProduct.findOneAndDelete({
      _id: req.params.id,
      owner: userId,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    return res.json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 12. GET PUBLIC PRODUCTS
// ==========================================

export async function getPublicProducts(req, res, next) {
  try {
    const { businessId, category, search } = req.query;

    const filter = {
      isAvailable: true,
      stockQuantity: { $gt: 0 },
    };

    if (businessId) {
      if (!isValidId(businessId)) {
        return res.status(400).json({
          message: "Invalid business ID",
        });
      }

      filter.business = businessId;
    }

    if (category) {
      filter.category = category;
    }

    if (search) {
      const safeSearch = escapeRegex(search);

      filter.$or = [
        {
          productName: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          description: {
            $regex: safeSearch,
            $options: "i",
          },
        },
      ];
    }

    const products = await BzProduct.find(filter)
      .populate({
        path: "business",
        match: { status: "approved" },
        select: "businessName category logo address contact",
      })
      .sort({ createdAt: -1 });

    const availableProducts = products.filter(
      (product) => product.business !== null
    );

    return res.json({
      products: availableProducts,
    });
  } catch (error) {
    next(error);
  }
}