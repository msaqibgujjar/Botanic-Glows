import React, { useState, useEffect } from 'react';
import { fetchMyOrders } from '../services/userApi';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, ChevronDown, ChevronUp, Truck, Clock, CheckCircle, AlertCircle } from 'lucide-react';

const statusConfig = {
    Pending: { color: '#f59e0b', bg: '#fffbeb', icon: Clock, label: 'Pending' },
    Processing: { color: '#3b82f6', bg: '#eff6ff', icon: Package, label: 'Processing' },
    Shipped: { color: '#8b5cf6', bg: '#f5f3ff', icon: Truck, label: 'Shipped' },
    Delivered: { color: '#22c55e', bg: '#f0fdf4', icon: CheckCircle, label: 'Delivered' },
    Cancelled: { color: '#ef4444', bg: '#fef2f2', icon: AlertCircle, label: 'Cancelled' },
};

const paymentStatusColors = {
    Pending: { color: '#f59e0b', bg: '#fffbeb' },
    Paid: { color: '#22c55e', bg: '#f0fdf4' },
    Failed: { color: '#ef4444', bg: '#fef2f2' },
    Refunded: { color: '#6b7280', bg: '#f3f4f6' },
};

const MyOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedOrder, setExpandedOrder] = useState(null);

    useEffect(() => {
        const loadOrders = async () => {
            const data = await fetchMyOrders();
            if (data.success) setOrders(data.data);
            setLoading(false);
        };
        loadOrders();
    }, []);

    if (loading) {
        return (
            <div className="orders-page">
                <div className="container">
                    <div className="orders-loading">
                        <div className="spinner" />
                        <p>Loading your orders...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="orders-page">
            <div className="container">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="orders-wrapper"
                >
                    <h1>My Orders</h1>
                    <p className="orders-subtitle">{orders.length} order{orders.length !== 1 ? 's' : ''} placed</p>

                    {orders.length === 0 ? (
                        <div className="empty-orders">
                            <Package size={48} strokeWidth={1.2} />
                            <h3>No orders yet</h3>
                            <p>When you place orders, they'll appear here.</p>
                        </div>
                    ) : (
                        <div className="orders-list">
                            {orders.map(order => {
                                const status = statusConfig[order.orderStatus] || statusConfig.Pending;
                                const paymentColor = paymentStatusColors[order.paymentStatus] || paymentStatusColors.Pending;
                                const StatusIcon = status.icon;
                                const isExpanded = expandedOrder === order._id;

                                return (
                                    <motion.div
                                        key={order._id}
                                        className="order-card"
                                        layout
                                    >
                                        <div
                                            className="order-header"
                                            onClick={() => setExpandedOrder(isExpanded ? null : order._id)}
                                        >
                                            <div className="order-info">
                                                <div className="order-id">
                                                    <span className="label">Order</span>
                                                    <span className="value">#{order._id.slice(-8).toUpperCase()}</span>
                                                </div>
                                                <div className="order-date">
                                                    {new Date(order.createdAt).toLocaleDateString('en-US', {
                                                        year: 'numeric', month: 'short', day: 'numeric'
                                                    })}
                                                </div>
                                            </div>

                                            <div className="order-meta">
                                                <span
                                                    className="status-badge"
                                                    style={{ color: status.color, background: status.bg }}
                                                >
                                                    <StatusIcon size={14} />
                                                    {status.label}
                                                </span>
                                                <span
                                                    className="payment-badge"
                                                    style={{ color: paymentColor.color, background: paymentColor.bg }}
                                                >
                                                    {order.paymentStatus}
                                                </span>
                                                <span className="order-total">Rs. {order.totalAmount?.toLocaleString()}</span>
                                                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {isExpanded && (
                                                <motion.div
                                                    className="order-details"
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.25 }}
                                                >
                                                    <div className="details-grid">
                                                        <div className="detail-section">
                                                            <h4>Items</h4>
                                                            {order.items?.map((item, i) => (
                                                                <div key={i} className="order-item">
                                                                    {item.image && (
                                                                        <img src={item.image} alt={item.name} className="item-img" />
                                                                    )}
                                                                    <div className="item-info">
                                                                        <span className="item-name">{item.name}</span>
                                                                        <span className="item-qty">x{item.quantity}</span>
                                                                    </div>
                                                                    <span className="item-price">Rs. {(item.price * item.quantity).toLocaleString()}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div className="detail-section">
                                                            <h4>Details</h4>
                                                            <div className="detail-row">
                                                                <span>Payment Method</span>
                                                                <span>{order.paymentMethod}</span>
                                                            </div>
                                                            {order.trackingNumber && (
                                                                <div className="detail-row">
                                                                    <span>Tracking</span>
                                                                    <span className="tracking">{order.trackingNumber}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </motion.div>
            </div>

            <style>{`
                .orders-page {
                    min-height: 100vh;
                    padding: 7rem 0 4rem;
                    background: var(--color-background, #faf9f6);
                }
                .orders-wrapper {
                    max-width: 800px;
                    margin: 0 auto;
                }
                .orders-wrapper h1 {
                    font-family: var(--font-heading, serif);
                    font-size: 1.75rem;
                    font-weight: 600;
                    margin-bottom: 0.25rem;
                }
                .orders-subtitle {
                    color: var(--color-text-light, #666);
                    font-size: 0.9rem;
                    margin-bottom: 2rem;
                }
                .empty-orders {
                    text-align: center;
                    padding: 4rem 2rem;
                    background: #fff;
                    border-radius: 16px;
                    border: 1px solid rgba(0,0,0,0.06);
                    color: var(--color-text-light, #666);
                }
                .empty-orders h3 {
                    margin: 1rem 0 0.5rem;
                    font-size: 1.1rem;
                    color: var(--color-text-main, #1a1a1a);
                }
                .orders-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .order-card {
                    background: #fff;
                    border: 1px solid rgba(0,0,0,0.06);
                    border-radius: 14px;
                    overflow: hidden;
                    transition: box-shadow 0.2s;
                }
                .order-card:hover {
                    box-shadow: 0 4px 20px rgba(0,0,0,0.05);
                }
                .order-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1.25rem 1.5rem;
                    cursor: pointer;
                    gap: 1rem;
                }
                .order-info {
                    display: flex;
                    flex-direction: column;
                    gap: 0.25rem;
                }
                .order-id .label {
                    font-size: 0.75rem;
                    color: var(--color-text-light, #666);
                    margin-right: 0.35rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .order-id .value {
                    font-weight: 700;
                    font-size: 0.95rem;
                    font-family: monospace;
                    color: var(--color-text-main, #1a1a1a);
                }
                .order-date {
                    font-size: 0.8rem;
                    color: var(--color-text-light, #666);
                }
                .order-meta {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                }
                .status-badge, .payment-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.3rem;
                    padding: 0.3rem 0.7rem;
                    border-radius: 20px;
                    font-size: 0.75rem;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.3px;
                }
                .order-total {
                    font-weight: 700;
                    font-size: 0.95rem;
                    color: var(--color-text-main, #1a1a1a);
                }
                .order-details {
                    border-top: 1px solid rgba(0,0,0,0.06);
                    overflow: hidden;
                }
                .details-grid {
                    padding: 1.25rem 1.5rem;
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1.5rem;
                }
                .detail-section h4 {
                    font-size: 0.8rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: var(--color-text-light, #666);
                    margin-bottom: 0.75rem;
                    font-weight: 600;
                }
                .order-item {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid rgba(0,0,0,0.04);
                }
                .order-item:last-child { border-bottom: none; }
                .item-img {
                    width: 40px;
                    height: 40px;
                    border-radius: 8px;
                    object-fit: cover;
                    border: 1px solid rgba(0,0,0,0.06);
                }
                .item-info {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }
                .item-name {
                    font-size: 0.85rem;
                    font-weight: 500;
                }
                .item-qty {
                    font-size: 0.75rem;
                    color: var(--color-text-light, #666);
                }
                .item-price {
                    font-weight: 600;
                    font-size: 0.85rem;
                }
                .detail-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 0.4rem 0;
                    font-size: 0.85rem;
                    border-bottom: 1px solid rgba(0,0,0,0.04);
                }
                .detail-row:last-child { border-bottom: none; }
                .detail-row span:first-child {
                    color: var(--color-text-light, #666);
                }
                .tracking {
                    font-family: monospace;
                    font-weight: 600;
                    color: var(--color-primary-dark, #2d4a22);
                }
                .orders-loading {
                    text-align: center;
                    padding: 4rem;
                }
                .spinner {
                    width: 36px;
                    height: 36px;
                    border: 3px solid #e5ddd0;
                    border-top: 3px solid var(--color-primary, #4c6f3c);
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                    margin: 0 auto 1rem;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                @media (max-width: 640px) {
                    .order-header {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                    .order-meta {
                        justify-content: flex-start;
                    }
                    .details-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
};

export default MyOrders;
