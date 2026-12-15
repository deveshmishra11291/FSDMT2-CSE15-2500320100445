# E-Commerce Management System (Backend REST API)

Backend REST API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

## Implemented Modules

### Module 1: Product Management
Schema (`Product`):
- `productName` (String, required)
- `category` (String, required)
- `price` (Number, required, min `0`)
- `stock` (Number, required, min `0`)
- `description` (String, default `""`)
- `createdAt` (Date, default `Date.now`)

Endpoints:
- `POST /api/products` — Add a new product
- `GET /api/products` — Retrieve all products (supports optional `?category=` and `?search=` query params)
- `GET /api/products/:id` — Retrieve product by ID
- `PUT /api/products/:id` — Update product by ID
- `DELETE /api/products/:id` — Delete product by ID

## Setup & Run

```bash
npm install
# Configure MONGODB_URI and PORT in .env if needed (defaults: port 5000, mongodb://127.0.0.1:27017/ecommerce_db)
npm start
```

## Run Tests

```bash
npm test
```
