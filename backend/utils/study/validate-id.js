// This middleware checks that route ObjectId parameters are valid before querying MongoDB.
import mongoose from "mongoose";

// ===== FEATURE: Study Section ObjectId validation - START =====
// Returns middleware verifying each named route param is a valid MongoDB ObjectId.
export function validateId(...params) {
  return (req, res, next) => {
    for (const param of params) {
      if (!mongoose.isValidObjectId(req.params[param])) {
        return res.status(400).json({ message: `Invalid ${param}` });
      }
    }
    next();
  };
}
// ===== FEATURE: Study Section ObjectId validation - END =====
