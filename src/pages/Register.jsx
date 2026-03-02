import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useUserAuth } from '../context/UserAuthContext';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, UserPlus, User, Leaf } from 'lucide-react';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { register, googleLogin, isAuthenticated } = useUserAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const returnTo = location.state?.from || '/';

    useEffect(() => {
        if (isAuthenticated) navigate(returnTo, { replace: true });
    }, [isAuthenticated]);

    // Initialize Google Sign-In
    useEffect(() => {
        const initGoogle = () => {
            if (window.google?.accounts?.id) {
                window.google.accounts.id.initialize({
                    client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
                    callback: handleGoogleResponse,
                });
                window.google.accounts.id.renderButton(
                    document.getElementById('google-signup-btn'),
                    { theme: 'outline', size: 'large', width: '100%', text: 'signup_with', shape: 'rectangular' }
                );
            }
        };
        if (!document.getElementById('google-gsi-script')) {
            const script = document.createElement('script');
            script.id = 'google-gsi-script';
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = initGoogle;
            document.head.appendChild(script);
        } else {
            initGoogle();
        }
    }, []);

    const handleGoogleResponse = async (response) => {
        setError('');
        setSubmitting(true);
        const result = await googleLogin(response.credential);
        if (!result.success) {
            setError(result.message || 'Google sign-up failed');
        }
        setSubmitting(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!name || !email || !password || !confirmPassword) {
            setError('Please fill in all fields');
            return;
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setSubmitting(true);
        const result = await register(name, email, password);
        if (!result.success) {
            setError(result.message || 'Registration failed');
        }
        setSubmitting(false);
    };

    return (
        <div className="auth-page">
            <motion.div
                className="auth-card"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="auth-header">
                    <div className="auth-logo">
                        <Leaf size={28} />
                        <span>Botanic Glows</span>
                    </div>
                    <h1>Create Account</h1>
                    <p>Join us for a natural beauty experience</p>
                </div>

                {error && (
                    <motion.div
                        className="auth-error"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {error}
                    </motion.div>
                )}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="name">Full Name</label>
                        <div className="input-wrapper">
                            <User size={18} />
                            <input
                                id="name"
                                type="text"
                                placeholder="Your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                autoComplete="name"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <div className="input-wrapper">
                            <Mail size={18} />
                            <input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrapper">
                            <Lock size={18} />
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Min 6 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Toggle password"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmPassword">Confirm Password</label>
                        <div className="input-wrapper">
                            <Lock size={18} />
                            <input
                                id="confirmPassword"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Re-enter your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={submitting}
                    >
                        {submitting ? (
                            <span className="btn-loading">Creating account...</span>
                        ) : (
                            <>
                                <UserPlus size={18} />
                                Create Account
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-divider">
                    <span>or</span>
                </div>

                <div id="google-signup-btn" className="google-btn-container"></div>

                <p className="auth-footer">
                    Already have an account? <Link to="/login" state={{ from: returnTo }}>Sign in</Link>
                </p>
            </motion.div>

            <style>{`
                .auth-page {
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 2rem;
                    background: linear-gradient(135deg, #f5f0e8 0%, #e8e0d0 50%, #d4c9b0 100%);
                    position: relative;
                    overflow: hidden;
                }
                .auth-page::before {
                    content: '';
                    position: absolute;
                    top: -50%;
                    right: -20%;
                    width: 600px;
                    height: 600px;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(76,111,60,0.08) 0%, transparent 70%);
                    pointer-events: none;
                }
                .auth-card {
                    background: rgba(255,255,255,0.92);
                    backdrop-filter: blur(20px);
                    border: 1px solid rgba(0,0,0,0.06);
                    border-radius: 20px;
                    padding: 2.5rem;
                    width: 100%;
                    max-width: 440px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04);
                    position: relative;
                    z-index: 1;
                }
                .auth-header {
                    text-align: center;
                    margin-bottom: 2rem;
                }
                .auth-logo {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    color: var(--color-primary-dark, #2d4a22);
                    font-family: var(--font-heading, serif);
                    font-size: 1.2rem;
                    font-weight: 700;
                    letter-spacing: 0.5px;
                    margin-bottom: 1.5rem;
                    text-transform: uppercase;
                }
                .auth-header h1 {
                    font-family: var(--font-heading, serif);
                    font-size: 1.75rem;
                    color: var(--color-text-main, #1a1a1a);
                    margin-bottom: 0.5rem;
                    font-weight: 600;
                }
                .auth-header p {
                    color: var(--color-text-light, #666);
                    font-size: 0.9rem;
                }
                .auth-error {
                    background: #fef2f2;
                    color: #b91c1c;
                    padding: 0.75rem 1rem;
                    border-radius: 10px;
                    font-size: 0.85rem;
                    margin-bottom: 1.5rem;
                    border: 1px solid #fecaca;
                    text-align: center;
                }
                .auth-form {
                    display: flex;
                    flex-direction: column;
                    gap: 1.1rem;
                }
                .form-group label {
                    display: block;
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: var(--color-text-main, #1a1a1a);
                    margin-bottom: 0.4rem;
                }
                .input-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    background: #f9f7f4;
                    border: 1.5px solid #e5ddd0;
                    border-radius: 12px;
                    padding: 0 1rem;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }
                .input-wrapper:focus-within {
                    border-color: var(--color-primary, #4c6f3c);
                    box-shadow: 0 0 0 3px rgba(76,111,60,0.1);
                }
                .input-wrapper svg {
                    color: #999;
                    flex-shrink: 0;
                }
                .input-wrapper input {
                    flex: 1;
                    border: none;
                    background: transparent;
                    padding: 0.8rem 0;
                    font-size: 0.95rem;
                    color: var(--color-text-main, #1a1a1a);
                    outline: none;
                    font-family: var(--font-body, sans-serif);
                }
                .input-wrapper input::placeholder {
                    color: #bbb;
                }
                .toggle-password {
                    color: #999;
                    cursor: pointer;
                    padding: 4px;
                    display: flex;
                    background: none;
                    border: none;
                }
                .toggle-password:hover {
                    color: #666;
                }
                .auth-submit {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.5rem;
                    width: 100%;
                    padding: 0.9rem;
                    background: var(--color-primary-dark, #2d4a22);
                    color: #fff;
                    border: none;
                    border-radius: 12px;
                    font-size: 0.95rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s, transform 0.1s;
                    font-family: var(--font-body, sans-serif);
                    margin-top: 0.25rem;
                }
                .auth-submit:hover:not(:disabled) {
                    background: var(--color-primary, #4c6f3c);
                    transform: translateY(-1px);
                }
                .auth-submit:disabled {
                    opacity: 0.7;
                    cursor: not-allowed;
                }
                .auth-divider {
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    margin: 1.5rem 0;
                }
                .auth-divider::before,
                .auth-divider::after {
                    content: '';
                    flex: 1;
                    height: 1px;
                    background: #e5ddd0;
                }
                .auth-divider span {
                    font-size: 0.8rem;
                    color: #999;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
                .google-btn-container {
                    display: flex;
                    justify-content: center;
                }
                .auth-footer {
                    text-align: center;
                    margin-top: 1.5rem;
                    font-size: 0.9rem;
                    color: var(--color-text-light, #666);
                }
                .auth-footer a {
                    color: var(--color-primary-dark, #2d4a22);
                    font-weight: 600;
                    text-decoration: none;
                }
                .auth-footer a:hover {
                    text-decoration: underline;
                }
                @media (max-width: 480px) {
                    .auth-card {
                        padding: 1.5rem;
                    }
                }
            `}</style>
        </div>
    );
};

export default Register;
