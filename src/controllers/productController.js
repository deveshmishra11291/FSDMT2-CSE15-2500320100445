const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const ALLOWED_PRODUCT_FIELDS = ['productName', 'category', 'price', 'stock', 'description'];

/**
 * Pick only allowed fields from request body.
 */
function pickProductFields(body = {}) {
  const payload = {};
  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * POST /api/products - Add a new product
 */
const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(pickProductFields(req.body));
  res.status(201).json({
    success: true,
    message: 'Product added successfully',
    data: product,
  });
});

/**
 * Escape special RegExp characters in user query strings.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/products - Retrieve all products (supports optional category & search filters)
 */
const getAllProducts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category) {
    filter.category = new RegExp(`^${escapeRegex(req.query.category.trim())}$`, 'i');
  }
  if (req.query.search) {
    filter.productName = new RegExp(escapeRegex(req.query.search.trim()), 'i');
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: products.length,
    data: products,
  });
});

/**
 * GET /api/products/:id - Retrieve product by ID
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  res.status(200).json({
    success: true,
    data: product,
  });
});

/**
 * PUT /api/products/:id - Update product by ID
 */
const updateProduct = asyncHandler(async (req, res) => {
  const updates = pickProductFields(req.body);
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid product fields provided for update',
    });
  }

  const product = await Product.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: product,
  });
});

/**
 * DELETE /api/products/:id - Delete product by ID
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
    data: product,
  });
});

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
