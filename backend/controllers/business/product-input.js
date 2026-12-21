// Checks the product form fields for create and update (Module 1, feature 2).
import { LIMITS } from "../../config/business/constants.js";
import { cleanText } from "./helpers.js";

// Check the list of pictures: up to 4 links or data URLs, each not too large.
function readImages(body) {
  let images = Array.isArray(body.images) ? body.images : [];
  if (!images.length && body.productImage) images = [body.productImage];
  images = images.map(cleanText).filter(Boolean);

  if (images.length > LIMITS.maxImagesPerProduct) {
    return { error: `Add at most ${LIMITS.maxImagesPerProduct} images` };
  }
  for (const image of images) {
    if (image.length > LIMITS.maxImageLength) return { error: "One image is too large (max about 1 MB)" };
  }
  return { images };
}

// Read and check all product fields. Returns { data } or { error }.
export function readProductInput(body) {
  const productName = cleanText(body.productName);
  if (!productName || productName.length > 150) {
    return { error: "Product name is required (up to 150 characters)" };
  }

  const price = Number(body.price);
  if (body.price === "" || body.price === undefined || !Number.isFinite(price) || price < 0) {
    return { error: "Enter a valid price (0 or more)" };
  }

  const stockQuantity = Number(body.stockQuantity ?? 0);
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return { error: "Stock must be a whole number (0 or more)" };
  }

  const { images, error } = readImages(body);
  if (error) return { error };

  const data = {
    productName,
    category: cleanText(body.category).slice(0, 100),
    description: cleanText(body.description).slice(0, 2000),
    price: Math.round(price * 100) / 100,
    stockQuantity,
    isAvailable: body.isAvailable !== false && stockQuantity > 0,
    images,
    productImage: images[0] || "",
  };
  return { data };
}
