// Demo data for the Business Section: demo sellers and buyers, 10 approved businesses and their products.
// Orders, reviews and inquiries are added by seed-activity.js. Run it with scripts/seed-demo.js.
// It never deletes anything and stops if the demo data is already there.
import { User } from "../../models/user.model.js";
import { BzBusiness } from "../../models/business/business.model.js";
import { BzProduct } from "../../models/business/product.model.js";
import { BzInquiry } from "../../models/business/inquiry.model.js";
import { DEMO_BUSINESSES, DEMO_BUYERS, DEMO_SELLERS, MY_SHOP_NAMES } from "./seed-data.js";
import { seedDemoActivity } from "./seed-activity.js";

const DEMO_EMAIL_END = "@demo.campusconnect.test";

// Turn an Unsplash photo ID into a small, fast image link. Logos are cut square.
export function makePhoto(photoId, square = false) {
  const size = square ? "w=400&h=400" : "w=600";
  return `https://images.unsplash.com/photo-${photoId}?${size}&q=70&auto=format&fit=crop`;
}

// Find or create one demo student. Demo users cannot log in (they have no password).
async function demoUser(name, kind, number) {
  const email = `bz.${kind}${number}${DEMO_EMAIL_END}`;
  const existing = await User.findOne({ email });
  if (existing) return existing;
  const now = new Date();
  await User.collection.insertOne({
    name,
    email,
    studentId: `99${kind === "seller" ? "1" : "2"}${String(number).padStart(5, "0")}`,
    role: "user",
    tag: "student",
    emailVerified: true,
    isDemo: true,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  return User.findOne({ email });
}

// Create all demo data. ownerEmail (optional) is the real student who gets two businesses to manage.
export async function seedBzDemoData(ownerEmail) {
  const sellers = [];
  for (let i = 0; i < DEMO_SELLERS.length; i += 1) sellers.push(await demoUser(DEMO_SELLERS[i], "seller", i + 1));
  const buyers = [];
  for (let i = 0; i < DEMO_BUYERS.length; i += 1) buyers.push(await demoUser(DEMO_BUYERS[i], "buyer", i + 1));

  const already = await BzBusiness.countDocuments({ owner: { $in: sellers.map((seller) => seller._id) } });
  if (already > 0) return { skipped: true, message: "Demo data already exists. Nothing was added." };

  let me = null;
  if (ownerEmail) {
    me = await User.findOne({ email: ownerEmail.trim().toLowerCase(), role: "user" });
    if (!me) return { skipped: true, message: `No student account with email ${ownerEmail}. Log in once first, then run again.` };
  }

  const businesses = [];
  for (let i = 0; i < DEMO_BUSINESSES.length; i += 1) {
    const info = DEMO_BUSINESSES[i];
    // The shops in MY_SHOP_NAMES go to the real student (when given); the rest go to demo sellers.
    const owner = me && MY_SHOP_NAMES.includes(info.businessName) ? me : sellers[i % sellers.length];
    const business = await BzBusiness.create({
      owner: owner._id,
      businessName: info.businessName,
      category: info.category,
      description: info.description,
      operatingHours: info.operatingHours,
      contact: { phone: `0171${String(1000000 + i * 7311).slice(0, 7)}`, email: `${info.businessName.toLowerCase().replace(/[^a-z]/g, "")}@example.com`, address: info.address },
      logo: makePhoto(info.logo, true),
      status: "approved",
      reviewedAt: new Date(),
    });
    const products = [];
    for (let k = 0; k < info.products.length; k += 1) {
      const [productName, price, stockQuantity, description, photoId] = info.products[k];
      const picture = makePhoto(photoId);
      products.push(await BzProduct.create({
        business: business._id, owner: owner._id, productName, price, stockQuantity, description,
        category: info.category, isAvailable: true, images: [picture], productImage: picture,
      }));
    }
    businesses.push({ business, products, ownerIsMe: Boolean(me) && String(owner._id) === String(me._id) });
  }

  const counts = await seedDemoActivity(businesses, buyers, me);
  return { skipped: false, message: `Added ${businesses.length} businesses, ${counts.products} products, ${counts.orders} orders, ${counts.reviews} reviews, ${counts.inquiries} inquiries.` };
}

// Update demo data that already exists: new photos, and (with an email) give MY_SHOP_NAMES to that student.
export async function updateDemoData(ownerEmail) {
  let photos = 0;
  for (const info of DEMO_BUSINESSES) {
    const business = await BzBusiness.findOneAndUpdate({ businessName: info.businessName }, { $set: { logo: makePhoto(info.logo, true) } });
    if (!business) continue;
    for (const [productName, , , , photoId] of info.products) {
      const picture = makePhoto(photoId);
      const result = await BzProduct.updateOne({ business: business._id, productName }, { $set: { productImage: picture, images: [picture] } });
      photos += result.modifiedCount;
    }
  }
  if (!ownerEmail) return `Updated photos of ${photos} demo items.`;

  const me = await User.findOne({ email: ownerEmail.trim().toLowerCase(), role: "user" });
  if (!me) return `Updated photos of ${photos} demo items. No student account with email ${ownerEmail}.`;
  const shopIds = await BzBusiness.find({ businessName: { $in: MY_SHOP_NAMES } }).distinct("_id");
  await BzBusiness.updateMany({ _id: { $in: shopIds } }, { $set: { owner: me._id } });
  await BzProduct.updateMany({ business: { $in: shopIds } }, { $set: { owner: me._id } });
  await BzInquiry.updateMany({ business: { $in: shopIds } }, { $set: { owner: me._id } });
  return `Updated photos of ${photos} demo items. ${shopIds.length} shops now belong to ${me.name || ownerEmail}.`;
}
