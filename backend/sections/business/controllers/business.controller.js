import mongoose from "mongoose";
import { BzBusiness } from "../models/business.model.js";
import { BzProduct } from "../models/product.model.js";
import { User } from "../../../models/user.model.js";

const getUserId = (req) =>
  req.user?.id || req.user?._id || req.user?.userId;

const validId = (id) =>
  mongoose.Types.ObjectId.isValid(String(id || ""));

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPlain = (doc) =>
  doc?.toObject ? doc.toObject() : doc;

const businessData = (doc) => {
  const b = toPlain(doc);
  if (!b) return null;

  return {
    ...b,
    id: b._id || b.id,
    name: b.businessName || b.name,
    hours: b.operatingHours || b.hours || "",
  };
};

const productData = (doc) => {
  const p = toPlain(doc);
  if (!p) return null;

  const stock = Number(p.stockQuantity ?? p.stock ?? 0);

  return {
    ...p,
    id: p._id || p.id,
    name: p.productName || p.name,
    stock,
    available:
      Boolean(p.isAvailable ?? p.available) && stock > 0,
    image: p.productImage || p.image || "",
  };
};

async function getVerifiedUser(userId) {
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
}

function normalizeProductBody(body = {}) {
  return {
    ...body,
    productName: body.productName ?? body.name,
    stockQuantity: body.stockQuantity ?? body.stock,
    isAvailable: body.isAvailable ?? body.available,
    productImage: body.productImage ?? body.image,
  };
}

// ==========================================
// 1. CREATE BUSINESS PROFILE
// ==========================================

