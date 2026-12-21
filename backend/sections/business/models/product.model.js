// A product or service listed by a business owner.
// The collection keeps its existing name "bzproducts" so data already saved is not lost.
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "BzBusiness", required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productName: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, trim: true, default: "", maxlength: 100 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, required: true, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true },

    // productImage is the main picture; images holds all pictures (main one first).
    productImage: { type: String, default: "" },
    images: { type: [String], default: [] },
  },
  { timestamps: true }
);

// A product with zero stock can never be shown as available.
productSchema.pre("save", function () {
  if (this.stockQuantity === 0) {
    this.isAvailable = false;
  }
});

productSchema.index({ business: 1, createdAt: -1 });

export const BzProduct =
  mongoose.models.BzProduct || mongoose.model("BzProduct", productSchema, "bzproducts");

export default BzProduct;
