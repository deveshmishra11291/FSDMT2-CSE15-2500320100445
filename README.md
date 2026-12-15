# MT2-LABEXAM — E-Commerce Management System REST API

![Node.js](https://img.shields.io/badge/Node.js-Express%204-339933?style=flat-square&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Testing](https://img.shields.io/badge/Tests-19%20Passing-brightgreen?style=flat-square)
![Architecture](https://img.shields.io/badge/Pattern-MVC%20Modular%20REST-blue?style=flat-square)

A modular, production-structured **E-Commerce Management System** backend REST API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. It implements end-to-end **Product Catalog Management**, **Reference-Linked Shopping Cart Management**, and **Stock-Safe Order Processing**, complete with centralized error handling, health diagnostics, database seeding, and automated in-memory MongoDB integration tests.

---

## Table of Contents

- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Data Models & Schema Dictionary](#data-models--schema-dictionary)
- [Business Rules & Integrity Guarantees](#business-rules--integrity-guarantees)
- [Environment Setup & Scripts](#environment-setup--scripts)
- [Complete API Reference & Payloads](#complete-api-reference--payloads)
- [Error Handling & HTTP Status Codes](#error-handling--http-status-codes)
- [Automated Test Suite](#automated-test-suite)

---

## System Architecture

```mermaid
flowchart LR
    Client["Client / Postman / cURL"] --> Express["Express App (app.js)"]
    Express --> Health["GET / & GET /api/health"]
    Express --> ProdRoute["/api/products (productRoutes)"]
    Express --> CartRoute["/api/cart (cartRoutes)"]
    Express --> OrderRoute["/api/orders (orderRoutes)"]

    ProdRoute --> ProdCtrl["productController.js"]
    CartRoute --> CartCtrl["cartController.js"]
    OrderRoute --> OrderCtrl["orderController.js"]

    ProdCtrl --> ProductModel["Product Model"]
    CartCtrl --> CartModel["Cart Model (ref Product)"]
    CartCtrl --> ProductModel
    OrderCtrl --> OrderModel["Order Model (ref Product)"]
    OrderCtrl --> CartModel
    OrderCtrl --> ProductModel

    Express --> Err["notFound & errorHandler Middleware"]
```

---

## Project Structure

```text
MT2-LABEXAM/
├── .env.example                    # Environment template (PORT, MONGODB_URI)
├── .gitignore                      # Excludes node_modules and .env
├── package.json                    # Scripts (start, dev, seed, test) & dependencies
├── scripts/
│   └── seed.js                     # Standalone sample catalog seeder
├── src/
│   ├── config/
│   │   └── db.js                   # Mongoose connection manager (connectDB)
│   ├── controllers/
│   │   ├── productController.js    # Module 1: Product CRUD & filtering
│   │   ├── cartController.js       # Module 2: Cart operations & stock checks
│   │   └── orderController.js      # Module 3: Order checkout, stock deduction & status
│   ├── middleware/
│   │   └── errorHandler.js         # 404 fallback, CastError, ValidationError & JSON errors
│   ├── models/
│   │   ├── Product.js              # Product Mongoose schema
│   │   ├── Cart.js                 # Cart Mongoose schema (ObjectId ref -> Product)
│   │   └── Order.js                # Order Mongoose schema (line items + orderStatus enum)
│   ├── routes/
│   │   ├── productRoutes.js        # /api/products router
│   │   ├── cartRoutes.js           # /api/cart router
│   │   └── orderRoutes.js          # /api/orders router
│   ├── utils/
│   │   └── asyncHandler.js         # Promise wrapper forwarding async errors to Express
│   ├── app.js                      # Express app, CORS, JSON parser, routes & health check
│   └── server.js                   # Entrypoint: connects MongoDB and binds HTTP port
└── tests/
    ├── health.test.js              # Service metadata & health check tests
    ├── product.test.js             # Module 1 integration tests
    ├── cart.test.js                # Module 2 integration tests
    └── order.test.js               # Module 3 integration tests
```

---

## Data Models & Schema Dictionary

### 1. `Product` (`src/models/Product.js`)
| Field | Type | Constraints / Validation | Default |
| :--- | :--- | :--- | :--- |
| `productName` | `String` | Required, trimmed | — |
| `category` | `String` | Required, trimmed | — |
| `price` | `Number` | Required, `min: 0` | — |
| `stock` | `Number` | Required, `min: 0` | — |
| `description` | `String` | Trimmed | `""` |
| `createdAt` | `Date` | Auto-generated timestamp | `Date.now` |

### 2. `Cart` (`src/models/Cart.js`)
Indexed on `{ userName: 1, productId: 1 }`.

| Field | Type | Constraints / Validation | Default |
| :--- | :--- | :--- | :--- |
| `userName` | `String` | Required, trimmed | — |
| `productId` | `ObjectId` | Required, `ref: 'Product'` | — |
| `quantity` | `Number` | Required, integer, `min: 1` (`> 0`) | — |
| `addedAt` | `Date` | Auto-generated timestamp | `Date.now` |

### 3. `Order` (`src/models/Order.js`)
| Field | Type | Constraints / Validation | Default |
| :--- | :--- | :--- | :--- |
| `userName` | `String` | Required, trimmed | — |
| `products` | `Array<OrderProduct>` | Non-empty array of `{ productId, productName, price, quantity, subtotal }` | — |
| `totalAmount` | `Number` | Required, `min: 0`, dynamically calculated server-side | — |
| `orderStatus` | `String` | Enum: `'Placed' \| 'Shipped' \| 'Delivered'` | `'Placed'` |
| `orderDate` | `Date` | Auto-generated timestamp | `Date.now` |

---

## Business Rules & Integrity Guarantees

- **Strict Field Whitelisting:** Product create/update endpoints sanitize `req.body` via `pickProductFields` so unexpected fields cannot overwrite schema metadata.
- **Regex-Safe Query Filtering:** `GET /api/products` escapes special regex characters (`escapeRegex`) before matching `?category=` or `?search=`.
- **Cart Deduplication & Stock Enforcement:** Adding the same `productId` for an existing `userName` merges the quantities rather than duplicating rows, verifying combined quantity against live `Product.stock`.
- **Dynamic Server-Side Pricing:** `POST /api/orders` ignores any client-submitted totals and computes `subtotal` and `totalAmount` directly from database `Product.price * quantity`.
- **Atomic Stock Deduction with Rollback:** When placing an order, quantities across duplicate line items are aggregated, all items are verified before any mutation, and stock is decremented using conditional `$inc` (`stock: { $gte: quantity }`) with rollback if a concurrent modification occurs.
- **Cart Checkout Support:** `POST /api/orders` supports both explicit `products: [{ productId, quantity }]` payloads and direct cart checkout (`{ userName }`), automatically clearing the user's cart upon order creation.
- **Restricted Order Lifecycle:** Orders always start as `'Placed'` and `PUT /api/orders/:id/status` permits transitions strictly to `'Shipped'` or `'Delivered'`.

---

## Environment Setup & Scripts

### Prerequisites
- **Node.js** (v18+ recommended; tested on Node v26)
- **MongoDB** (local instance or MongoDB Atlas URI; automated tests run self-contained via `mongodb-memory-server`)

### Configuration
Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ecommerce_db
```

### Available Commands
| Command | Action |
| :--- | :--- |
| `npm install` | Install production and test dependencies |
| `npm run seed` | Reset `products` collection and insert 4 sample products |
| `npm start` | Connect to MongoDB and start Express server |
| `npm run dev` | Start server in watch mode (`node --watch`) |
| `npm test` | Run all 4 integration test suites (`19` test cases) |

---

## Complete API Reference & Payloads

### Service Diagnostics

#### `GET /` — Service Metadata
```json
{
  "success": true,
  "service": "MT2-LABEXAM E-Commerce Management System API",
  "version": "1.0.0",
  "modules": {
    "products": "/api/products",
    "cart": "/api/cart",
    "orders": "/api/orders",
    "health": "/api/health"
  }
}
```

#### `GET /api/health` — Database & Runtime Health
```json
{
  "success": true,
  "status": "healthy",
  "database": "connected",
  "uptimeSeconds": 42,
  "timestamp": "2026-12-15T06:45:00.000Z"
}
```

---

### Module 1: Product Management (`/api/products`)

| Method | Endpoint | Handler | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/products` | `createProduct` | Add a new product |
| `GET` | `/api/products` | `getAllProducts` | List all products (supports `?category=` and `?search=`) |
| `GET` | `/api/products/:id` | `getProductById` | Fetch a single product by ObjectId |
| `PUT` | `/api/products/:id` | `updateProduct` | Update allowed product attributes with validation |
| `DELETE` | `/api/products/:id` | `deleteProduct` | Delete a product by ObjectId |

<details>
<summary><strong>Module 1 Request & Response Examples</strong></summary>

**Create Product (`POST /api/products`)**
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "Wireless Ergonomic Mouse",
    "category": "Electronics",
    "price": 1299,
    "stock": 30,
    "description": "2.4GHz wireless mouse with adjustable DPI"
  }'
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "Product added successfully",
  "data": {
    "_id": "675e1a2b3c4d5e6f7a8b9c01",
    "productName": "Wireless Ergonomic Mouse",
    "category": "Electronics",
    "price": 1299,
    "stock": 30,
    "description": "2.4GHz wireless mouse with adjustable DPI",
    "createdAt": "2026-12-15T06:40:00.000Z"
  }
}
```

**Filter Products (`GET /api/products?category=Electronics&search=Mouse`)**
```bash
curl "http://localhost:5000/api/products?category=Electronics&search=Mouse"
```

**Update Product (`PUT /api/products/:id`)**
```bash
curl -X PUT http://localhost:5000/api/products/675e1a2b3c4d5e6f7a8b9c01 \
  -H "Content-Type: application/json" \
  -d '{ "price": 1199, "stock": 25 }'
```

**Delete Product (`DELETE /api/products/:id`)**
```bash
curl -X DELETE http://localhost:5000/api/products/675e1a2b3c4d5e6f7a8b9c01
```

</details>

---

### Module 2: Shopping Cart Management (`/api/cart`)

| Method | Endpoint | Handler | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/cart` | `addToCart` | Add product to user's cart (or increment existing quantity) |
| `GET` | `/api/cart/:userName` | `getCartByUser` | Fetch populated cart items & computed `totalAmount` |
| `PUT` | `/api/cart/:id` | `updateCartItem` | Update quantity of a cart entry with stock check |
| `DELETE` | `/api/cart/:id` | `removeCartItem` | Remove a cart entry by ObjectId |

<details>
<summary><strong>Module 2 Request & Response Examples</strong></summary>

**Add to Cart (`POST /api/cart`)**
```bash
curl -X POST http://localhost:5000/api/cart \
  -H "Content-Type: application/json" \
  -d '{
    "userName": "devesh",
    "productId": "675e1a2b3c4d5e6f7a8b9c01",
    "quantity": 2
  }'
```
Response (`201 Created` for new entry, `200 OK` when merging quantity):
```json
{
  "success": true,
  "message": "Product added to cart successfully",
  "data": {
    "_id": "675e1b103c4d5e6f7a8b9c10",
    "userName": "devesh",
    "productId": {
      "_id": "675e1a2b3c4d5e6f7a8b9c01",
      "productName": "Wireless Ergonomic Mouse",
      "category": "Electronics",
      "price": 1299,
      "stock": 30
    },
    "quantity": 2,
    "addedAt": "2026-12-15T06:42:00.000Z"
  }
}
```

**Get User Cart (`GET /api/cart/devesh`)**
```bash
curl http://localhost:5000/api/cart/devesh
```
Response (`200 OK`):
```json
{
  "success": true,
  "count": 1,
  "totalAmount": 2598,
  "data": [ ... ]
}
```

**Update Quantity (`PUT /api/cart/:id`)**
```bash
curl -X PUT http://localhost:5000/api/cart/675e1b103c4d5e6f7a8b9c10 \
  -H "Content-Type: application/json" \
  -d '{ "quantity": 3 }'
```

**Remove Cart Item (`DELETE /api/cart/:id`)**
```bash
curl -X DELETE http://localhost:5000/api/cart/675e1b103c4d5e6f7a8b9c10
```

</details>

---

### Module 3: Order Management (`/api/orders`)

| Method | Endpoint | Handler | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | `placeOrder` | Place order from explicit `products` array or user's cart |
| `GET` | `/api/orders` | `getAllOrders` | Retrieve all orders (supports `?userName=` & `?orderStatus=`) |
| `GET` | `/api/orders/:id` | `getOrderById` | Retrieve order details by ObjectId |
| `PUT` | `/api/orders/:id/status` | `updateOrderStatus` | Update order status to `Shipped` or `Delivered` |

<details>
<summary><strong>Module 3 Request & Response Examples</strong></summary>

**Place Order with Explicit Items (`POST /api/orders`)**
```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "userName": "devesh",
    "products": [
      { "productId": "675e1a2b3c4d5e6f7a8b9c01", "quantity": 2 }
    ]
  }'
```

**Place Order Directly from Shopping Cart (`POST /api/orders`)**
```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{ "userName": "devesh" }'
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": {
    "_id": "675e1c503c4d5e6f7a8b9c22",
    "userName": "devesh",
    "products": [
      {
        "productId": "675e1a2b3c4d5e6f7a8b9c01",
        "productName": "Wireless Ergonomic Mouse",
        "price": 1299,
        "quantity": 2,
        "subtotal": 2598
      }
    ],
    "totalAmount": 2598,
    "orderStatus": "Placed",
    "orderDate": "2026-12-15T06:45:00.000Z"
  }
}
```

**Update Order Status (`PUT /api/orders/:id/status`)**
```bash
curl -X PUT http://localhost:5000/api/orders/675e1c503c4d5e6f7a8b9c22/status \
  -H "Content-Type: application/json" \
  -d '{ "orderStatus": "Shipped" }'
```

</details>

---

## Error Handling & HTTP Status Codes

All errors return a uniform JSON envelope:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

| HTTP Status | Trigger Condition |
| :--- | :--- |
| `200 OK` | Successful `GET`, `PUT`, `DELETE`, or merged cart `POST` |
| `201 Created` | New product, cart entry, or order created |
| `400 Bad Request` | Malformed JSON, invalid `ObjectId` (`CastError`), Mongoose `ValidationError`, `quantity <= 0`, insufficient stock, empty cart, or invalid `orderStatus` update |
| `404 Not Found` | Unknown route or non-existent product / cart item / order ID |
| `500 Internal Server Error` | Unhandled server exception |

---

## Automated Test Suite

Tests use Node's built-in `node:test` runner, `supertest`, and `mongodb-memory-server` (no external MongoDB daemon required):

- **`tests/health.test.js`** (2 tests) — Root metadata & `/api/health` diagnostics
- **`tests/product.test.js`** (6 tests) — Product creation, validation rejections, category filtering, ID lookup, updates, and deletion
- **`tests/cart.test.js`** (6 tests) — Cart insertion with `Product` population, stock/quantity validation, quantity merging, user cart totals, updates, and deletion
- **`tests/order.test.js`** (5 tests) — Explicit & cart-checkout order placement, dynamic `totalAmount`, atomic stock deduction & rollback on insufficient stock, order retrieval, and `Shipped`/`Delivered` status transitions

Run all suites with:

```bash
npm test
```
