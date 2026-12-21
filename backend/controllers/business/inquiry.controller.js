// Module 2, feature 2: a user asks a business owner about an item; both reply in one thread.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzProduct } from "../../models/business/product.model.js";
import { BzInquiry } from "../../models/business/inquiry.model.js";
import { User } from "../../models/user.model.js";
import { LIMITS } from "../../config/business/constants.js";
import { cleanText, getUserId, isValidId, sendEmailSafely } from "./helpers.js";

// Check message text. Returns an error message, or "" when the text is fine.
function checkMessage(text) {
  if (!text) return "Write a message first";
  if (text.length > LIMITS.maxMessageLength) return `Message must be under ${LIMITS.maxMessageLength} characters`;
  return "";
}

// Find an inquiry the logged-in user takes part in (as customer or owner), or null.
async function findMyInquiry(req) {
  if (!isValidId(req.params.id)) return null;
  const me = getUserId(req);
  return BzInquiry.findOne({ _id: req.params.id, $or: [{ customer: me }, { owner: me }] });
}

// ===== FEATURE: Inquiries and reply threads - START =====
// Start a new inquiry to an approved business, optionally about one product.
export async function createInquiry(req, res) {
  const me = getUserId(req);
  const { businessId, productId } = req.body;
  const message = cleanText(req.body.message);
  const problem = checkMessage(message);
  if (problem) return res.status(400).json({ message: problem });
  if (!isValidId(businessId)) return res.status(400).json({ message: "Choose a business" });

  const business = await BzBusiness.findOne({ _id: businessId, status: "approved" });
  if (!business) return res.status(404).json({ message: "Business not found" });
  if (String(business.owner) === me) return res.status(400).json({ message: "You cannot ask your own business" });

  let product = null;
  if (productId) {
    if (!isValidId(productId)) return res.status(400).json({ message: "Invalid product ID" });
    product = await BzProduct.findOne({ _id: productId, business: business._id });
    if (!product) return res.status(404).json({ message: "Product not found in this business" });
  }

  const subject = cleanText(req.body.subject).slice(0, 150) || `Question about ${product?.productName || business.businessName}`;
  const inquiry = await BzInquiry.create({
    business: business._id,
    product: product?._id || null,
    customer: me,
    owner: business.owner,
    subject,
    messages: [{ sender: me, senderRole: "customer", message }],
  });

  // Gmail notification to the owner (Module 3, feature "email notifications").
  const owner = await User.findById(business.owner).select("email");
  sendEmailSafely(owner?.email, `New inquiry for ${business.businessName}`, `${subject}\n\n${message}\n\nSign in to CampusConnect to reply.`);
  res.status(201).json({ message: "Inquiry sent", inquiry });
}

// List my inquiries: box=sent (I asked) or box=received (asked to my businesses).
export async function getInquiries(req, res) {
  const me = getUserId(req);
  const filter = req.query.box === "received" ? { owner: me } : { customer: me };
  const inquiries = await BzInquiry.find(filter)
    .populate("business", "businessName logo")
    .populate("product", "productName")
    .populate("customer", "name")
    .sort({ updatedAt: -1 });
  res.json({ inquiries });
}

// Open one full thread with every message.
export async function getInquiry(req, res) {
  const inquiry = await findMyInquiry(req);
  if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });
  await inquiry.populate([
    { path: "business", select: "businessName" },
    { path: "product", select: "productName" },
    { path: "customer", select: "name" },
    { path: "messages.sender", select: "name" },
  ]);
  res.json({ inquiry, myRole: String(inquiry.owner) === getUserId(req) ? "owner" : "customer" });
}

// Add a reply from the customer or the owner to an open thread.
export async function replyToInquiry(req, res) {
  const message = cleanText(req.body.message);
  const problem = checkMessage(message);
  if (problem) return res.status(400).json({ message: problem });

  const inquiry = await findMyInquiry(req);
  if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });
  if (inquiry.status === "closed") return res.status(400).json({ message: "This inquiry is closed" });

  const me = getUserId(req);
  const senderRole = String(inquiry.owner) === me ? "owner" : "customer";
  inquiry.messages.push({ sender: me, senderRole, message });
  await inquiry.save();
  res.status(201).json({ message: "Reply sent", inquiry });
}

// Close a thread so no more replies can be added.
export async function closeInquiry(req, res) {
  const inquiry = await findMyInquiry(req);
  if (!inquiry) return res.status(404).json({ message: "Inquiry not found" });
  inquiry.status = "closed";
  await inquiry.save();
  res.json({ message: "Inquiry closed", inquiry });
}
// ===== FEATURE: Inquiries and reply threads - END =====
