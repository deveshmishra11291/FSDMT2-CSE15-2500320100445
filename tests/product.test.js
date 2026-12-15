const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Product = require('../src/models/Product');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Product.deleteMany({});
});

describe('Module 1: Product Management (/api/products)', () => {
  it('POST /api/products adds a new product with all required attributes', async () => {
    const payload = {
      productName: 'Wireless Mouse',
      category: 'Electronics',
      price: 29.99,
      stock: 50,
      description: 'Ergonomic wireless mouse',
    };

    const res = await request(app).post('/api/products').send(payload);

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.productName, payload.productName);
    assert.equal(res.body.data.category, payload.category);
    assert.equal(res.body.data.price, payload.price);
    assert.equal(res.body.data.stock, payload.stock);
    assert.equal(res.body.data.description, payload.description);
    assert.ok(res.body.data._id);
    assert.ok(res.body.data.createdAt);
  });

  it('POST /api/products rejects missing required fields or negative values', async () => {
    const resMissing = await request(app).post('/api/products').send({ productName: 'Incomplete' });
    assert.equal(resMissing.status, 400);
    assert.equal(resMissing.body.success, false);

    const resNegative = await request(app).post('/api/products').send({
      productName: 'Keyboard',
      category: 'Electronics',
      price: -10,
      stock: 5,
    });
    assert.equal(resNegative.status, 400);
    assert.equal(resNegative.body.success, false);
  });

  it('GET /api/products retrieves all products and supports category filter', async () => {
    await Product.create([
      { productName: 'Laptop', category: 'Electronics', price: 999, stock: 10, description: '14-inch laptop' },
      { productName: 'Desk Chair', category: 'Furniture', price: 199, stock: 15, description: 'Mesh chair' },
    ]);

    const allRes = await request(app).get('/api/products');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.success, true);
    assert.equal(allRes.body.count, 2);
    assert.equal(allRes.body.data.length, 2);

    const filteredRes = await request(app).get('/api/products?category=electronics');
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.body.count, 1);
    assert.equal(filteredRes.body.data[0].productName, 'Laptop');
  });

  it('GET /api/products/:id retrieves product by ID and handles invalid/missing IDs', async () => {
    const created = await Product.create({
      productName: 'Monitor',
      category: 'Electronics',
      price: 249,
      stock: 8,
      description: '27-inch IPS monitor',
    });

    const foundRes = await request(app).get(`/api/products/${created._id}`);
    assert.equal(foundRes.status, 200);
    assert.equal(foundRes.body.data.productName, 'Monitor');

    const invalidIdRes = await request(app).get('/api/products/not-a-valid-id');
    assert.equal(invalidIdRes.status, 400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app).get(`/api/products/${missingId}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('PUT /api/products/:id updates a product and validates input', async () => {
    const created = await Product.create({
      productName: 'Headphones',
      category: 'Audio',
      price: 79,
      stock: 20,
      description: 'Wired headphones',
    });

    const updateRes = await request(app)
      .put(`/api/products/${created._id}`)
      .send({ price: 69, stock: 25 });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.price, 69);
    assert.equal(updateRes.body.data.stock, 25);

    const badUpdateRes = await request(app)
      .put(`/api/products/${created._id}`)
      .send({ price: -5 });
    assert.equal(badUpdateRes.status, 400);
  });

  it('DELETE /api/products/:id deletes a product', async () => {
    const created = await Product.create({
      productName: 'USB Cable',
      category: 'Accessories',
      price: 9.99,
      stock: 100,
      description: 'USB-C cable',
    });

    const delRes = await request(app).delete(`/api/products/${created._id}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);

    const afterDel = await request(app).get(`/api/products/${created._id}`);
    assert.equal(afterDel.status, 404);
  });
});
