const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const asyncHandler = require('../utils/asyncHandler');

const ALLOWED_STATUS_UPDATES = ['Shipped', 'Delivered'];

/**
 * Validate and aggregate requested product items by productId.
 */
function aggregateRequestedItems(rawItems) {
  const totalsById = new Map();

  for (const item of rawItems) {
    if (!item || !item.productId || !mongoose.isValidObjectId(item.productId)) {
      return { error: 'Each product item must have a valid productId' };
    }
    const qty = item.quantity;
    if (typeof qty !== 'number' || !Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      return { error: 'Each product quantity must be a whole number greater than zero' };
    }

    const idStr = item.productId.toString();
    totalsById.set(idStr, (totalsById.get(idStr) || 0) + qty);
  }

  return { totalsById };
}

/**
 * POST /api/orders - Place a new order (from request products array or user's cart)
 */
const placeOrder = asyncHandler(async (req, res) => {
  const { userName, products } = req.body;

  if (!userName || typeof userName !== 'string' || !userName.trim()) {
    return res.status(400).json({
      success: false,
      message: 'userName is required',
    });
  }

  const trimmedUser = userName.trim();
  let sourceFromCart = false;
  let requestedItems = products;

  if (requestedItems === undefined) {
    const cartItems = await Cart.find({ userName: trimmedUser });
    if (cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No products provided and shopping cart is empty',
      });
    }
    sourceFromCart = true;
    requestedItems = cartItems.map((item) => ({
      productId: item.productId.toString(),
      quantity: item.quantity,
    }));
  } else if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'products must be a non-empty array',
    });
  }

  const aggregated = aggregateRequestedItems(requestedItems);
  if (aggregated.error) {
    return res.status(400).json({
      success: false,
      message: aggregated.error,
    });
  }

  const productIds = Array.from(aggregated.totalsById.keys());
  const dbProducts = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

  const orderProducts = [];
  let totalAmount = 0;

  for (const [productId, quantity] of aggregated.totalsById.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found: ${productId}`,
      });
    }

    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for ${product.productName}. Available: ${product.stock}`,
      });
    }

    const subtotal = Number((product.price * quantity).toFixed(2));
    totalAmount += subtotal;

    orderProducts.push({
      productId: product._id,
      productName: product.productName,
      price: product.price,
      quantity,
      subtotal,
    });
  }

  totalAmount = Number(totalAmount.toFixed(2));

  // Reduce product stock atomically with rollback protection if a concurrent update fails
  const decremented = [];
  for (const item of orderProducts) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );

    if (!updated) {
      for (const prev of decremented) {
        await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } });
      }
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for ${item.productName}`,
      });
    }
    decremented.push(item);
  }

  const order = await Order.create({
    userName: trimmedUser,
    products: orderProducts,
    totalAmount,
    orderStatus: 'Placed',
  });

  if (sourceFromCart) {
    await Cart.deleteMany({ userName: trimmedUser });
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: order,
  });
});

/**
 * GET /api/orders - Retrieve all orders
 */
const getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.userName) {
    filter.userName = req.query.userName.trim();
  }
  if (req.query.orderStatus) {
    filter.orderStatus = req.query.orderStatus.trim();
  }

  const orders = await Order.find(filter).populate('products.productId').sort({ orderDate: -1 });
  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

/**
 * GET /api/orders/:id - Retrieve order by ID
 */
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('products.productId');
  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found',
    });
  }

  res.status(200).json({
    success: true,
    data: order,
  });
});

/**
 * PUT /api/orders/:id/status - Update order status (Shipped or Delivered)
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus } = req.body;

  if (!orderStatus || !ALLOWED_STATUS_UPDATES.includes(orderStatus)) {
    return res.status(400).json({
      success: false,
      message: 'orderStatus can only be updated to Shipped or Delivered',
    });
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found',
    });
  }

  order.orderStatus = orderStatus;
  await order.save();

  res.status(200).json({
    success: true,
    message: 'Order status updated successfully',
    data: order,
  });
});

module.exports = {
  placeOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
