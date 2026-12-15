const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');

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
  await Cart.deleteMany({});
  await Product.deleteMany({});
});

describe('Module 2: Shopping Cart Management (/api/cart)', () => {
  it('POST /api/cart adds an existing product to cart and populates product reference', async () => {
    const product = await Product.create({
      productName: 'Mechanical Keyboard',
      category: 'Electronics',
      price: 120,
      stock: 10,
      description: 'RGB keyboard',
    });

    const res = await request(app).post('/api/cart').send({
      userName: 'alice',
      productId: product._id.toString(),
      quantity: 2,
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.userName, 'alice');
    assert.equal(res.body.data.quantity, 2);
    assert.equal(res.body.data.productId._id, product._id.toString());
    assert.equal(res.body.data.productId.productName, 'Mechanical Keyboard');
    assert.ok(res.body.data.addedAt);
  });

  it('POST /api/cart rejects missing product, invalid quantity (<=0), and insufficient stock', async () => {
    const product = await Product.create({
      productName: 'Webcam',
      category: 'Electronics',
      price: 60,
      stock: 3,
    });

    const missingProductId = new mongoose.Types.ObjectId();
    const resMissing = await request(app).post('/api/cart').send({
      userName: 'alice',
      productId: missingProductId.toString(),
      quantity: 1,
    });
    assert.equal(resMissing.status, 404);

    const resZeroQty = await request(app).post('/api/cart').send({
      userName: 'alice',
      productId: product._id.toString(),
      quantity: 0,
    });
    assert.equal(resZeroQty.status, 400);

    const resNegQty = await request(app).post('/api/cart').send({
      userName: 'alice',
      productId: product._id.toString(),
      quantity: -2,
    });
    assert.equal(resNegQty.status, 400);

    const resOverStock = await request(app).post('/api/cart').send({
      userName: 'alice',
      productId: product._id.toString(),
      quantity: 5,
    });
    assert.equal(resOverStock.status, 400);
  });

  it('POST /api/cart increments quantity for same user + product while enforcing stock', async () => {
    const product = await Product.create({
      productName: 'SSD 1TB',
      category: 'Storage',
      price: 90,
      stock: 4,
    });

    const first = await request(app).post('/api/cart').send({
      userName: 'bob',
      productId: product._id.toString(),
      quantity: 2,
    });
    assert.equal(first.status, 201);

    const second = await request(app).post('/api/cart').send({
      userName: 'bob',
      productId: product._id.toString(),
      quantity: 2,
    });
    assert.equal(second.status, 200);
    assert.equal(second.body.data.quantity, 4);

    const thirdOverStock = await request(app).post('/api/cart').send({
      userName: 'bob',
      productId: product._id.toString(),
      quantity: 1,
    });
    assert.equal(thirdOverStock.status, 400);
  });

  it('GET /api/cart/:userName retrieves user cart items with populated product info', async () => {
    const p1 = await Product.create({ productName: 'Mouse', category: 'Electronics', price: 25, stock: 10 });
    const p2 = await Product.create({ productName: 'Pad', category: 'Accessories', price: 15, stock: 10 });

    await Cart.create([
      { userName: 'alice', productId: p1._id, quantity: 2 },
      { userName: 'alice', productId: p2._id, quantity: 1 },
      { userName: 'bob', productId: p1._id, quantity: 1 },
    ]);

    const res = await request(app).get('/api/cart/alice');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.count, 2);
    assert.equal(res.body.totalAmount, 65);
    assert.equal(res.body.data.length, 2);
    assert.ok(res.body.data[0].productId.productName);
  });

  it('PUT /api/cart/:id updates quantity and checks stock and > 0 constraint', async () => {
    const product = await Product.create({ productName: 'Speaker', category: 'Audio', price: 80, stock: 5 });
    const cartItem = await Cart.create({ userName: 'alice', productId: product._id, quantity: 1 });

    const okRes = await request(app).put(`/api/cart/${cartItem._id}`).send({ quantity: 4 });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.quantity, 4);

    const overStockRes = await request(app).put(`/api/cart/${cartItem._id}`).send({ quantity: 6 });
    assert.equal(overStockRes.status, 400);

    const zeroRes = await request(app).put(`/api/cart/${cartItem._id}`).send({ quantity: 0 });
    assert.equal(zeroRes.status, 400);

    const missingRes = await request(app).put(`/api/cart/${new mongoose.Types.ObjectId()}`).send({ quantity: 2 });
    assert.equal(missingRes.status, 404);
  });

  it('DELETE /api/cart/:id removes an item from cart', async () => {
    const product = await Product.create({ productName: 'Charger', category: 'Accessories', price: 20, stock: 10 });
    const cartItem = await Cart.create({ userName: 'alice', productId: product._id, quantity: 1 });

    const delRes = await request(app).delete(`/api/cart/${cartItem._id}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);

    const delAgainRes = await request(app).delete(`/api/cart/${cartItem._id}`);
    assert.equal(delAgainRes.status, 404);
  });
});
