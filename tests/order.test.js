const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');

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
  await Order.deleteMany({});
  await Cart.deleteMany({});
  await Product.deleteMany({});
});

describe('Module 3: Order Management (/api/orders)', () => {
  it('POST /api/orders places an order, calculates totalAmount dynamically, sets status Placed, and reduces stock', async () => {
    const p1 = await Product.create({ productName: 'Laptop', category: 'Electronics', price: 1000, stock: 5 });
    const p2 = await Product.create({ productName: 'Mouse', category: 'Electronics', price: 25, stock: 10 });

    const res = await request(app)
      .post('/api/orders')
      .send({
        userName: 'alice',
        products: [
          { productId: p1._id.toString(), quantity: 2 },
          { productId: p2._id.toString(), quantity: 4 },
        ],
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.userName, 'alice');
    assert.equal(res.body.data.totalAmount, 2100);
    assert.equal(res.body.data.orderStatus, 'Placed');
    assert.equal(res.body.data.products.length, 2);
    assert.ok(res.body.data.orderDate);

    const updatedP1 = await Product.findById(p1._id);
    const updatedP2 = await Product.findById(p2._id);
    assert.equal(updatedP1.stock, 3);
    assert.equal(updatedP2.stock, 6);
  });

  it('POST /api/orders supports placing an order directly from user cart and clears cart', async () => {
    const p = await Product.create({ productName: 'Headset', category: 'Audio', price: 50, stock: 8 });
    await Cart.create({ userName: 'bob', productId: p._id, quantity: 3 });

    const res = await request(app).post('/api/orders').send({ userName: 'bob' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.totalAmount, 150);
    assert.equal(res.body.data.orderStatus, 'Placed');

    const remainingCart = await Cart.find({ userName: 'bob' });
    assert.equal(remainingCart.length, 0);

    const updatedP = await Product.findById(p._id);
    assert.equal(updatedP.stock, 5);
  });

  it('POST /api/orders rejects unavailable stock without reducing any product stock', async () => {
    const p1 = await Product.create({ productName: 'Monitor', category: 'Electronics', price: 300, stock: 5 });
    const p2 = await Product.create({ productName: 'Webcam', category: 'Electronics', price: 80, stock: 1 });

    const res = await request(app)
      .post('/api/orders')
      .send({
        userName: 'alice',
        products: [
          { productId: p1._id.toString(), quantity: 2 },
          { productId: p2._id.toString(), quantity: 3 },
        ],
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);

    // Ensure p1 stock was NOT reduced
    const unchangedP1 = await Product.findById(p1._id);
    assert.equal(unchangedP1.stock, 5);
  });

  it('GET /api/orders and GET /api/orders/:id retrieve orders accurately', async () => {
    const p = await Product.create({ productName: 'USB Hub', category: 'Accessories', price: 30, stock: 10 });
    const order = await Order.create({
      userName: 'alice',
      products: [{ productId: p._id, productName: p.productName, price: 30, quantity: 2, subtotal: 60 }],
      totalAmount: 60,
    });

    const listRes = await request(app).get('/api/orders');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.count, 1);

    const byIdRes = await request(app).get(`/api/orders/${order._id}`);
    assert.equal(byIdRes.status, 200);
    assert.equal(byIdRes.body.data._id, order._id.toString());

    const notFoundRes = await request(app).get(`/api/orders/${new mongoose.Types.ObjectId()}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('PUT /api/orders/:id/status updates status to Shipped or Delivered and rejects invalid statuses', async () => {
    const p = await Product.create({ productName: 'SSD', category: 'Storage', price: 100, stock: 5 });
    const order = await Order.create({
      userName: 'alice',
      products: [{ productId: p._id, productName: p.productName, price: 100, quantity: 1, subtotal: 100 }],
      totalAmount: 100,
    });

    const shippedRes = await request(app)
      .put(`/api/orders/${order._id}/status`)
      .send({ orderStatus: 'Shipped' });
    assert.equal(shippedRes.status, 200);
    assert.equal(shippedRes.body.data.orderStatus, 'Shipped');

    const deliveredRes = await request(app)
      .put(`/api/orders/${order._id}/status`)
      .send({ orderStatus: 'Delivered' });
    assert.equal(deliveredRes.status, 200);
    assert.equal(deliveredRes.body.data.orderStatus, 'Delivered');

    const invalidRes = await request(app)
      .put(`/api/orders/${order._id}/status`)
      .send({ orderStatus: 'Cancelled' });
    assert.equal(invalidRes.status, 400);

    const resetPlacedRes = await request(app)
      .put(`/api/orders/${order._id}/status`)
      .send({ orderStatus: 'Placed' });
    assert.equal(resetPlacedRes.status, 400);
  });
});
