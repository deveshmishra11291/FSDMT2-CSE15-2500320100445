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

### Module 2: Shopping Cart Management
Schema (`Cart`):
- `userName` (String, required)
- `productId` (ObjectId, ref `Product`, required)
- `quantity` (Number, required, min `1`)
- `addedAt` (Date, default `Date.now`)

Endpoints:
- `POST /api/cart` — Add a product to cart
- `GET /api/cart/:userName` — Retrieve cart items of a user (populated with product details)
- `PUT /api/cart/:id` — Update product quantity
- `DELETE /api/cart/:id` — Remove an item from cart

### Module 3: Order Management
Schema (`Order`):
- `userName` (String, required)
- `products` (Array of product details: `productId`, `productName`, `price`, `quantity`, `subtotal`)
- `totalAmount` (Number, dynamically calculated)
- `orderStatus` (String, enum `['Placed', 'Shipped', 'Delivered']`, default `'Placed'`)
- `orderDate` (Date, default `Date.now`)

Endpoints:
- `POST /api/orders` — Place a new order (accepts `products` array or checks out from user's cart, verifies stock, calculates `totalAmount`, reduces product stock)
- `GET /api/orders` — Retrieve all orders
- `GET /api/orders/:id` — Retrieve order by ID
- `PUT /api/orders/:id/status` — Update order status (`Shipped` or `Delivered`)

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
