import express from "express";
import {
  createProduct,
  getAllProducts,
  getSingleProduct,
  getMyProducts,
  deleteProduct,
  updateProduct
} from "../controllers/productController.js";

import { upload } from "../middleware/upload.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// ✅ CREATE PRODUCT
router.post(
  "/products",
  auth,
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "video", maxCount: 1 },
  ]),
  createProduct
);

// ✅ GET MY PRODUCTS  ⭐ MUST BE ABOVE :id
router.get(
  "/products/my",
  (req, res, next) => {
    console.log("ROUTE HIT");
    next();
  },
  auth,
  getMyProducts
);

// ✅ GET ALL PRODUCTS
router.get("/products", getAllProducts);

// ✅ GET SINGLE PRODUCT (ALWAYS LAST)
router.get("/products/:id", getSingleProduct);

// ✅ DELETE PRODUCT
router.delete("/products/:id", auth, deleteProduct);

// ✅ UPDATE PRODUCT
router.put(
  "/products/:id",
  auth,
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "video", maxCount: 1 },
  ]),
  updateProduct
);

export default router;