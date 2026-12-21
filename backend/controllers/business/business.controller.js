// Module 1: owners create and edit business profiles; users list and open approved businesses.
// Also Module 2 feature 1 for businesses: keyword search with category and rating filters.
import { BzBusiness } from "../../models/business/business.model.js";
import { User } from "../../models/user.model.js";
import { BZ_CATEGORIES } from "../../config/business/constants.js";
import { cleanText, escapeRegex, getUserId, isAdminUser, isValidId } from "./helpers.js";

// Read and check the profile fields sent by the form. Returns { data } or { error }.
function readBusinessInput(body) {
  const businessName = cleanText(body.businessName);
  const category = cleanText(body.category);
  if (!businessName || businessName.length > 120) {
    return { error: "Business name is required (up to 120 characters)" };
  }
  if (!BZ_CATEGORIES.includes(category)) {
    return { error: "Choose a category from the list" };
  }
  const contact = body.contact || {};
  const email = cleanText(contact.email);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return { error: "Contact email is not valid" };
  }
  if (!cleanText(contact.phone) && !email) {
    return { error: "Add at least a phone number or an email so buyers can contact you" };
  }
  const logo = cleanText(body.logo);
  if (logo.length > 1_500_000) {
    return { error: "Logo image is too large (max about 1 MB)" };
  }
  const data = {
    businessName,
    category,
    description: cleanText(body.description).slice(0, 2000),
    contact: {
      phone: cleanText(contact.phone).slice(0, 30),
      email,
      address: cleanText(contact.address).slice(0, 300),
      website: cleanText(contact.website).slice(0, 300),
    },
    operatingHours: cleanText(body.operatingHours).slice(0, 160),
    logo,
  };
  return { data };
}

// ===== FEATURE: Business profile - START =====
// Create a business profile; it waits as "pending" until an admin approves it.
export async function createBusiness(req, res) {
  const user = await User.findById(getUserId(req));
  if (!user || user.status !== "active" || !user.emailVerified) {
    return res.status(403).json({ message: "Only verified users can create a business profile" });
  }
  const { data, error } = readBusinessInput(req.body);
  if (error) return res.status(400).json({ message: error });

  const business = await BzBusiness.create({ ...data, owner: user._id, status: "pending" });
  res.status(201).json({ message: "Business profile sent to the admin for approval", business });
}

// List the logged-in owner's own businesses (any status).
export async function getMyBusinesses(req, res) {
  const businesses = await BzBusiness.find({ owner: getUserId(req) }).sort({ createdAt: -1 });
  res.json({ businesses });
}

// Edit a business. Any edit sends it back to "pending" so the admin checks it again.
export async function updateBusiness(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid business ID" });
  const { data, error } = readBusinessInput(req.body);
  if (error) return res.status(400).json({ message: error });

  const business = await BzBusiness.findOneAndUpdate(
    { _id: req.params.id, owner: getUserId(req) },
    { $set: { ...data, status: "pending", reviewedBy: null, reviewedAt: null, rejectionReason: "" } },
    { new: true, runValidators: true }
  );
  if (!business) return res.status(404).json({ message: "Business not found" });
  res.json({ message: "Business updated and sent for approval again", business });
}
// ===== FEATURE: Business profile - END =====

// ===== FEATURE: Business search - START =====
// List approved businesses. Filters: keyword, category, minRating.
export async function getBusinesses(req, res) {
  const filter = { status: "approved" };
  const category = cleanText(req.query.category);
  if (category) filter.category = category;

  const keyword = escapeRegex(req.query.keyword).slice(0, 80);
  if (keyword) {
    filter.$or = [
      { businessName: { $regex: keyword, $options: "i" } },
      { description: { $regex: keyword, $options: "i" } },
      { category: { $regex: keyword, $options: "i" } },
    ];
  }

  if (req.query.minRating) {
    const minRating = Number(req.query.minRating);
    if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5) {
      return res.status(400).json({ message: "Minimum rating must be between 0 and 5" });
    }
    filter.averageRating = { $gte: minRating };
  }

  const businesses = await BzBusiness.find(filter).sort({ averageRating: -1, createdAt: -1 });
  res.json({ businesses });
}

// Open one business. Others see it only when approved; the owner and admins always see it.
export async function getBusiness(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid business ID" });
  const business = await BzBusiness.findById(req.params.id);
  if (!business) return res.status(404).json({ message: "Business not found" });

  const isOwner = String(business.owner) === getUserId(req);
  if (business.status !== "approved" && !isOwner && !isAdminUser(req)) {
    return res.status(404).json({ message: "Business not found" });
  }
  res.json({ business, isOwner });
}
// ===== FEATURE: Business search - END =====

// Send the category list to the client so forms and filters use the same names.
export function getCategories(req, res) {
  res.json({ categories: BZ_CATEGORIES });
}
