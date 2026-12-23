// Fixed lists and limits for the Business Section (bz). Change a value here and every controller uses it.

// Categories an owner can pick for a business or a product.
export const BZ_CATEGORIES = [
  "Handmade Crafts",
  "Foods & Beverages",
  "Bakery Items",
  "Jewelry & Accessories",
  "Dresses & Fashion",
  "Beauty & Personal Care",
  "Home & Decor",
  "Books & Stationery",
  "Technology",
  "Education & Learning",
  "Services",
  "Retail & Other",
];

// Admin review states of a business profile.
export const BUSINESS_STATUSES = ["pending", "approved", "rejected"];

// Order states, in the order an owner moves through them.
export const ORDER_STATUSES = ["pending", "accepted", "ready", "completed", "cancelled"];

// Which next states are allowed from each order state.
export const ORDER_NEXT_STEPS = {
  pending: ["accepted", "cancelled"],
  accepted: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

// How a buyer receives an order, and how they pay.
export const FULFILLMENT_TYPES = ["pickup", "delivery"];
export const PAYMENT_METHODS = ["cash_on_pickup", "cash_on_delivery"];
export const ORDER_PAYMENT_LABELS = { cash_on_pickup: "Cash on pickup", cash_on_delivery: "Cash on delivery" };

// Size limits used by validation.
export const LIMITS = {
  maxImagesPerProduct: 4,
  maxImageLength: 1_500_000, // about 1 MB image stored as a data URL
  maxItemsPerOrder: 30,
  maxQuantityPerItem: 100,
  maxMessageLength: 2000,
  maxReviewLength: 1000,
};
