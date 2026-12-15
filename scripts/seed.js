require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Product = require('../src/models/Product');

const SAMPLE_PRODUCTS = [
  {
    productName: 'Wireless Ergonomic Mouse',
    category: 'Electronics',
    price: 1299,
    stock: 30,
    description: '2.4GHz wireless mouse with adjustable DPI',
  },
  {
    productName: 'Mechanical Gaming Keyboard',
    category: 'Electronics',
    price: 3499,
    stock: 15,
    description: 'Compact TKL mechanical keyboard with tactile switches',
  },
  {
    productName: 'USB-C Multiport Hub',
    category: 'Accessories',
    price: 1799,
    stock: 25,
    description: '6-in-1 aluminum USB-C adapter with HDMI and PD charging',
  },
  {
    productName: 'Laptop Stand Aluminum',
    category: 'Furniture',
    price: 1499,
    stock: 20,
    description: 'Foldable ventilated stand for 11-16 inch laptops',
  },
];

async function seedDatabase() {
  try {
    await connectDB();
    await Product.deleteMany({});
    const inserted = await Product.insertMany(SAMPLE_PRODUCTS);
    console.log(`Seeded ${inserted.length} sample products.`);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
