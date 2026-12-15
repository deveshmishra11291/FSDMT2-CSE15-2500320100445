const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Validate positive integer quantity.
 */
function parsePositiveQuantity(rawQuantity) {
  if (rawQuantity === undefined || rawQuantity === null) {
    return { error: 'quantity is required' };
  }
  if (typeof rawQuantity !== 'number' || !Number.isFinite(rawQuantity) || rawQuantity <= 0) {
    return { error: 'quantity must be greater than zero' };
  }
  if (!Number.isInteger(rawQuantity)) {
    return { error: 'quantity must be a whole number' };
  }
  return { value: rawQuantity };
}

/**
 * POST /api/cart - Add a product to cart
 */
const addToCart = asyncHandler(async (req, res) => {
  const { userName, productId, quantity } = req.body;

  if (!userName || typeof userName !== 'string' || !userName.trim()) {
    return res.status(400).json({
      success: false,
      message: 'userName is required',
    });
  }

  if (!productId || !mongoose.isValidObjectId(productId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid productId is required',
    });
  }

  const parsedQty = parsePositiveQuantity(quantity);
  if (parsedQty.error) {
    return res.status(400).json({
      success: false,
      message: parsedQty.error,
    });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  const trimmedUser = userName.trim();
  const existingItem = await Cart.findOne({ userName: trimmedUser, productId });
  const desiredQuantity = existingItem ? existingItem.quantity + parsedQty.value : parsedQty.value;

  if (product.stock < desiredQuantity) {
    return res.status(400).json({
      success: false,
      message: `Insufficient product stock. Available: ${product.stock}`,
    });
  }

  let cartItem;
  let statusCode;

  if (existingItem) {
    existingItem.quantity = desiredQuantity;
    cartItem = await existingItem.save();
    statusCode = 200;
  } else {
    cartItem = await Cart.create({
      userName: trimmedUser,
      productId,
      quantity: parsedQty.value,
    });
    statusCode = 201;
  }

  await cartItem.populate('productId');

  res.status(statusCode).json({
    success: true,
    message: 'Product added to cart successfully',
    data: cartItem,
  });
});

/**
 * GET /api/cart/:userName - Retrieve cart items of a user
 */
const getCartByUser = asyncHandler(async (req, res) => {
  const userName = req.params.userName.trim();
  const items = await Cart.find({ userName }).populate('productId').sort({ addedAt: -1 });

  const totalAmount = items.reduce((sum, item) => {
    const price = item.productId && typeof item.productId.price === 'number' ? item.productId.price : 0;
    return sum + price * item.quantity;
  }, 0);

  res.status(200).json({
    success: true,
    count: items.length,
    totalAmount,
    data: items,
  });
});

/**
 * PUT /api/cart/:id - Update product quantity in cart
 */
const updateCartItem = asyncHandler(async (req, res) => {
  const parsedQty = parsePositiveQuantity(req.body.quantity);
  if (parsedQty.error) {
    return res.status(400).json({
      success: false,
      message: parsedQty.error,
    });
  }

  const cartItem = await Cart.findById(req.params.id);
  if (!cartItem) {
    return res.status(404).json({
      success: false,
      message: 'Cart item not found',
    });
  }

  const product = await Product.findById(cartItem.productId);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Associated product not found',
    });
  }

  if (product.stock < parsedQty.value) {
    return res.status(400).json({
      success: false,
      message: `Insufficient product stock. Available: ${product.stock}`,
    });
  }

  cartItem.quantity = parsedQty.value;
  await cartItem.save();
  await cartItem.populate('productId');

  res.status(200).json({
    success: true,
    message: 'Cart item updated successfully',
    data: cartItem,
  });
});

/**
 * DELETE /api/cart/:id - Remove an item from cart
 */
const removeCartItem = asyncHandler(async (req, res) => {
  const cartItem = await Cart.findByIdAndDelete(req.params.id);
  if (!cartItem) {
    return res.status(404).json({
      success: false,
      message: 'Cart item not found',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Item removed from cart successfully',
    data: cartItem,
  });
});

module.exports = {
  addToCart,
  getCartByUser,
  updateCartItem,
  removeCartItem,
};
