import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUserAuth } from './UserAuthContext';
import { fetchCart, addToCartApi, updateCartItemApi, removeFromCartApi, clearCartApi, mergeCartApi } from '../services/userApi';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
    const { user, isAuthenticated } = useUserAuth();
    const [cartItems, setCartItems] = useState(() => {
        const savedCart = localStorage.getItem('cart');
        return savedCart ? JSON.parse(savedCart) : [];
    });
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [cartLoading, setCartLoading] = useState(false);

    // Save to localStorage when not logged in
    useEffect(() => {
        if (!isAuthenticated) {
            localStorage.setItem('cart', JSON.stringify(cartItems));
        }
    }, [cartItems, isAuthenticated]);

    // When user logs in: merge localStorage cart into server, then load server cart
    useEffect(() => {
        if (isAuthenticated && user) {
            const syncCart = async () => {
                setCartLoading(true);
                try {
                    // Merge any localStorage items into server cart
                    const localCart = JSON.parse(localStorage.getItem('cart') || '[]');
                    if (localCart.length > 0) {
                        const mergeItems = localCart.map(item => ({
                            productId: item.id || item.product,
                            quantity: item.quantity,
                        }));
                        await mergeCartApi(mergeItems);
                        localStorage.removeItem('cart');
                    }

                    // Fetch server cart
                    const data = await fetchCart();
                    if (data.success) {
                        setCartItems(data.data.items);
                    }
                } catch (err) {
                    console.error('Failed to sync cart:', err);
                }
                setCartLoading(false);
            };
            syncCart();
        }
    }, [isAuthenticated, user]);

    // When user logs out: clear in-memory cart
    useEffect(() => {
        if (!isAuthenticated && !user) {
            const localCart = localStorage.getItem('cart');
            setCartItems(localCart ? JSON.parse(localCart) : []);
        }
    }, [isAuthenticated]);

    const addToCart = useCallback(async (product, quantity = 1) => {
        if (isAuthenticated) {
            try {
                const data = await addToCartApi(product.id || product._id, quantity);
                if (data.success) {
                    setCartItems(data.data.items);
                }
            } catch (err) {
                console.error('Failed to add to cart:', err);
            }
        } else {
            setCartItems(prevItems => {
                const existingItem = prevItems.find(item => item.id === product.id);
                if (existingItem) {
                    return prevItems.map(item =>
                        item.id === product.id
                            ? { ...item, quantity: item.quantity + quantity }
                            : item
                    );
                } else {
                    return [...prevItems, { ...product, quantity }];
                }
            });
        }
        setIsCartOpen(true);
    }, [isAuthenticated]);

    const removeFromCart = useCallback(async (id) => {
        if (isAuthenticated) {
            try {
                const data = await removeFromCartApi(id);
                if (data.success) {
                    setCartItems(data.data.items);
                }
            } catch (err) {
                console.error('Failed to remove from cart:', err);
            }
        } else {
            setCartItems(prevItems => prevItems.filter(item => item.id !== id));
        }
    }, [isAuthenticated]);

    const updateQuantity = useCallback(async (id, quantity) => {
        if (quantity < 1) return;
        if (isAuthenticated) {
            try {
                const data = await updateCartItemApi(id, quantity);
                if (data.success) {
                    setCartItems(data.data.items);
                }
            } catch (err) {
                console.error('Failed to update cart:', err);
            }
        } else {
            setCartItems(prevItems =>
                prevItems.map(item => item.id === id ? { ...item, quantity } : item)
            );
        }
    }, [isAuthenticated]);

    const clearCart = useCallback(async () => {
        if (isAuthenticated) {
            try {
                await clearCartApi();
            } catch (err) {
                console.error('Failed to clear cart:', err);
            }
        }
        setCartItems([]);
    }, [isAuthenticated]);

    const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
    const cartTotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    return (
        <CartContext.Provider value={{
            cartItems,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            cartCount,
            cartTotal,
            isCartOpen,
            setIsCartOpen,
            cartLoading,
        }}>
            {children}
        </CartContext.Provider>
    );
};
