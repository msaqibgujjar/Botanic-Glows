import React, { useState, useEffect } from 'react';
import { Save, Shield, User, Globe, Truck, Search, Trash2, Edit3, UserPlus, X, Check } from 'lucide-react';
import { settingsStore, changeAdminPassword, addAdminUser, listAdmins, updateAdminUser, removeAdminUser, shippingStore } from '../services/adminData.js';
import { useAuth } from '../context/AuthContext.jsx';

const tabs = ['General', 'Shipping Rates', 'Password', 'Admins', 'Social'];
const ALL_PERMISSIONS = ['products', 'orders', 'customers', 'content', 'payments', 'settings'];
const PERMISSION_LABELS = {
    products: 'Products',
    orders: 'Orders',
    customers: 'Customers',
    content: 'Content',
    payments: 'Payments',
    settings: 'Settings',
};
const ROLES = ['SuperAdmin', 'Admin', 'Staff'];

const Settings = () => {
    const { admin } = useAuth();
    const isSuperAdmin = admin?.role === 'SuperAdmin';

    // General settings
    const [settings, setSettings] = useState(settingsStore.get());

    // Shipping
    const [cities, setCities] = useState({});
    const [rates, setRates] = useState([]);
    const [selectedProvince, setSelectedProvince] = useState('');
    const [shippingLoading, setShippingLoading] = useState(false);
    const [editRates, setEditRates] = useState({});
    const [shippingSearch, setShippingSearch] = useState('');

    // Password
    const [pw, setPw] = useState({ current: '', newPw: '', confirm: '' });

    // Admin management
    const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '', role: 'Admin', permissions: [...ALL_PERMISSIONS] });
    const [adminList, setAdminList] = useState([]);
    const [adminsLoading, setAdminsLoading] = useState(false);
    const [editingAdmin, setEditingAdmin] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);

    const [activeTab, setActiveTab] = useState('General');
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    const flash = (msg) => { setSuccess(msg); setError(''); setTimeout(() => setSuccess(''), 2000); };
    const flashError = (msg) => { setError(msg); setSuccess(''); setTimeout(() => setError(''), 3000); };

    const saveSettings = () => {
        settingsStore.save(settings);
        flash('Settings saved!');
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (pw.newPw !== pw.confirm) return flashError('Passwords do not match');
        try {
            await changeAdminPassword(pw.current, pw.newPw);
            flash('Password changed successfully!');
            setPw({ current: '', newPw: '', confirm: '' });
        } catch (err) {
            flashError(err.message || 'Failed to change password');
        }
    };

    // ─── Admin Management ────────────────────────────────────
    const loadAdmins = async () => {
        setAdminsLoading(true);
        const data = await listAdmins();
        setAdminList(data);
        setAdminsLoading(false);
    };

    useEffect(() => {
        if (activeTab === 'Admins' && isSuperAdmin) {
            loadAdmins();
        }
    }, [activeTab]);

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        if (!newAdmin.name.trim()) return flashError('Name is required');
        if (!newAdmin.email.trim()) return flashError('Email is required');
        if (!newAdmin.password || newAdmin.password.length < 6) return flashError('Password must be at least 6 characters');
        try {
            const result = await addAdminUser(newAdmin.name, newAdmin.email, newAdmin.password, newAdmin.role, newAdmin.permissions);
            if (result) {
                flash('Admin added successfully!');
                setNewAdmin({ name: '', email: '', password: '', role: 'Admin', permissions: [...ALL_PERMISSIONS] });
                setShowAddForm(false);
                loadAdmins();
            } else {
                flashError('Failed to add admin');
            }
        } catch (err) {
            flashError(err.message || 'Failed to add admin');
        }
    };

    const handleUpdateAdmin = async (id) => {
        if (!editingAdmin) return;
        try {
            await updateAdminUser(id, {
                role: editingAdmin.role,
                permissions: editingAdmin.permissions,
                isActive: editingAdmin.isActive,
            });
            flash('Admin updated successfully!');
            setEditingAdmin(null);
            loadAdmins();
        } catch (err) {
            flashError(err.message || 'Failed to update admin');
        }
    };

    const handleDeleteAdmin = async (id) => {
        try {
            await removeAdminUser(id);
            flash('Admin deleted successfully!');
            setDeleteConfirm(null);
            loadAdmins();
        } catch (err) {
            flashError(err.message || 'Failed to delete admin');
        }
    };

    const togglePermission = (perm, target, setter) => {
        const current = target.permissions || [];
        if (current.includes(perm)) {
            setter({ ...target, permissions: current.filter(p => p !== perm) });
        } else {
            setter({ ...target, permissions: [...current, perm] });
        }
    };

    // ─── Shipping ────────────────────────────────────────────
    useEffect(() => {
        if (activeTab === 'Shipping Rates') {
            loadShipping();
        }
    }, [activeTab]);

    const loadShipping = async () => {
        setShippingLoading(true);
        const [citiesData, ratesData] = await Promise.all([
            shippingStore.getCities(),
            shippingStore.getRates(),
        ]);
        setCities(citiesData);
        setRates(ratesData);
        const map = {};
        ratesData.forEach(r => { map[`${r.province}|${r.city}`] = r.rate; });
        setEditRates(map);
        if (!selectedProvince && Object.keys(citiesData).length) {
            setSelectedProvince(Object.keys(citiesData)[0]);
        }
        setShippingLoading(false);
    };

    const handleRateChange = (province, city, val) => {
        setEditRates(prev => ({ ...prev, [`${province}|${city}`]: val }));
    };

    const saveProvinceRates = async () => {
        const citiesForProvince = cities[selectedProvince] || [];
        const rateUpdates = citiesForProvince
            .filter(city => editRates[`${selectedProvince}|${city}`] !== undefined && editRates[`${selectedProvince}|${city}`] !== '')
            .map(city => ({
                province: selectedProvince,
                city,
                rate: Number(editRates[`${selectedProvince}|${city}`]) || 0,
            }));
        if (rateUpdates.length === 0) return flashError('No rates to save');
        await shippingStore.bulkUpdate(rateUpdates);
        flash(`Shipping rates for ${selectedProvince} saved!`);
        loadShipping();
    };

    const filteredCities = (cities[selectedProvince] || []).filter(
        c => !shippingSearch || c.toLowerCase().includes(shippingSearch.toLowerCase())
    );

    const getRoleBadgeClass = (role) => {
        if (role === 'SuperAdmin') return 'admin-role-badge super-admin';
        if (role === 'Staff') return 'admin-role-badge staff';
        return 'admin-role-badge';
    };

    return (
        <div>
            <div className="admin-page-header"><h1>Settings</h1></div>
            {success && <div className="admin-alert admin-alert-success">{success}</div>}
            {error && <div className="admin-alert admin-alert-danger">{error}</div>}

            <div className="admin-tabs">
                {tabs.map(t => (
                    <button key={t} className={`admin-tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{t}</button>
                ))}
            </div>

            {/* General */}
            {activeTab === 'General' && (
                <div className="admin-card">
                    <h2 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Store Settings</h2>
                    <div className="admin-grid-2">
                        <div className="admin-form-group">
                            <label>Tax Rate (%)</label>
                            <input className="admin-input" type="number" value={settings.taxRate} onChange={(e) => setSettings({ ...settings, taxRate: +e.target.value })} />
                        </div>
                    </div>
                    <h3 style={{ fontSize: '0.95rem', marginTop: '1.5rem', marginBottom: '0.75rem' }}>Payment Methods</h3>
                    {Object.entries(settings.paymentMethods || {}).map(([key, val]) => (
                        <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={val} onChange={(e) => setSettings({ ...settings, paymentMethods: { ...settings.paymentMethods, [key]: e.target.checked } })} />
                            {key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                        </label>
                    ))}
                    <button className="admin-btn admin-btn-primary" style={{ marginTop: '1rem' }} onClick={saveSettings}><Save size={16} /> Save</button>
                </div>
            )}

            {/* Shipping Rates */}
            {activeTab === 'Shipping Rates' && (
                <div className="admin-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <h2 style={{ fontSize: '1rem', margin: 0 }}><Truck size={18} style={{ verticalAlign: '-3px', marginRight: '0.5rem' }} />Per-City Shipping Rates (PKR)</h2>
                    </div>

                    {shippingLoading ? (
                        <p style={{ color: 'var(--admin-text-muted)' }}>Loading...</p>
                    ) : (
                        <>
                            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                                <div className="admin-form-group" style={{ flex: 1, minWidth: 200 }}>
                                    <label>Province</label>
                                    <select className="admin-input admin-select" value={selectedProvince} onChange={(e) => { setSelectedProvince(e.target.value); setShippingSearch(''); }}>
                                        {Object.keys(cities).map(p => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                </div>
                                <div className="admin-form-group" style={{ flex: 1, minWidth: 200 }}>
                                    <label>Search City</label>
                                    <div style={{ position: 'relative' }}>
                                        <Search size={16} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--admin-text-muted)' }} />
                                        <input className="admin-input" style={{ paddingLeft: '2rem' }} placeholder="Filter cities..." value={shippingSearch} onChange={(e) => setShippingSearch(e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div className="admin-table-wrapper" style={{ maxHeight: 400, overflowY: 'auto' }}>
                                <table className="admin-table">
                                    <thead><tr><th>City</th><th style={{ width: 150 }}>Rate (PKR)</th></tr></thead>
                                    <tbody>
                                        {filteredCities.map(city => {
                                            const key = `${selectedProvince}|${city}`;
                                            return (
                                                <tr key={city}>
                                                    <td>{city}</td>
                                                    <td>
                                                        <input
                                                            className="admin-input"
                                                            type="number"
                                                            min="0"
                                                            step="10"
                                                            value={editRates[key] ?? ''}
                                                            placeholder="0"
                                                            onChange={(e) => handleRateChange(selectedProvince, city, e.target.value)}
                                                            style={{ padding: '0.4rem 0.6rem', width: '100%' }}
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <button className="admin-btn admin-btn-primary" style={{ marginTop: '1rem' }} onClick={saveProvinceRates}>
                                <Save size={16} /> Save {selectedProvince} Rates
                            </button>
                        </>
                    )}
                </div>
            )}

            {/* Password */}
            {activeTab === 'Password' && (
                <div className="admin-card">
                    <h2 style={{ fontSize: '1rem', marginBottom: '1rem' }}><Shield size={18} style={{ verticalAlign: '-3px', marginRight: '0.5rem' }} />Change Password</h2>
                    <form onSubmit={handlePasswordChange}>
                        <div className="admin-form-group"><label>Current Password</label><input className="admin-input" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></div>
                        <div className="admin-form-group"><label>New Password</label><input className="admin-input" type="password" value={pw.newPw} onChange={(e) => setPw({ ...pw, newPw: e.target.value })} required /></div>
                        <div className="admin-form-group"><label>Confirm New Password</label><input className="admin-input" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required /></div>
                        <button className="admin-btn admin-btn-primary" type="submit"><Save size={16} /> Update Password</button>
                    </form>
                </div>
            )}

            {/* Admins */}
            {activeTab === 'Admins' && (
                <div>
                    {!isSuperAdmin ? (
                        <div className="admin-card">
                            <p style={{ color: 'var(--admin-text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                                <Shield size={24} style={{ display: 'block', margin: '0 auto 0.5rem' }} />
                                Only SuperAdmins can manage admin accounts.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Header with Add button */}
                            <div className="admin-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                                <h2 style={{ fontSize: '1rem', margin: 0 }}>
                                    <User size={18} style={{ verticalAlign: '-3px', marginRight: '0.5rem' }} />
                                    Admin Accounts ({adminList.length})
                                </h2>
                                <button
                                    className="admin-btn admin-btn-primary"
                                    onClick={() => setShowAddForm(!showAddForm)}
                                    style={{ fontSize: '0.85rem' }}
                                >
                                    {showAddForm ? <><X size={14} /> Cancel</> : <><UserPlus size={14} /> Add Admin</>}
                                </button>
                            </div>

                            {/* Add Admin Form */}
                            {showAddForm && (
                                <div className="admin-card" style={{ marginTop: '0.75rem', borderLeft: '3px solid var(--admin-primary)' }}>
                                    <h3 style={{ fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--admin-primary)' }}>New Admin</h3>
                                    <form onSubmit={handleAddAdmin}>
                                        <div className="admin-grid-2">
                                            <div className="admin-form-group">
                                                <label>Full Name *</label>
                                                <input className="admin-input" type="text" value={newAdmin.name} onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })} placeholder="John Doe" required />
                                            </div>
                                            <div className="admin-form-group">
                                                <label>Email *</label>
                                                <input className="admin-input" type="email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} placeholder="admin@example.com" required />
                                            </div>
                                            <div className="admin-form-group">
                                                <label>Password *</label>
                                                <input className="admin-input" type="password" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} placeholder="Min 6 characters" required />
                                            </div>
                                            <div className="admin-form-group">
                                                <label>Role</label>
                                                <select className="admin-input admin-select" value={newAdmin.role} onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}>
                                                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="admin-form-group" style={{ marginTop: '0.75rem' }}>
                                            <label>Permissions</label>
                                            <div className="admin-permissions-grid">
                                                {ALL_PERMISSIONS.map(perm => (
                                                    <label key={perm} className="admin-permission-check">
                                                        <input
                                                            type="checkbox"
                                                            checked={newAdmin.permissions.includes(perm)}
                                                            onChange={() => togglePermission(perm, newAdmin, setNewAdmin)}
                                                        />
                                                        <span>{PERMISSION_LABELS[perm]}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <button className="admin-btn admin-btn-primary" type="submit" style={{ marginTop: '1rem' }}>
                                            <UserPlus size={16} /> Create Admin
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* Admin List */}
                            <div className="admin-card" style={{ marginTop: '0.75rem' }}>
                                {adminsLoading ? (
                                    <p style={{ color: 'var(--admin-text-muted)', textAlign: 'center', padding: '1rem' }}>Loading admins...</p>
                                ) : adminList.length === 0 ? (
                                    <p style={{ color: 'var(--admin-text-muted)', textAlign: 'center', padding: '1rem' }}>No admins found.</p>
                                ) : (
                                    <div className="admin-table-wrapper">
                                        <table className="admin-table">
                                            <thead>
                                                <tr>
                                                    <th>Admin</th>
                                                    <th>Role</th>
                                                    <th>Permissions</th>
                                                    <th>Status</th>
                                                    <th>Last Login</th>
                                                    <th style={{ width: 100 }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {adminList.map(a => {
                                                    const isEditing = editingAdmin && editingAdmin.id === a.id;
                                                    const isCurrentAdmin = a.email === admin?.email;
                                                    return (
                                                        <tr key={a.id} style={!a.isActive ? { opacity: 0.6 } : {}}>
                                                            <td>
                                                                <div style={{ fontWeight: 500 }}>{a.name}</div>
                                                                <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>{a.email}</div>
                                                            </td>
                                                            <td>
                                                                {isEditing ? (
                                                                    <select
                                                                        className="admin-input admin-select"
                                                                        value={editingAdmin.role}
                                                                        onChange={(e) => setEditingAdmin({ ...editingAdmin, role: e.target.value })}
                                                                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', minWidth: 100 }}
                                                                        disabled={isCurrentAdmin}
                                                                    >
                                                                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                                                    </select>
                                                                ) : (
                                                                    <span className={getRoleBadgeClass(a.role)}>{a.role}</span>
                                                                )}
                                                            </td>
                                                            <td>
                                                                {isEditing ? (
                                                                    <div className="admin-permissions-grid-compact">
                                                                        {ALL_PERMISSIONS.map(perm => (
                                                                            <label key={perm} className="admin-permission-check-sm">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={(editingAdmin.permissions || []).includes(perm)}
                                                                                    onChange={() => togglePermission(perm, editingAdmin, setEditingAdmin)}
                                                                                />
                                                                                <span>{PERMISSION_LABELS[perm]}</span>
                                                                            </label>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <div className="admin-permission-badges">
                                                                        {(a.permissions || ALL_PERMISSIONS).map(p => (
                                                                            <span key={p} className="admin-perm-badge">{PERMISSION_LABELS[p]}</span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td>
                                                                {isEditing ? (
                                                                    <label className="admin-permission-check-sm">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={editingAdmin.isActive}
                                                                            onChange={(e) => setEditingAdmin({ ...editingAdmin, isActive: e.target.checked })}
                                                                            disabled={isCurrentAdmin}
                                                                        />
                                                                        <span>Active</span>
                                                                    </label>
                                                                ) : (
                                                                    <span className={`admin-status-dot ${a.isActive ? 'active' : 'inactive'}`}>
                                                                        {a.isActive ? 'Active' : 'Inactive'}
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                                                                {a.lastLogin ? new Date(a.lastLogin).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never'}
                                                            </td>
                                                            <td>
                                                                <div style={{ display: 'flex', gap: '0.35rem' }}>
                                                                    {isEditing ? (
                                                                        <>
                                                                            <button
                                                                                className="admin-btn-icon save"
                                                                                title="Save"
                                                                                onClick={() => handleUpdateAdmin(a.id)}
                                                                            >
                                                                                <Check size={14} />
                                                                            </button>
                                                                            <button
                                                                                className="admin-btn-icon"
                                                                                title="Cancel"
                                                                                onClick={() => setEditingAdmin(null)}
                                                                            >
                                                                                <X size={14} />
                                                                            </button>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <button
                                                                                className="admin-btn-icon"
                                                                                title="Edit"
                                                                                onClick={() => setEditingAdmin({ ...a })}
                                                                            >
                                                                                <Edit3 size={14} />
                                                                            </button>
                                                                            {!isCurrentAdmin && (
                                                                                <button
                                                                                    className="admin-btn-icon danger"
                                                                                    title="Delete"
                                                                                    onClick={() => setDeleteConfirm(a)}
                                                                                >
                                                                                    <Trash2 size={14} />
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            {/* Delete Confirmation Modal */}
                            {deleteConfirm && (
                                <div className="admin-modal-overlay" onClick={() => setDeleteConfirm(null)}>
                                    <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
                                        <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Delete Admin</h3>
                                        <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', marginBottom: '1rem' }}>
                                            Are you sure you want to delete <strong>{deleteConfirm.name}</strong> ({deleteConfirm.email})? This action cannot be undone.
                                        </p>
                                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                            <button className="admin-btn" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                                            <button className="admin-btn admin-btn-danger" onClick={() => handleDeleteAdmin(deleteConfirm.id)}>
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* Social */}
            {activeTab === 'Social' && (
                <div className="admin-card">
                    <h2 style={{ fontSize: '1rem', marginBottom: '1rem' }}><Globe size={18} style={{ verticalAlign: '-3px', marginRight: '0.5rem' }} />Social Links</h2>
                    {['instagram', 'facebook', 'twitter'].map((s) => (
                        <div className="admin-form-group" key={s}>
                            <label>{s.charAt(0).toUpperCase() + s.slice(1)} URL</label>
                            <input className="admin-input" value={(settings.socialLinks || {})[s] || ''} onChange={(e) => setSettings({ ...settings, socialLinks: { ...(settings.socialLinks || {}), [s]: e.target.value } })} />
                        </div>
                    ))}
                    <button className="admin-btn admin-btn-primary" onClick={saveSettings}><Save size={16} /> Save</button>
                </div>
            )}
        </div>
    );
};

export default Settings;
