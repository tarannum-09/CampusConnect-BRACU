import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BzBusiness",
      required: true,
      index: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock quantity must be a whole number",
      },
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    productImage: {
      type: String,
      default: "",
    },

    sku: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically determine stock status.
productSchema.virtual("stockStatus").get(function () {
  return this.stockQuantity > 0 ? "In Stock" : "Out of Stock";
});

// A product cannot be available when stock is zero.
productSchema.pre("save", function () {
  if (this.stockQuantity === 0) {
    this.isAvailable = false;
  }
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

productSchema.index({
  business: 1,
  createdAt: -1,
});

productSchema.index({
  productName: "text",
  description: "text",
});

const BzProduct =
  mongoose.models.BzProduct ||
  mongoose.model("BzProduct", productSchema);

export { BzProduct };

export default BzProduct;
