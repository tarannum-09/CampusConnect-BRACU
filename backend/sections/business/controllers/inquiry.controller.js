import mongoose from "mongoose";
import { BzInquiry } from "../models/inquiry.model.js";
import { BzBusiness } from "../models/business.model.js";
import { BzProduct } from "../models/product.model.js";

const getUserId = (req) =>
  req.user?.id || req.user?._id || req.user?.userId;

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==========================================
// CREATE INQUIRY
// ==========================================

export async function createInquiry(req, res, next) {
  try {
    const customerId = getUserId(req);
    const { businessId, productId, subject, message } = req.body;

    if (!validId(businessId)) {
      return res.status(400).json({ message: "Invalid business ID." });
    }

    if (!message?.trim()) {
      return res.status(400).json({ message: "Message is required." });
    }

    const business = await BzBusiness.findOne({
      _id: businessId,
      status: "approved",
    });

    if (!business) {
      return res.status(404).json({ message: "Business not found." });
    }

    if (String(business.owner) === String(customerId)) {
      return res.status(403).json({
        message: "You cannot send an inquiry to your own business.",
      });
    }

    let product = null;

    if (productId) {
      if (!validId(productId)) {
        return res.status(400).json({ message: "Invalid product ID." });
      }

      product = await BzProduct.findOne({
        _id: productId,
        business: businessId,
      });

      if (!product) {
        return res.status(404).json({
          message: "Product not found in this business.",
        });
      }
    }

    const inquiry = await BzInquiry.create({
      business: business._id,
      product: product?._id || null,
      customer: customerId,
      owner: business.owner,
      subject: subject?.trim() || "Product inquiry",
      messages: [{
        sender: customerId,
        senderRole: "customer",
        message: message.trim(),
      }],
    });

    const populated = await BzInquiry.findById(inquiry._id)
      .populate("customer", "name email")
      .populate("owner", "name email")
      .populate("business", "businessName logo")
      .populate("product", "productName price");

    return res.status(201).json({
      success: true,
      message: "Inquiry sent successfully.",
      inquiry: populated,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// GET CUSTOMER INQUIRIES
// ==========================================

export async function getMyInquiries(req, res, next) {
  try {
    const userId = getUserId(req);

    const inquiries = await BzInquiry.find({
      customer: userId,
    })
      .populate("business", "businessName logo")
      .populate("product", "productName price")
      .populate("messages.sender", "name email")
      .sort({ updatedAt: -1 });

    return res.json({
      success: true,
      inquiries,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// GET OWNER INBOX
// ==========================================

export async function getOwnerInquiries(req, res, next) {
  try {
    const userId = getUserId(req);

    const inquiries = await BzInquiry.find({
      owner: userId,
    })
      .populate("customer", "name email")
      .populate("business", "businessName logo")
      .populate("product", "productName price")
      .populate("messages.sender", "name email")
      .sort({ updatedAt: -1 });

    return res.json({
      success: true,
      inquiries,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// GET ONE CONVERSATION
// ==========================================

export async function getInquiryThread(req, res, next) {
  try {
    const userId = getUserId(req);

    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }

    const inquiry = await BzInquiry.findOne({
      _id: req.params.id,
      $or: [{ customer: userId }, { owner: userId }],
    })
      .populate("customer", "name email")
      .populate("owner", "name email")
      .populate("business", "businessName logo")
      .populate("product", "productName price")
      .populate("messages.sender", "name email");

    if (!inquiry) {
      return res.status(404).json({
        message: "Inquiry not found or access denied.",
      });
    }

    return res.json({
      success: true,
      inquiry,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// REPLY TO INQUIRY
// ==========================================

export async function replyToInquiry(req, res, next) {
  try {
    const userId = getUserId(req);
    const { message } = req.body;

    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }

    if (!message?.trim()) {
      return res.status(400).json({ message: "Reply cannot be empty." });
    }

    const inquiry = await BzInquiry.findOne({
      _id: req.params.id,
      $or: [{ customer: userId }, { owner: userId }],
    });

    if (!inquiry) {
      return res.status(404).json({
        message: "Inquiry not found or access denied.",
      });
    }

    if (inquiry.status === "closed") {
      return res.status(400).json({
        message: "This inquiry is closed.",
      });
    }

    const senderRole =
      String(inquiry.owner) === String(userId)
        ? "owner"
        : "customer";

    inquiry.messages.push({
      sender: userId,
      senderRole,
      message: message.trim(),
    });

    await inquiry.save();

    const populated = await BzInquiry.findById(inquiry._id)
      .populate("customer", "name email")
      .populate("owner", "name email")
      .populate("business", "businessName")
      .populate("product", "productName price")
      .populate("messages.sender", "name email");

    return res.json({
      success: true,
      message: "Reply sent successfully.",
      inquiry: populated,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// CLOSE INQUIRY
// ==========================================

export async function closeInquiry(req, res, next) {
  try {
    const userId = getUserId(req);

    if (!validId(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }

    const inquiry = await BzInquiry.findOne({
      _id: req.params.id,
      $or: [{ customer: userId }, { owner: userId }],
    });

    if (!inquiry) {
      return res.status(404).json({
        message: "Inquiry not found or access denied.",
      });
    }

    inquiry.status = "closed";
    await inquiry.save();

    return res.json({
      success: true,
      message: "Inquiry closed successfully.",
      inquiry,
    });
  } catch (error) {
    next(error);
  }
}
