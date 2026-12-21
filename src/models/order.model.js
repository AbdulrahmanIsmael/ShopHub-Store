import { Schema, model } from "mongoose";

import Product from "./product.model.js";

const orderSchema = new Schema({
  products: [
    {
      title: { type: String, required: true },
      price: { type: Number, required: true },
      description: String,
      imageUrl: String,
      quantity: { type: Number, required: true },
    },
  ],
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  createdAt: {
    type: String,
  },
});

orderSchema.statics.createOrder = async function (cartItems, userId) {
  try {
    const productIds = cartItems.map((item) => item.productId);
    if (!productIds.length) return Promise.reject("No Products included!");

    const products = await Product.find({ _id: { $in: productIds } }).select(
      "title price description imageUrl",
    );

    const orderItems = products.map((product) => ({
      ...product.toObject(),
      quantity: cartItems.find((item) => {
        const itemProdId = item.productId._id || item.productId;
        return itemProdId.toString() === product._id.toString();
      })?.quantity,
    }));

    await new this({
      products: orderItems,
      userId,
      createdAt: new Date().toISOString(),
    }).save();
    console.log("Order created!");
  } catch (err) {
    console.error(err);
  }
};

orderSchema.statics.checkOrderIdentity = async function (orderId, userId) {
  try {
    const order = await this.findById(orderId);
    if (!order) return false;
    return order.userId.toString() === userId.toString() ? order : false;
  } catch (err) {
    throw new Error(err);
  }
};

const Order = model("Order", orderSchema);

export default Order;
