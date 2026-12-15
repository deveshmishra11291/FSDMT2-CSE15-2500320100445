const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

describe('Service & Health Endpoints', () => {
  it('GET / returns API metadata and mounted module paths', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.modules.products, '/api/products');
    assert.equal(res.body.modules.cart, '/api/cart');
    assert.equal(res.body.modules.orders, '/api/orders');
    assert.equal(res.body.modules.health, '/api/health');
  });

  it('GET /api/health returns healthy status and timestamp', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'healthy');
    assert.ok(res.body.timestamp);
  });
});
