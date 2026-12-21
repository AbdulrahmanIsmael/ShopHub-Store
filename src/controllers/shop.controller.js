import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import PDFDocument from "pdfkit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import Product from "../models/product.model.js";
import Order from "../models/order.model.js";

import { handleError, handleServerError } from "../utils/errorHandler.js";

// get the main page
export const getHome = async (req, res) => {
  try {
    const products = await Product.find();

    res.render("shop/index", {
      title: "Shop",
      products,
    });
  } catch (err) {
    handleError(res, err);
  }
};

// get the cart page
export const getCart = async (req, res) => {
  try {
    const user = req.user;
    const userProducts = await user.getCart();
    const totalPrice = userProducts.reduce(
      (acc, prod) => +acc + +prod?.price * +prod?.quantity || 0,
      0,
    );

    res.render("shop/cart", {
      title: "My Cart",
      products: userProducts,
      totalPrice: totalPrice ?? 0,
    });
  } catch (err) {
    handleError(res, err);
  }
};

// get the orders page
export const getOrders = async (req, res) => {
  try {
    const userId = req.session.userId;
    const userOrders = await Order.find({ userId });

    res.render("shop/orders", {
      title: "My Orders",
      orders: userOrders,
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const getInvoice = async (req, res, next) => {
  try {
    const orderId = req.params.orderId;
    const order = await Order.checkOrderIdentity(orderId, req.user._id);
    if (!order)
      throw new Error(
        "You can't download an invoice that doesn't belong to you",
      );

    const invoiceName = `${orderId}-invoice.pdf`;
    const invoicePath = path.join(
      __dirname,
      "..",
      "data",
      "invoices",
      invoiceName,
    );

    const pdfDoc = new PDFDocument();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${invoiceName}"`,
    );

    pdfDoc.pipe(fs.createWriteStream(invoicePath));
    pdfDoc.pipe(res);

    pdfDoc.fontSize(26).text("Invoice", {
      underline: true,
      align: "center",
    });

    let total = 0;
    order.products.forEach((prod) => {
      total += +prod.price * +prod.quantity;
      pdfDoc
        .fontSize(14)
        .text(`${prod.title} - ${prod.quantity} x $${prod.price}`);
    });
    pdfDoc.fontSize(20).text(`Total Price: $${total}`);

    pdfDoc.end();
  } catch (err) {
    next(err);
  }
};

// add product to cart
export const postCart = async (req, res, next) => {
  try {
    const user = req.user;
    const productId = req.body.productId;

    await user.addToCart(productId);
    res.redirect("/cart");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};

export const postRemoveFromCart = async (req, res, next) => {
  try {
    const user = req.user;
    await user.removeItemFromCart(req.body.productId);
    res.redirect("/cart");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};

// post new order
export const postOrder = async (req, res, next) => {
  try {
    const user = req.user;
    const populatedUser = await user.populate("cart.items.productId");

    await Order.createOrder(populatedUser.cart.items, req.user._id);
    await user.clearCart();
    res.redirect("/orders");
  } catch (err) {
    handleServerError(err, 500, next);
  }
};
