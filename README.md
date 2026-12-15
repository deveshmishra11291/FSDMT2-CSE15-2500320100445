# MT2-LABEXAM — E-Commerce Management System API

Modular RESTful backend for an **E-Commerce Management System** built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Architecture & Project Structure

```text
MT2-LABEXAM/
├── scripts/
│   └── seed.js                   # Sample product seeder
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB connection setup
│   ├── controllers/
│   │   ├── productController.js  # Module 1 handlers
│   │   ├── cartController.js     # Module 2 handlers
│   │   └── orderController.js    # Module 3 handlers
│   ├── middleware/
│   │   └── errorHandler.js       # 404 & Mongoose/JSON error handling
│   ├── models/
│   │   ├── Product.js            # Product schema
│   │   ├── Cart.js               # Cart schema (refs Product)
│   │   └── Order.js              # Order schema (refs Product)
│   ├── routes/
│   │   ├── productRoutes.js      # /api/products
│   │   ├── cartRoutes.js         # /api/cart
│   │   └── orderRoutes.js        # /api/orders
│   ├── utils/
│   │   └── asyncHandler.js       # Async error forwarding wrapper
│   ├── app.js                    # Express app & health check
│   └── server.js                 # HTTP server bootstrap
└── tests/
    ├── product.test.js           # Module 1 integration tests
    ├── cart.test.js              # Module 2 integration tests
    └── order.test.js             # Module 3 integration tests
```

---

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables** (`.env`)
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/ecommerce_db
   ```
3. **Seed sample products (optional)**
   ```bash
   npm run seed
   ```
4. **Start the server**
   ```bash
   npm start
   ```
5. **Run automated integration tests** (uses `mongodb-memory-server`)
   ```bash
   npm test
   ```

---

## API Reference

### Health Check
- `GET /` — Service metadata and mounted module paths
- `GET /api/health` — Database connection state, server uptime, and timestamp

### Module 1: Product Management (`/api/products`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/products` | Add a new product |
| `GET` | `/api/products` | Retrieve all products (`?category=` and `?search=` supported) |
| `GET` | `/api/products/:id` | Retrieve product by ID |
| `PUT` | `/api/products/:id` | Update product details by ID |
| `DELETE` | `/api/products/:id` | Delete product by ID |

### Module 2: Shopping Cart Management (`/api/cart`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/cart` | Add product to cart (checks product existence, `quantity > 0`, and stock) |
| `GET` | `/api/cart/:userName` | Retrieve cart items of a user (populated with `Product` details + `totalAmount`) |
| `PUT` | `/api/cart/:id` | Update cart item quantity (`> 0` and within stock) |
| `DELETE` | `/api/cart/:id` | Remove an item from cart |

### Module 3: Order Management (`/api/orders`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/orders` | Place a new order (validates stock, computes `totalAmount`, deducts stock, defaults status to `Placed`) |
| `GET` | `/api/orders` | Retrieve all orders (`?userName=` and `?orderStatus=` supported) |
| `GET` | `/api/orders/:id` | Retrieve order by ID |
| `PUT` | `/api/orders/:id/status` | Update order status (`Shipped` or `Delivered`) |

---

## Quick cURL Examples

```bash
# 1. Create a product
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{"productName":"Wireless Mouse","category":"Electronics","price":1299,"stock":20,"description":"Ergonomic mouse"}'

# 2. Add product to cart
curl -X POST http://localhost:5000/api/cart \
  -H "Content-Type: application/json" \
  -d '{"userName":"devesh","productId":"<PRODUCT_ID>","quantity":2}'

# 3. Place an order from cart
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"userName":"devesh"}'

# 4. Update order status
curl -X PUT http://localhost:5000/api/orders/<ORDER_ID>/status \
  -H "Content-Type: application/json" \
  -d '{"orderStatus":"Shipped"}'
```
