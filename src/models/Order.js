const mongoose = require('mongoose');

const orderProductSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'productId is required'],
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'quantity must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'quantity must be a whole number',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userName: {
      type: String,
      required: [true, 'userName is required'],
      trim: true,
    },
    products: {
      type: [orderProductSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one product',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'totalAmount cannot be negative'],
    },
    orderStatus: {
      type: String,
      enum: {
        values: ['Placed', 'Shipped', 'Delivered'],
        message: 'orderStatus must be Placed, Shipped, or Delivered',
      },
      default: 'Placed',
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('Order', orderSchema);
