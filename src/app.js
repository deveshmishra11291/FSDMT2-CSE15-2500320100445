const express = require('express');
const cors = require('cors');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'E-Commerce Management System API is running',
    modules: {
      products: '/api/products',
      cart: '/api/cart',
    },
  });
});

// Module 1: Product Management
app.use('/api/products', productRoutes);

// Module 2: Shopping Cart Management
app.use('/api/cart', cartRoutes);

// 404 & global error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
