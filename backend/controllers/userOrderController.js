const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// POST /api/user/orders
exports.placeOrder = async (req, res, next) => {
    try {
        const { shippingAddress, paymentMethod, notes } = req.body;
        const user = req.user;

        // Get user's cart
        const cart = await Cart.findOne({ user: user._id })
            .populate('items.product', 'name price images stock');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ success: false, message: 'Your cart is empty' });
        }

        // Validate shipping address
        if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
            return res.status(400).json({ success: false, message: 'Shipping address is required' });
        }

        // Validate payment method
        const validMethods = ['CreditCard', 'JazzCash', 'EasyPaisa', 'CashOnDelivery'];
        if (!paymentMethod || !validMethods.includes(paymentMethod)) {
            return res.status(400).json({ success: false, message: 'Valid payment method is required' });
        }

        // Build order items and check stock
        const orderItems = [];
        let totalAmount = 0;

        for (const cartItem of cart.items) {
            const product = cartItem.product;
            if (!product) continue;

            if (product.stock < cartItem.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `${product.name} has only ${product.stock} items in stock`,
                });
            }

            orderItems.push({
                product: product._id,
                name: product.name,
                image: (product.images && product.images[0]) || '',
                price: product.price,
                quantity: cartItem.quantity,
            });

            totalAmount += product.price * cartItem.quantity;
        }

        if (orderItems.length === 0) {
            return res.status(400).json({ success: false, message: 'No valid items in cart' });
        }

        // Create order
        const order = await Order.create({
            user: user._id,
            customerName: user.name,
            customerEmail: user.email,
            customerPhone: user.phone || '',
            items: orderItems,
            totalAmount,
            paymentMethod,
            paymentStatus: paymentMethod === 'CashOnDelivery' ? 'Pending' : 'Pending',
            orderStatus: 'Pending',
            shippingAddress,
            notes,
        });

        // Decrement product stock
        for (const item of orderItems) {
            await Product.findByIdAndUpdate(item.product, {
                $inc: { stock: -item.quantity },
            });
        }

        // Create transaction record
        await Transaction.create({
            order: order._id,
            amount: totalAmount,
            method: paymentMethod,
            status: 'Pending',
        });

        // Update user stats
        await User.findByIdAndUpdate(user._id, {
            $inc: { totalOrders: 1, totalSpent: totalAmount },
        });

        // Clear cart
        cart.items = [];
        await cart.save();

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: {
                orderId: order._id,
                orderStatus: order.orderStatus,
                totalAmount: order.totalAmount,
            },
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/user/orders
exports.getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .sort('-createdAt')
            .select('items totalAmount paymentMethod paymentStatus orderStatus trackingNumber createdAt');

        res.status(200).json({ success: true, data: orders });
    } catch (error) {
        next(error);
    }
};

// GET /api/user/orders/:id
exports.getMyOrder = async (req, res, next) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.status(200).json({ success: true, data: order });
    } catch (error) {
        next(error);
    }
};
