const express = require('express');
const {
  addToCart,
  getCartByUser,
  updateCartItem,
  removeCartItem,
} = require('../controllers/cartController');

const router = express.Router();

router.post('/', addToCart);
router.get('/:userName', getCartByUser);
router.put('/:id', updateCartItem);
router.delete('/:id', removeCartItem);

module.exports = router;
