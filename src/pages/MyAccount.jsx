import React, { useState, useEffect } from 'react';
import { useUserAuth } from '../context/UserAuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Package, MapPin, Shield, LogOut,
    Edit2, Save, X, Plus, Trash2, Eye, EyeOff, Lock
} from 'lucide-react';

const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'security', label: 'Security', icon: Shield },
];

const MyAccount = () => {
    const { user, logout, updateProfile, changePassword } = useUserAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('profile');

    // Profile
    const [editingProfile, setEditingProfile] = useState(false);
    const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
    const [profileMsg, setProfileMsg] = useState('');

    // Addresses
    const [addresses, setAddresses] = useState([]);
    const [editingAddr, setEditingAddr] = useState(null);
    const [addrForm, setAddrForm] = useState({ label: 'Home', street: '', city: '', state: '', zipCode: '', country: 'Pakistan' });

    // Security
    const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [showPasswords, setShowPasswords] = useState(false);
    const [securityMsg, setSecurityMsg] = useState('');

    useEffect(() => {
        if (user) {
            setProfileForm({ name: user.name || '', phone: user.phone || '' });
            setAddresses(user.savedAddresses || []);
        }
    }, [user]);

    const handleSaveProfile = async () => {
        const result = await updateProfile(profileForm);
        if (result.success) {
            setEditingProfile(false);
            setProfileMsg('Profile updated successfully!');
            setTimeout(() => setProfileMsg(''), 3000);
        }
    };

    const handleSaveAddresses = async (newAddresses) => {
        const result = await updateProfile({ savedAddresses: newAddresses });
        if (result.success) {
            setAddresses(newAddresses);
            setEditingAddr(null);
        }
    };

    const handleAddAddress = () => {
        setAddrForm({ label: 'Home', street: '', city: '', state: '', zipCode: '', country: 'Pakistan' });
        setEditingAddr('new');
    };

    const handleSaveAddress = () => {
        if (!addrForm.street || !addrForm.city) return;
        let newAddresses;
        if (editingAddr === 'new') {
            newAddresses = [...addresses, { ...addrForm, _id: Date.now().toString() }];
        } else {
            newAddresses = addresses.map(a => a._id === editingAddr ? { ...addrForm, _id: editingAddr } : a);
        }
        handleSaveAddresses(newAddresses);
    };

    const handleDeleteAddress = (id) => {
        handleSaveAddresses(addresses.filter(a => a._id !== id));
    };

    const handleChangePassword = async () => {
        setSecurityMsg('');
        if (passwordForm.newPassword.length < 6) {
            setSecurityMsg('Password must be at least 6 characters');
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setSecurityMsg('Passwords do not match');
            return;
        }
        const result = await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
        if (result.success) {
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setSecurityMsg('Password changed successfully!');
        } else {
            setSecurityMsg(result.message || 'Failed to change password');
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    return (
        <div className="account-page">
            <div className="container">
                <motion.div
                    className="account-wrapper"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {/* Sidebar */}
                    <div className="account-sidebar">
                        <div className="sidebar-user">
                            <div className="user-avatar">
                                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <h3>{user?.name}</h3>
                            <p>{user?.email}</p>
                        </div>
                        <nav className="sidebar-nav">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    className={`sidebar-tab ${activeTab === tab.id ? 'active' : ''}`}
                                    onClick={() => setActiveTab(tab.id)}
                                >
                                    <tab.icon size={18} />
                                    {tab.label}
                                </button>
                            ))}
                            <button className="sidebar-tab logout-tab" onClick={handleLogout}>
                                <LogOut size={18} />
                                Logout
                            </button>
                        </nav>
                    </div>

                    {/* Content */}
                    <div className="account-content">
                        <AnimatePresence mode="wait">
                            {/* PROFILE TAB */}
                            {activeTab === 'profile' && (
                                <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tab-content">
                                    <div className="tab-header">
                                        <h2>Profile Details</h2>
                                        {!editingProfile && (
                                            <button className="edit-btn" onClick={() => setEditingProfile(true)}>
                                                <Edit2 size={16} /> Edit
                                            </button>
                                        )}
                                    </div>
                                    {profileMsg && <div className="success-msg">{profileMsg}</div>}
                                    <div className="profile-fields">
                                        <div className="field">
                                            <label>Name</label>
                                            {editingProfile ? (
                                                <input value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} />
                                            ) : (
                                                <p>{user?.name}</p>
                                            )}
                                        </div>
                                        <div className="field">
                                            <label>Email</label>
                                            <p>{user?.email}</p>
                                        </div>
                                        <div className="field">
                                            <label>Phone</label>
                                            {editingProfile ? (
                                                <input value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} placeholder="Your phone number" />
                                            ) : (
                                                <p>{user?.phone || '—'}</p>
                                            )}
                                        </div>
                                        <div className="field">
                                            <label>Member Since</label>
                                            <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</p>
                                        </div>
                                    </div>
                                    {editingProfile && (
                                        <div className="form-actions">
                                            <button className="btn-save" onClick={handleSaveProfile}><Save size={16} /> Save</button>
                                            <button className="btn-cancel" onClick={() => setEditingProfile(false)}><X size={16} /> Cancel</button>
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* ORDERS TAB */}
                            {activeTab === 'orders' && (
                                <motion.div key="orders" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tab-content">
                                    <div className="tab-header">
                                        <h2>Order History</h2>
                                    </div>
                                    <Link to="/orders" className="view-all-orders">
                                        <Package size={18} />
                                        View All Orders →
                                    </Link>
                                </motion.div>
                            )}

                            {/* ADDRESSES TAB */}
                            {activeTab === 'addresses' && (
                                <motion.div key="addresses" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tab-content">
                                    <div className="tab-header">
                                        <h2>Saved Addresses</h2>
                                        <button className="edit-btn" onClick={handleAddAddress}>
                                            <Plus size={16} /> Add
                                        </button>
                                    </div>
                                    {addresses.length === 0 && !editingAddr && (
                                        <p className="empty-state">No saved addresses yet.</p>
                                    )}
                                    {editingAddr && (
                                        <div className="address-form">
                                            <div className="form-row">
                                                <div className="field">
                                                    <label>Label</label>
                                                    <input value={addrForm.label} onChange={e => setAddrForm(f => ({ ...f, label: e.target.value }))} placeholder="e.g. Home, Office" />
                                                </div>
                                                <div className="field">
                                                    <label>Country</label>
                                                    <input value={addrForm.country} onChange={e => setAddrForm(f => ({ ...f, country: e.target.value }))} />
                                                </div>
                                            </div>
                                            <div className="field">
                                                <label>Street Address</label>
                                                <input value={addrForm.street} onChange={e => setAddrForm(f => ({ ...f, street: e.target.value }))} placeholder="Street address" />
                                            </div>
                                            <div className="form-row">
                                                <div className="field">
                                                    <label>City</label>
                                                    <input value={addrForm.city} onChange={e => setAddrForm(f => ({ ...f, city: e.target.value }))} />
                                                </div>
                                                <div className="field">
                                                    <label>State/Province</label>
                                                    <input value={addrForm.state} onChange={e => setAddrForm(f => ({ ...f, state: e.target.value }))} />
                                                </div>
                                                <div className="field">
                                                    <label>Zip Code</label>
                                                    <input value={addrForm.zipCode} onChange={e => setAddrForm(f => ({ ...f, zipCode: e.target.value }))} />
                                                </div>
                                            </div>
                                            <div className="form-actions">
                                                <button className="btn-save" onClick={handleSaveAddress}><Save size={16} /> Save</button>
                                                <button className="btn-cancel" onClick={() => setEditingAddr(null)}><X size={16} /> Cancel</button>
                                            </div>
                                        </div>
                                    )}
                                    <div className="address-list">
                                        {addresses.map(addr => (
                                            <div key={addr._id} className="address-card">
                                                <div className="address-label">{addr.label}</div>
                                                <p>{addr.street}</p>
                                                <p>{addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.zipCode}</p>
                                                <p>{addr.country}</p>
                                                <div className="address-actions">
                                                    <button onClick={() => { setAddrForm(addr); setEditingAddr(addr._id); }}><Edit2 size={14} /></button>
                                                    <button onClick={() => handleDeleteAddress(addr._id)}><Trash2 size={14} /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}

                            {/* SECURITY TAB */}
                            {activeTab === 'security' && (
                                <motion.div key="security" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="tab-content">
                                    <div className="tab-header">
                                        <h2>Change Password</h2>
                                    </div>
                                    {securityMsg && (
                                        <div className={securityMsg.includes('success') ? 'success-msg' : 'error-msg'}>
                                            {securityMsg}
                                        </div>
                                    )}
                                    <div className="password-form">
                                        <div className="field">
                                            <label>Current Password</label>
                                            <div className="input-wrapper">
                                                <Lock size={16} />
                                                <input
                                                    type={showPasswords ? 'text' : 'password'}
                                                    value={passwordForm.currentPassword}
                                                    onChange={e => setPasswordForm(f => ({ ...f, currentPassword: e.target.value }))}
                                                    placeholder="Current password"
                                                />
                                                <button type="button" className="toggle-pw" onClick={() => setShowPasswords(!showPasswords)}>
                                                    {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="field">
                                            <label>New Password</label>
                                            <div className="input-wrapper">
                                                <Lock size={16} />
                                                <input
                                                    type={showPasswords ? 'text' : 'password'}
                                                    value={passwordForm.newPassword}
                                                    onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))}
                                                    placeholder="Min 6 characters"
                                                />
                                            </div>
                                        </div>
                                        <div className="field">
                                            <label>Confirm New Password</label>
                                            <div className="input-wrapper">
                                                <Lock size={16} />
                                                <input
                                                    type={showPasswords ? 'text' : 'password'}
                                                    value={passwordForm.confirmPassword}
                                                    onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))}
                                                    placeholder="Re-enter new password"
                                                />
                                            </div>
                                        </div>
                                        <button className="btn-save" onClick={handleChangePassword}>
                                            <Shield size={16} /> Update Password
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>
            </div>

            <style>{`
                .account-page {
                    min-height: 100vh;
                    padding: 7rem 0 4rem;
                    background: var(--color-background, #faf9f6);
                }
                .account-wrapper {
                    display: grid;
                    grid-template-columns: 280px 1fr;
                    gap: 2rem;
                    max-width: 1100px;
                    margin: 0 auto;
                }
                /* Sidebar */
                .account-sidebar {
                    background: #fff;
                    border-radius: 16px;
                    border: 1px solid rgba(0,0,0,0.06);
                    overflow: hidden;
                    height: fit-content;
                    position: sticky;
                    top: 6rem;
                }
                .sidebar-user {
                    padding: 2rem;
                    text-align: center;
                    border-bottom: 1px solid rgba(0,0,0,0.06);
                    background: linear-gradient(135deg, #f5f0e8, #e8e0d0);
                }
                .user-avatar {
                    width: 64px;
                    height: 64px;
                    border-radius: 50%;
                    background: var(--color-primary-dark, #2d4a22);
                    color: #fff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.5rem;
                    font-weight: 700;
                    margin: 0 auto 0.75rem;
                    font-family: var(--font-heading, serif);
                }
                .sidebar-user h3 {
                    font-size: 1.05rem;
                    font-weight: 600;
                    margin-bottom: 0.25rem;
                }
                .sidebar-user p {
                    font-size: 0.8rem;
                    color: var(--color-text-light, #666);
                }
                .sidebar-nav {
                    padding: 0.5rem;
                }
                .sidebar-tab {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 0.85rem 1.25rem;
                    border: none;
                    background: transparent;
                    border-radius: 10px;
                    font-size: 0.9rem;
                    font-weight: 500;
                    color: var(--color-text-main, #1a1a1a);
                    cursor: pointer;
                    transition: all 0.2s;
                    text-align: left;
                    font-family: var(--font-body, sans-serif);
                }
                .sidebar-tab:hover {
                    background: #f5f0e8;
                }
                .sidebar-tab.active {
                    background: var(--color-primary-dark, #2d4a22);
                    color: #fff;
                }
                .logout-tab {
                    color: #b91c1c;
                    margin-top: 0.5rem;
                }
                .logout-tab:hover {
                    background: #fef2f2;
                }
                /* Content */
                .account-content {
                    background: #fff;
                    border-radius: 16px;
                    border: 1px solid rgba(0,0,0,0.06);
                    padding: 2rem;
                    min-height: 400px;
                }
                .tab-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1.5rem;
                    padding-bottom: 1rem;
                    border-bottom: 1px solid rgba(0,0,0,0.06);
                }
                .tab-header h2 {
                    font-family: var(--font-heading, serif);
                    font-size: 1.35rem;
                    font-weight: 600;
                }
                .edit-btn {
                    display: flex;
                    align-items: center;
                    gap: 0.35rem;
                    padding: 0.5rem 1rem;
                    border: 1.5px solid #e5ddd0;
                    background: transparent;
                    border-radius: 8px;
                    font-size: 0.85rem;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-family: var(--font-body, sans-serif);
                }
                .edit-btn:hover {
                    border-color: var(--color-primary, #4c6f3c);
                    color: var(--color-primary, #4c6f3c);
                }
                .profile-fields {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1.25rem;
                }
                .field {
                    margin-bottom: 0.25rem;
                }
                .field label {
                    display: block;
                    font-size: 0.8rem;
                    font-weight: 600;
                    color: var(--color-text-light, #666);
                    margin-bottom: 0.35rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .field p {
                    font-size: 0.95rem;
                    color: var(--color-text-main, #1a1a1a);
                }
                .field input {
                    width: 100%;
                    padding: 0.7rem 0.85rem;
                    border: 1.5px solid #e5ddd0;
                    border-radius: 8px;
                    font-size: 0.9rem;
                    background: #f9f7f4;
                    font-family: var(--font-body, sans-serif);
                    transition: border-color 0.2s;
                }
                .field input:focus {
                    outline: none;
                    border-color: var(--color-primary, #4c6f3c);
                }
                .form-actions {
                    display: flex;
                    gap: 0.75rem;
                    margin-top: 1.25rem;
                }
                .btn-save {
                    display: flex;
                    align-items: center;
                    gap: 0.4rem;
                    padding: 0.65rem 1.25rem;
                    background: var(--color-primary-dark, #2d4a22);
                    color: #fff;
                    border: none;
                    border-radius: 8px;
                    font-size: 0.85rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                    font-family: var(--font-body, sans-serif);
                }
                .btn-save:hover {
                    background: var(--color-primary, #4c6f3c);
                }
                .btn-cancel {
                    display: flex;
                    align-items: center;
                    gap: 0.4rem;
                    padding: 0.65rem 1.25rem;
                    background: transparent;
                    border: 1.5px solid #e5ddd0;
                    border-radius: 8px;
                    font-size: 0.85rem;
                    font-weight: 500;
                    cursor: pointer;
                    font-family: var(--font-body, sans-serif);
                }
                .success-msg {
                    background: #f0fdf4;
                    color: #166534;
                    padding: 0.65rem 1rem;
                    border-radius: 8px;
                    font-size: 0.85rem;
                    margin-bottom: 1rem;
                    border: 1px solid #bbf7d0;
                }
                .error-msg {
                    background: #fef2f2;
                    color: #b91c1c;
                    padding: 0.65rem 1rem;
                    border-radius: 8px;
                    font-size: 0.85rem;
                    margin-bottom: 1rem;
                    border: 1px solid #fecaca;
                }
                .empty-state {
                    text-align: center;
                    padding: 2rem;
                    color: var(--color-text-light, #666);
                    font-size: 0.9rem;
                }
                /* Addresses */
                .form-row {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
                    gap: 1rem;
                }
                .address-form {
                    background: #f9f7f4;
                    padding: 1.25rem;
                    border-radius: 12px;
                    margin-bottom: 1.5rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.75rem;
                }
                .address-list {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
                    gap: 1rem;
                }
                .address-card {
                    border: 1.5px solid #e5ddd0;
                    border-radius: 12px;
                    padding: 1.25rem;
                    position: relative;
                    transition: border-color 0.2s;
                }
                .address-card:hover {
                    border-color: var(--color-primary, #4c6f3c);
                }
                .address-label {
                    font-weight: 600;
                    font-size: 0.85rem;
                    color: var(--color-primary-dark, #2d4a22);
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 0.5rem;
                }
                .address-card p {
                    font-size: 0.85rem;
                    color: var(--color-text-main, #1a1a1a);
                    line-height: 1.5;
                }
                .address-actions {
                    display: flex;
                    gap: 0.5rem;
                    margin-top: 0.75rem;
                }
                .address-actions button {
                    padding: 0.35rem;
                    border: 1px solid #e5ddd0;
                    background: #fff;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #666;
                    display: flex;
                    transition: all 0.15s;
                }
                .address-actions button:hover {
                    color: var(--color-primary-dark, #2d4a22);
                    border-color: var(--color-primary, #4c6f3c);
                }
                /* Security */
                .password-form {
                    max-width: 400px;
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .password-form .input-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 0.6rem;
                    background: #f9f7f4;
                    border: 1.5px solid #e5ddd0;
                    border-radius: 8px;
                    padding: 0 0.85rem;
                    transition: border-color 0.2s;
                }
                .password-form .input-wrapper:focus-within {
                    border-color: var(--color-primary, #4c6f3c);
                }
                .password-form .input-wrapper svg { color: #999; flex-shrink: 0; }
                .password-form .input-wrapper input {
                    flex: 1;
                    border: none;
                    background: transparent;
                    padding: 0.7rem 0;
                    font-size: 0.9rem;
                    outline: none;
                    font-family: var(--font-body, sans-serif);
                }
                .toggle-pw {
                    background: none;
                    border: none;
                    color: #999;
                    cursor: pointer;
                    display: flex;
                    padding: 2px;
                }
                .view-all-orders {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 1rem 1.5rem;
                    background: #f9f7f4;
                    border: 1.5px solid #e5ddd0;
                    border-radius: 12px;
                    font-weight: 600;
                    color: var(--color-primary-dark, #2d4a22);
                    transition: all 0.2s;
                    text-decoration: none;
                }
                .view-all-orders:hover {
                    border-color: var(--color-primary, #4c6f3c);
                    background: #f0ebe2;
                }
                @media (max-width: 768px) {
                    .account-wrapper {
                        grid-template-columns: 1fr;
                    }
                    .account-sidebar {
                        position: static;
                    }
                    .sidebar-nav {
                        display: flex;
                        overflow-x: auto;
                        gap: 0.25rem;
                    }
                    .sidebar-tab {
                        white-space: nowrap;
                        padding: 0.65rem 1rem;
                    }
                    .profile-fields {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
};

export default MyAccount;
