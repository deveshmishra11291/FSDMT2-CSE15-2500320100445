const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'MT2-LABEXAM E-Commerce Management System API',
    version: '1.0.0',
    modules: {
      products: '/api/products',
      cart: '/api/cart',
      orders: '/api/orders',
      health: '/api/health',
    },
  });
});

app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    success: true,
    status: 'healthy',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Module 1: Product Management
app.use('/api/products', productRoutes);

// Module 2: Shopping Cart Management
app.use('/api/cart', cartRoutes);

// Module 3: Order Management
app.use('/api/orders', orderRoutes);

// 404 & global error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
