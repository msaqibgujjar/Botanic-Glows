import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getMe, loginUser, registerUser, googleLoginUser, logoutUser, updateProfile, changePassword, refreshToken } from '../services/userApi';

const UserAuthContext = createContext();

export const useUserAuth = () => useContext(UserAuthContext);

const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes
const TOKEN_REFRESH_INTERVAL = 12 * 60 * 1000; // Refresh every 12 minutes (before 15min expiry)

export const UserAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState(null);
    const inactivityTimer = useRef(null);
    const refreshInterval = useRef(null);

    // ─── Inactivity Tracking ──────────────────────────────
    const resetInactivityTimer = useCallback(() => {
        if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
        inactivityTimer.current = setTimeout(() => {
            handleLogout();
        }, INACTIVITY_TIMEOUT);
    }, []);

    const startInactivityTracking = useCallback(() => {
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
        events.forEach(event => {
            window.addEventListener(event, resetInactivityTimer, { passive: true });
        });
        resetInactivityTimer();
    }, [resetInactivityTimer]);

    const stopInactivityTracking = useCallback(() => {
        if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
        events.forEach(event => {
            window.removeEventListener(event, resetInactivityTimer);
        });
    }, [resetInactivityTimer]);

    // ─── Token Refresh ────────────────────────────────────
    const startTokenRefresh = useCallback(() => {
        if (refreshInterval.current) clearInterval(refreshInterval.current);
        refreshInterval.current = setInterval(async () => {
            try {
                const data = await refreshToken();
                if (!data.success) {
                    handleLogout();
                }
            } catch {
                handleLogout();
            }
        }, TOKEN_REFRESH_INTERVAL);
    }, []);

    const stopTokenRefresh = useCallback(() => {
        if (refreshInterval.current) clearInterval(refreshInterval.current);
    }, []);

    // ─── Auth Methods ──────────────────────────────────────
    const handleLogout = useCallback(async () => {
        try {
            await logoutUser();
        } catch { /* ignore */ }
        setUser(null);
        stopInactivityTracking();
        stopTokenRefresh();
    }, [stopInactivityTracking, stopTokenRefresh]);

    const handleLogin = async (email, password) => {
        setAuthError(null);
        const data = await loginUser(email, password);
        if (data.success) {
            setUser(data.user);
            startInactivityTracking();
            startTokenRefresh();
            return { success: true };
        }
        setAuthError(data.message);
        return { success: false, message: data.message };
    };

    const handleRegister = async (name, email, password) => {
        setAuthError(null);
        const data = await registerUser(name, email, password);
        if (data.success) {
            setUser(data.user);
            startInactivityTracking();
            startTokenRefresh();
            return { success: true };
        }
        setAuthError(data.message);
        return { success: false, message: data.message };
    };

    const handleGoogleLogin = async (credential) => {
        setAuthError(null);
        const data = await googleLoginUser(credential);
        if (data.success) {
            setUser(data.user);
            startInactivityTracking();
            startTokenRefresh();
            return { success: true };
        }
        setAuthError(data.message);
        return { success: false, message: data.message };
    };

    const handleUpdateProfile = async (profileData) => {
        const data = await updateProfile(profileData);
        if (data.success) {
            setUser(prev => ({ ...prev, ...data.user }));
        }
        return data;
    };

    const handleChangePassword = async (currentPassword, newPassword) => {
        return await changePassword(currentPassword, newPassword);
    };

    // ─── Restore Session on Mount ─────────────────────────
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const data = await getMe();
                if (data.success) {
                    setUser(data.user);
                    startInactivityTracking();
                    startTokenRefresh();
                }
            } catch { /* not logged in */ }
            setLoading(false);
        };
        checkAuth();

        return () => {
            stopInactivityTracking();
            stopTokenRefresh();
        };
    }, []);

    // ─── Visibility Change Handler ────────────────────────
    useEffect(() => {
        let hiddenTimer = null;

        const handleVisibilityChange = () => {
            if (document.hidden && user) {
                hiddenTimer = setTimeout(() => {
                    handleLogout();
                }, INACTIVITY_TIMEOUT);
            } else {
                if (hiddenTimer) {
                    clearTimeout(hiddenTimer);
                    hiddenTimer = null;
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (hiddenTimer) clearTimeout(hiddenTimer);
        };
    }, [user, handleLogout]);

    return (
        <UserAuthContext.Provider value={{
            user,
            loading,
            authError,
            isAuthenticated: !!user,
            login: handleLogin,
            register: handleRegister,
            googleLogin: handleGoogleLogin,
            logout: handleLogout,
            updateProfile: handleUpdateProfile,
            changePassword: handleChangePassword,
            clearError: () => setAuthError(null),
        }}>
            {children}
        </UserAuthContext.Provider>
    );
};
