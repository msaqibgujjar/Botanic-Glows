// ─── User API helpers for the storefront ──────────────
const API_BASE = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/user`;

const fetchOpts = (method = 'GET', body = null) => {
    const opts = {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);
    return opts;
};

// ─── Auth ─────────────────────────────────────────────
export async function registerUser(name, email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, fetchOpts('POST', { name, email, password }));
    return res.json();
}

export async function loginUser(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, fetchOpts('POST', { email, password }));
    return res.json();
}

export async function googleLoginUser(credential) {
    const res = await fetch(`${API_BASE}/auth/google`, fetchOpts('POST', { credential }));
    return res.json();
}

export async function logoutUser() {
    const res = await fetch(`${API_BASE}/auth/logout`, fetchOpts('POST'));
    return res.json();
}

export async function getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, fetchOpts());
    return res.json();
}

export async function updateProfile(data) {
    const res = await fetch(`${API_BASE}/auth/profile`, fetchOpts('PUT', data));
    return res.json();
}

export async function changePassword(currentPassword, newPassword) {
    const res = await fetch(`${API_BASE}/auth/password`, fetchOpts('PUT', { currentPassword, newPassword }));
    return res.json();
}

export async function refreshToken() {
    const res = await fetch(`${API_BASE}/auth/refresh`, fetchOpts('POST'));
    return res.json();
}

// ─── Cart ─────────────────────────────────────────────
export async function fetchCart() {
    const res = await fetch(`${API_BASE}/cart`, fetchOpts());
    return res.json();
}

export async function addToCartApi(productId, quantity = 1) {
    const res = await fetch(`${API_BASE}/cart`, fetchOpts('POST', { productId, quantity }));
    return res.json();
}

export async function updateCartItemApi(productId, quantity) {
    const res = await fetch(`${API_BASE}/cart/${productId}`, fetchOpts('PUT', { quantity }));
    return res.json();
}

export async function removeFromCartApi(productId) {
    const res = await fetch(`${API_BASE}/cart/${productId}`, fetchOpts('DELETE'));
    return res.json();
}

export async function clearCartApi() {
    const res = await fetch(`${API_BASE}/cart`, fetchOpts('DELETE'));
    return res.json();
}

export async function mergeCartApi(items) {
    const res = await fetch(`${API_BASE}/cart/merge`, fetchOpts('POST', { items }));
    return res.json();
}

// ─── Orders ───────────────────────────────────────────
export async function placeOrder(orderData) {
    const res = await fetch(`${API_BASE}/orders`, fetchOpts('POST', orderData));
    return res.json();
}

export async function fetchMyOrders() {
    const res = await fetch(`${API_BASE}/orders`, fetchOpts());
    return res.json();
}

export async function fetchMyOrder(id) {
    const res = await fetch(`${API_BASE}/orders/${id}`, fetchOpts());
    return res.json();
}
