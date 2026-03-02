const express = require('express');
const router = express.Router();
const { placeOrder, getMyOrders, getMyOrder } = require('../controllers/userOrderController');
const { protectUser } = require('../middleware/auth');

// All order routes require authentication
router.use(protectUser);

router.post('/', placeOrder);
router.get('/', getMyOrders);
router.get('/:id', getMyOrder);

module.exports = router;