export async function createBusinessProfile(req, res, next) {
  try {
    const userId = getUserId(req);
    const user = await getVerifiedUser(userId);

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Only verified active users can create a business profile.",
      });
    }

    const body = req.body || {};

    const businessName = body.businessName ?? body.name;
    const category = body.category;

    if (
      typeof businessName !== "string" ||
      !businessName.trim() ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Business name and category are required.",
      });
    }

    const business = await BzBusiness.create({
      owner: userId,
      businessName: businessName.trim(),
      category: category.trim(),
      description: body.description || "",
      contact: body.contact || "",
      operatingHours:
        body.operatingHours ?? body.hours ?? "",
      address: body.address || "",
      website: body.website || "",
      logo: body.logo || "",
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Business profile submitted for admin approval.",
      business: businessData(business),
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

    return res.json({
      success: true,
      businesses: businesses.map(businessData),
    });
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
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    const body = req.body || {};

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
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (body.name !== undefined && updates.businessName === undefined) {
      updates.businessName = body.name;
    }

    if (body.hours !== undefined && updates.operatingHours === undefined) {
      updates.operatingHours = body.hours;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided.",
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
        success: false,
        message: "Invalid business name.",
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
        success: false,
        message: "Invalid category.",
      });
    }

    if (updates.businessName !== undefined) {
      updates.businessName = updates.businessName.trim();
    }

    if (updates.category !== undefined) {
      updates.category = updates.category.trim();
    }

    const business = await BzBusiness.findOneAndUpdate(
      {
        _id: id,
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
        success: false,
        message: "Business not found.",
      });
    }

    return res.json({
      success: true,
      message: "Business updated and submitted for re-approval.",
      business: businessData(business),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 4. DELETE BUSINESS PROFILE
// ==========================================

export async function deleteBusinessProfile(req, res, next) {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    const business = await BzBusiness.findOne({
      _id: id,
      owner: userId,
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found.",
      });
    }

    await BzProduct.deleteMany({
      business: business._id,
    });

    await BzBusiness.deleteOne({
      _id: business._id,
      owner: userId,
    });

    return res.json({
      success: true,
      message: "Business and its products deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 5. ADMIN: GET PENDING BUSINESSES
// ==========================================

export async function getPendingBusinesses(req, res, next) {
  try {
    const businesses = await BzBusiness.find({
      status: "pending",
    })
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      businesses: businesses.map(businessData),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 6. ADMIN: APPROVE BUSINESS
// ==========================================

export async function approveBusiness(req, res, next) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    const business = await BzBusiness.findByIdAndUpdate(
      id,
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
        success: false,
        message: "Business not found.",
      });
    }

    return res.json({
      success: true,
      message: "Business approved successfully.",
      business: businessData(business),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 7. ADMIN: REJECT BUSINESS
// ==========================================

export async function rejectBusiness(req, res, next) {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body || {};

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    if (
      typeof rejectionReason !== "string" ||
      !rejectionReason.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required.",
      });
    }

    const business = await BzBusiness.findByIdAndUpdate(
      id,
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
        success: false,
        message: "Business not found.",
      });
    }

    return res.json({
      success: true,
      message: "Business rejected successfully.",
      business: businessData(business),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 8. GET PUBLIC APPROVED BUSINESSES
// ==========================================

export async function getPublicBusinesses(req, res, next) {
  try {
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();

    const filter = {
      status: "approved",
    };

    if (category) {
      filter.category = {
        $regex: escapeRegex(category),
        $options: "i",
      };
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { businessName: regex },
        { description: regex },
        { category: regex },
        { address: regex },
      ];
    }

    const businesses = await BzBusiness.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: businesses.length,
      businesses: businesses.map(businessData),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 9. CREATE PRODUCT / SERVICE
// ==========================================

export async function createProduct(req, res, next) {
  try {
    const userId = getUserId(req);
    const body = normalizeProductBody(req.body);

    const businessId =
      req.params.businessId || body.businessId;

    if (!validId(businessId)) {
      return res.status(400).json({
        success: false,
        message: "Valid business ID is required.",
      });
    }

    if (
      typeof body.productName !== "string" ||
      !body.productName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Product name is required.",
      });
    }

    const price = Number(body.price);
    const quantity =
      body.stockQuantity === undefined || body.stockQuantity === ""
        ? 0
        : Number(body.stockQuantity);

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Valid product price is required.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a non-negative whole number.",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      owner: userId,
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Your business profile was not found.",
      });
    }

    // Owners may prepare listings while their profile is pending.
    // Public discovery still displays products only from approved businesses.

    const requestedAvailability =
      body.isAvailable === undefined
        ? true
        : body.isAvailable === true ||
          String(body.isAvailable).toLowerCase() === "true";

    const product = await BzProduct.create({
      business: business._id,
      owner: userId,
      productName: body.productName.trim(),
      category: body.category || "",
      description: body.description || "",
      price,
      stockQuantity: quantity,
      isAvailable: quantity > 0 && requestedAvailability,
      productImage: body.productImage || "",
      sku: body.sku || "",
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: productData(product),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 10. GET MY BUSINESS PRODUCTS
// ==========================================

export async function getMyProducts(req, res, next) {
  try {
    const userId = getUserId(req);
    const { businessId } = req.params;

    if (!validId(businessId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      owner: userId,
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found.",
      });
    }

    const products = await BzProduct.find({
      business: businessId,
      owner: userId,
    }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      products: products.map(productData),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 11. UPDATE PRODUCT
// ==========================================

export async function updateProduct(req, res, next) {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const body = normalizeProductBody(req.body);

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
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
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No valid product fields provided.",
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
        success: false,
        message: "Product name cannot be empty.",
      });
    }

    if (updates.productName !== undefined) {
      updates.productName = updates.productName.trim();
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);

      if (!Number.isFinite(updates.price) || updates.price < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product price.",
        });
      }
    }

    if (updates.stockQuantity !== undefined) {
      updates.stockQuantity = Number(updates.stockQuantity);

      if (
        !Number.isInteger(updates.stockQuantity) ||
        updates.stockQuantity < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid stock quantity.",
        });
      }
    }

    if (updates.isAvailable !== undefined) {
      updates.isAvailable =
        updates.isAvailable === true ||
        String(updates.isAvailable).toLowerCase() === "true";
    }

    const product = await BzProduct.findOne({
      _id: id,
      owner: userId,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    Object.assign(product, updates);

    if (product.stockQuantity <= 0) {
      product.isAvailable = false;
    } else if (
      updates.stockQuantity !== undefined &&
      updates.isAvailable === undefined
    ) {
      product.isAvailable = true;
    }

    await product.save();

    return res.json({
      success: true,
      message: "Product updated successfully.",
      product: productData(product),
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 12. DELETE PRODUCT
// ==========================================

export async function deleteProduct(req, res, next) {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await BzProduct.findOneAndDelete({
      _id: id,
      owner: userId,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 13. GET PUBLIC PRODUCTS
// ==========================================

export async function getPublicProducts(req, res, next) {
  try {
    const {
      businessId,
      category,
      search,
    } = req.query;

    const filter = {
      isAvailable: true,
      stockQuantity: { $gt: 0 },
    };

    if (businessId) {
      if (!validId(businessId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid business ID.",
        });
      }

      filter.business = businessId;
    }

    if (category) {
      filter.category = {
        $regex: escapeRegex(category),
        $options: "i",
      };
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { productName: regex },
        { description: regex },
        { category: regex },
      ];
    }

    const products = await BzProduct.find(filter)
      .populate({
        path: "business",
        match: { status: "approved" },
        select: "businessName category logo address contact averageRating ratingCount",
      })
      .sort({ createdAt: -1 });

    const availableProducts = products
      .filter((product) => product.business)
      .map(productData);

    return res.json({
      success: true,
      count: availableProducts.length,
      products: availableProducts,
    });
  } catch (error) {
    next(error);
  }
}