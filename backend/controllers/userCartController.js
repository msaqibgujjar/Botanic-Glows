const Cart = require('../models/Cart');
const Product = require('../models/Product');

// GET /api/user/cart
exports.getCart = async (req, res, next) => {
    try {
        let cart = await Cart.findOne({ user: req.user._id })
            .populate('items.product', 'name price images stock isActive');

        if (!cart) {
            return res.status(200).json({ success: true, data: { items: [] } });
        }

        // Filter out inactive or deleted products
        cart.items = cart.items.filter(item => item.product && item.product.isActive !== false);
        await cart.save();

        const items = cart.items.map(item => ({
            id: item.product._id,
            product: item.product._id,
            name: item.product.name,
            price: item.product.price,
            image: (item.product.images && item.product.images[0]) || '',
            stock: item.product.stock,
            quantity: item.quantity,
        }));

        res.status(200).json({ success: true, data: { items } });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/cart
exports.addToCart = async (req, res, next) => {
    try {
        const { productId, quantity = 1 } = req.body;

        const product = await Product.findById(productId);
        if (!product || product.isActive === false) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }

        const existingIndex = cart.items.findIndex(
            item => item.product.toString() === productId
        );

        if (existingIndex > -1) {
            cart.items[existingIndex].quantity += quantity;
        } else {
            cart.items.push({ product: productId, quantity });
        }

        await cart.save();

        // Return populated cart
        await cart.populate('items.product', 'name price images stock isActive');
        const items = cart.items.map(item => ({
            id: item.product._id,
            product: item.product._id,
            name: item.product.name,
            price: item.product.price,
            image: (item.product.images && item.product.images[0]) || '',
            stock: item.product.stock,
            quantity: item.quantity,
        }));

        res.status(200).json({ success: true, data: { items } });
    } catch (error) {
        next(error);
    }
};

// PUT /api/user/cart/:productId
exports.updateCartItem = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!quantity || quantity < 1) {
            return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
        }

        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({ success: false, message: 'Cart not found' });
        }

        const item = cart.items.find(i => i.product.toString() === productId);
        if (!item) {
            return res.status(404).json({ success: false, message: 'Item not in cart' });
        }

        item.quantity = quantity;
        await cart.save();

        await cart.populate('items.product', 'name price images stock isActive');
        const items = cart.items.map(item => ({
            id: item.product._id,
            product: item.product._id,
            name: item.product.name,
            price: item.product.price,
            image: (item.product.images && item.product.images[0]) || '',
            stock: item.product.stock,
            quantity: item.quantity,
        }));

        res.status(200).json({ success: true, data: { items } });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/user/cart/:productId
exports.removeFromCart = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const cart = await Cart.findOne({ user: req.user._id });

        if (!cart) {
            return res.status(404).json({ success: false, message: 'Cart not found' });
        }

        cart.items = cart.items.filter(i => i.product.toString() !== productId);
        await cart.save();

        await cart.populate('items.product', 'name price images stock isActive');
        const items = cart.items.map(item => ({
            id: item.product._id,
            product: item.product._id,
            name: item.product.name,
            price: item.product.price,
            image: (item.product.images && item.product.images[0]) || '',
            stock: item.product.stock,
            quantity: item.quantity,
        }));

        res.status(200).json({ success: true, data: { items } });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/user/cart (clear all)
exports.clearCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ user: req.user._id });
        if (cart) {
            cart.items = [];
            await cart.save();
        }

        res.status(200).json({ success: true, data: { items: [] } });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/cart/merge
exports.mergeCart = async (req, res, next) => {
    try {
        const { items } = req.body; // items = [{ productId, quantity }]
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(200).json({ success: true, message: 'Nothing to merge' });
        }

        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }

        for (const incoming of items) {
            const product = await Product.findById(incoming.productId);
            if (!product || product.isActive === false) continue;

            const existingIndex = cart.items.findIndex(
                i => i.product.toString() === incoming.productId
            );

            if (existingIndex > -1) {
                // Keep the higher quantity
                cart.items[existingIndex].quantity = Math.max(
                    cart.items[existingIndex].quantity,
                    incoming.quantity
                );
            } else {
                cart.items.push({ product: incoming.productId, quantity: incoming.quantity });
            }
        }

        await cart.save();
        await cart.populate('items.product', 'name price images stock isActive');

        const cartItems = cart.items
            .filter(item => item.product)
            .map(item => ({
                id: item.product._id,
                product: item.product._id,
                name: item.product.name,
                price: item.product.price,
                image: (item.product.images && item.product.images[0]) || '',
                stock: item.product.stock,
                quantity: item.quantity,
            }));

        res.status(200).json({ success: true, data: { items: cartItems } });
    } catch (error) {
        next(error);
    }
};
