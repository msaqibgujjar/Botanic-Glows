import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUserAuth } from '../context/UserAuthContext';

const ProtectedUserRoute = ({ children }) => {
    const { isAuthenticated, loading } = useUserAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div style={{
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                minHeight: '60vh', fontFamily: 'var(--font-body)',
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="spinner" style={{
                        width: 40, height: 40, border: '3px solid var(--color-border)',
                        borderTop: '3px solid var(--color-primary)', borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem',
                    }} />
                    <p style={{ color: 'var(--color-text-light)' }}>Loading...</p>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    return children;
};

export default ProtectedUserRoute;
