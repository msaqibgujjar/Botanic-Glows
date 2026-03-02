const express = require('express');
const router = express.Router();
const {
    getCart, addToCart, updateCartItem,
    removeFromCart, clearCart, mergeCart,
} = require('../controllers/userCartController');
const { protectUser } = require('../middleware/auth');

// All cart routes require authentication
router.use(protectUser);

router.get('/', getCart);
router.post('/', addToCart);
router.post('/merge', mergeCart);
router.put('/:productId', updateCartItem);
router.delete('/:productId', removeFromCart);
router.delete('/', clearCart);

module.exports = router;
