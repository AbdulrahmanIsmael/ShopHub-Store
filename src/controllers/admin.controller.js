import path from "node:path";
import { fileURLToPath } from "node:url";

import Product from "../models/product.model.js";

import { deleteFile } from "../utils/file.js";

import { handleError, handleServerError } from "../utils/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deleteProductImage = async (imageUrl) => {
  if (!imageUrl || /^https?:\/\//i.test(imageUrl)) return;
  const imagePath = path.join(
    __dirname,
    "..",
    "images",
    path.basename(imageUrl),
  );
  await deleteFile(imagePath);
};

// get the add product admin page
export const getAddProductPage = (req, res) => {
  res.render("admin/form-product.ejs", {
    title: "Admin - Add Product",
    editing: false,
    product: {},
    errorMessage: req.flash("error"),
    oldInputs: {
      productName: "",
      productQuantity: "",
      productPrice: "",
      productImage: "",
      productDesc: "",
    },
    validationErrors: [],
  });
};

// get the edit product admin page
export const getEditProductPage = async (req, res) => {
  const editQuery = req.query.edit;
  if (!editQuery) return res.redirect("/");

  try {
    const productId = req.params.productId;
    const product = await Product.findById(productId);

    if (!product || product.userId.toString() !== req.session.userId)
      return res.redirect("/");
    res.render("admin/form-product.ejs", {
      title: "Admin - Edit Product",
      editing: editQuery,
      product,
      errorMessage: req.flash("error"),
      oldInputs: {
        productName: "",
        productQuantity: "",
        productPrice: "",
        productImage: "",
        productDesc: "",
      },
      validationErrors: [],
    });
  } catch (err) {
    handleError(res, err);
  }
};

// get the products admin page
export const getAdminProductsPage = async (req, res) => {
  try {
    const products = await Product.find({ userId: req.session.userId });
    res.render("admin/products.ejs", {
      title: "Admin - Products",
      products,
    });
  } catch (err) {
    handleError(res, err);
  }
};

// Post request to edit an existing product
export const postEditProduct = async (req, res, next) => {
  try {
    const {
      productId,
      productName,
      productQuantity,
      productPrice,
      productDesc,
    } = req.body;

    const image = req.file;

    const product = await Product.findById(productId);
    if (!product || product.userId.toString() !== req.session.userId)
      return res.redirect("/");

    product.title = productName;
    product.price = productPrice;
    product.quantity = productQuantity;
    product.description = productDesc;
    if (image) {
      await deleteProductImage(product.imageUrl);
      product.imageUrl = "/" + image.filename;
    }

    await product.save();
    res.redirect("/admin/products");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};

export const postDeleteProduct = async (req, res, next) => {
  try {
    const productId = req.params.productId;
    const product = await Product.findById(productId);

    if (!product || product.userId.toString() !== req.session.userId)
      return res.redirect("/");

    await deleteProductImage(product.imageUrl);

    await Product.deleteOne({ _id: productId, userId: req.session.userId });
    res.redirect("/admin/products");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};

// add new product (POST)
export const postAddProduct = async (req, res, next) => {
  try {
    const { productName, productQuantity, productPrice, productDesc } =
      req.body;

    const image = req.file;
    if (!image) {
      req.flash("error", "Attached image file not supported!");
      return res.redirect("/admin/add-product");
    }
    const productImage = "/" + req.file.filename;

    const product = new Product({
      title: productName,
      price: productPrice,
      quantity: productQuantity,
      imageUrl: productImage,
      description: productDesc,
      userId: req.session.userId,
    });

    await product.save();
    console.log("Created product!");
    res.redirect("/admin/products");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};
