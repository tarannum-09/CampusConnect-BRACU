// Demo activity for the Business Section seed: 60 days of orders, reviews and inquiries,
// so Browse shows ratings and Analytics shows charts. Called only by models/seed.js.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzInquiry } from "../../models/business/inquiry.model.js";
import { BzOrder } from "../../models/business/order.model.js";
import { BzReview } from "../../models/business/review.model.js";
import { GOOD_REVIEWS, INQUIRY_TEXTS, MIXED_REVIEWS, OWNER_REPLIES } from "./seed-data.js";

const DAY = 86400000;
let randomState = 471; // fixed start, so every run makes the same demo data

// A repeatable random number from 0 to 1.
function random() {
  randomState = (randomState * 16807) % 2147483647;
  return randomState / 2147483647;
}

// Pick one item from a list.
function pick(list) {
  return list[Math.floor(random() * list.length)];
}

// Build one order document (saved later with insertMany so the old dates are kept).
function makeOrder(business, products, buyer, createdAt, status, owner) {
  const items = [];
  const count = 1 + Math.floor(random() * 2);
  for (let i = 0; i < count; i += 1) {
    const product = products[(Math.floor(random() * products.length) + i) % products.length];
    if (items.some((item) => String(item.product) === String(product._id))) continue;
    const quantity = 1 + Math.floor(random() * 3);
    items.push({ product: product._id, productName: product.productName, quantity, unitPrice: product.price, lineTotal: product.price * quantity });
  }
  let totalAmount = 0;
  for (const item of items) totalAmount += item.lineTotal;
  const fulfillment = random() < 0.7 ? "pickup" : "delivery";
  return {
    orderNumber: `BZ-DEMO-${Math.floor(random() * 1e9).toString(36).toUpperCase()}`,
    business: business._id, buyer: buyer._id, items, totalAmount, fulfillment,
    preferredPlace: fulfillment === "pickup" ? "BRACU UB lobby" : "Merul Badda, Road 5",
    preferredDateTime: new Date(createdAt.getTime() + DAY), paymentMethod: fulfillment === "pickup" ? "cash_on_pickup" : "cash_on_delivery",
    note: "", status, stockReserved: ["accepted", "ready", "completed"].includes(status),
    statusHistory: [{ status: "pending", changedBy: buyer._id, changedAt: createdAt }, ...(status === "pending" ? [] : [{ status, changedBy: owner, changedAt: createdAt }])],
    createdAt, updatedAt: createdAt,
  };
}

// Make orders and reviews for every business, plus a few live orders for the real owner.
export async function seedDemoActivity(businesses, buyers, me) {
  const orders = [];
  const reviews = [];
  let products = 0;
  for (const { business, products: list, ownerIsMe } of businesses) {
    products += list.length;
    const howMany = 10 + Math.floor(random() * 14);
    for (let i = 0; i < howMany; i += 1) {
      const createdAt = new Date(Date.now() - (2 + random() * 58) * DAY);
      const status = random() < 0.85 ? "completed" : "cancelled";
      const order = makeOrder(business, list, pick(buyers), createdAt, status, business.owner);
      orders.push(order);
      if (status === "completed" && random() < 0.75) {
        const rating = random() < 0.8 ? 4 + Math.round(random()) : 3;
        reviews.push({ business: business._id, order: null, orderNumber: order.orderNumber, buyer: order.buyer, rating, comment: rating >= 4 ? pick(GOOD_REVIEWS) : pick(MIXED_REVIEWS), createdAt: new Date(createdAt.getTime() + DAY), updatedAt: createdAt });
      }
    }
    if (ownerIsMe) {
      for (const status of ["pending", "pending", "pending", "accepted", "ready"]) {
        orders.push(makeOrder(business, list, pick(buyers), new Date(Date.now() - random() * DAY), status, business.owner));
      }
    }
  }
  if (me) {
    // The real student also bought from demo businesses, so "My Orders" and "Rate this order" have something.
    const others = businesses.filter((row) => !row.ownerIsMe);
    for (const [index, status] of ["completed", "ready", "pending"].entries()) {
      const row = others[index + 1];
      orders.push(makeOrder(row.business, row.products, me, new Date(Date.now() - (index + 1) * DAY), status, row.business.owner));
    }
  }

  const saved = await BzOrder.collection.insertMany(orders);
  for (const review of reviews) {
    const index = orders.findIndex((order) => order.orderNumber === review.orderNumber);
    review.order = saved.insertedIds[index];
    delete review.orderNumber;
  }
  if (reviews.length) await BzReview.collection.insertMany(reviews);

  const inquiries = await seedInquiries(businesses, buyers, me);
  await refreshRatings(businesses);
  return { products, orders: orders.length, reviews: reviews.length, inquiries };
}

// Two or three questions per business; most have an owner reply.
async function seedInquiries(businesses, buyers, me) {
  let count = 0;
  for (const { business, ownerIsMe } of businesses) {
    const howMany = ownerIsMe ? 3 : 2;
    for (let i = 0; i < howMany; i += 1) {
      const customer = pick(buyers);
      const messages = [{ sender: customer._id, senderRole: "customer", message: pick(INQUIRY_TEXTS) }];
      if (i > 0 || !ownerIsMe) messages.push({ sender: business.owner, senderRole: "owner", message: pick(OWNER_REPLIES) });
      await BzInquiry.create({ business: business._id, customer: customer._id, owner: business.owner, subject: `Question for ${business.businessName}`, messages });
      count += 1;
    }
  }
  if (me) {
    const row = businesses.find((item) => !item.ownerIsMe);
    await BzInquiry.create({
      business: row.business._id, customer: me._id, owner: row.business.owner, subject: "Custom order?",
      messages: [{ sender: me._id, senderRole: "customer", message: "Can I order 10 pieces for Friday?" }, { sender: row.business.owner, senderRole: "owner", message: "Yes! Order by Wednesday please." }],
    });
    count += 1;
  }
  return count;
}

// Save each business's average rating from its reviews.
async function refreshRatings(businesses) {
  for (const { business } of businesses) {
    const reviews = await BzReview.find({ business: business._id }).select("rating");
    let total = 0;
    for (const review of reviews) total += review.rating;
    const averageRating = reviews.length ? Math.round((total / reviews.length) * 10) / 10 : 0;
    await BzBusiness.updateOne({ _id: business._id }, { $set: { averageRating, ratingCount: reviews.length } });
  }
}
