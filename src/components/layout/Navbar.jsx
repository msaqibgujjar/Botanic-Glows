import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu, X, Search, User, LogOut, Package, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../../context/CartContext';
import { useUserAuth } from '../../context/UserAuthContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { cartCount } = useCart();
  const { user, isAuthenticated, logout } = useUserAuth();
  const navigate = useNavigate();
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/');
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop' },
    { name: 'About', path: '/about' },
    { name: 'Blog', path: '/blog' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="container navbar-container">
        <Link to="/" className="logo">
          Botanic Glows
        </Link>

        {/* Desktop Menu */}
        <div className="nav-links desktop-only">
          {navLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              {link.name}
            </NavLink>
          ))}
        </div>

        <div className="nav-icons">
          <button aria-label="Search" className="icon-btn">
            <Search size={20} />
          </button>
          <Link to="/cart" className="icon-btn cart-icon">
            <ShoppingBag size={20} />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>

          {/* User Auth Area */}
          {isAuthenticated ? (
            <div className="user-menu-wrapper" ref={userMenuRef}>
              <button
                className="user-btn"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-label="User menu"
              >
                <div className="user-avatar-sm">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <span className="user-name desktop-only">{user?.name?.split(' ')[0]}</span>
                <ChevronDown size={14} className={`chevron ${userMenuOpen ? 'open' : ''}`} />
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    className="user-dropdown"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div className="dropdown-header">
                      <strong>{user?.name}</strong>
                      <span>{user?.email}</span>
                    </div>
                    <div className="dropdown-divider" />
                    <Link to="/account" className="dropdown-item" onClick={() => setUserMenuOpen(false)}>
                      <User size={16} />
                      My Account
                    </Link>
                    <Link to="/orders" className="dropdown-item" onClick={() => setUserMenuOpen(false)}>
                      <Package size={16} />
                      My Orders
                    </Link>
                    <div className="dropdown-divider" />
                    <button className="dropdown-item logout-item" onClick={handleLogout}>
                      <LogOut size={16} />
                      Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/login" className="login-btn desktop-only">
              <User size={18} />
              Login
            </Link>
          )}

          <button
            className="mobile-toggle mobile-only"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle Menu"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsOpen(false)}
              >
                {link.name}
              </Link>
            ))}
            <div className="mobile-divider" />
            {isAuthenticated ? (
              <>
                <Link to="/account" onClick={() => setIsOpen(false)}>
                  <User size={16} style={{ marginRight: 8, verticalAlign: -3 }} />
                  My Account
                </Link>
                <Link to="/orders" onClick={() => setIsOpen(false)}>
                  <Package size={16} style={{ marginRight: 8, verticalAlign: -3 }} />
                  My Orders
                </Link>
                <button className="mobile-logout" onClick={() => { setIsOpen(false); handleLogout(); }}>
                  <LogOut size={16} style={{ marginRight: 8, verticalAlign: -3 }} />
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={() => setIsOpen(false)}>
                <User size={16} style={{ marginRight: 8, verticalAlign: -3 }} />
                Login / Register
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .navbar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 1000;
          background-color: transparent;
          transition: background-color 0.3s ease, box-shadow 0.3s ease;
          padding: 1.5rem 0;
        }

        .navbar.scrolled {
          background-color: rgba(250, 249, 246, 0.95);
          backdrop-filter: blur(10px);
          box-shadow: var(--shadow-sm);
          padding: 1rem 0;
        }

        .navbar-container {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .logo {
          font-family: var(--font-heading);
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--color-primary-dark);
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .nav-links {
          display: flex;
          gap: 2rem;
        }

        .nav-links a {
          font-family: var(--font-body);
          font-weight: 500;
          font-size: 0.95rem;
          color: var(--color-text-main);
          position: relative;
        }

        .nav-links a::after {
          content: '';
          position: absolute;
          width: 0;
          height: 1px;
          bottom: -2px;
          left: 0;
          background-color: var(--color-primary);
          transition: width 0.3s ease;
        }

        .nav-links a:hover::after,
        .nav-links a.active::after {
          width: 100%;
        }

        .nav-icons {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .icon-btn {
          color: var(--color-text-main);
          transition: color 0.2s ease;
        }

        .icon-btn:hover {
          color: var(--color-primary);
        }

        .cart-icon {
          position: relative;
          display: flex;
          align-items: center;
        }

        .cart-badge {
          position: absolute;
          top: -5px;
          right: -8px;
          background-color: var(--color-accent);
          color: var(--color-text-main);
          font-size: 0.7rem;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
        }

        /* Login Button */
        .login-btn {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.45rem 1rem;
          border: 1.5px solid var(--color-primary-dark, #2d4a22);
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--color-primary-dark, #2d4a22);
          transition: all 0.2s;
          text-decoration: none;
        }
        .login-btn:hover {
          background: var(--color-primary-dark, #2d4a22);
          color: #fff;
        }

        /* User Menu */
        .user-menu-wrapper {
          position: relative;
        }
        .user-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.3rem 0.5rem;
          border: none;
          background: transparent;
          cursor: pointer;
          border-radius: 8px;
          transition: background 0.2s;
        }
        .user-btn:hover {
          background: rgba(0,0,0,0.05);
        }
        .user-avatar-sm {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: var(--color-primary-dark, #2d4a22);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 700;
          font-family: var(--font-heading, serif);
        }
        .user-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--color-text-main);
        }
        .chevron {
          color: #999;
          transition: transform 0.2s;
        }
        .chevron.open {
          transform: rotate(180deg);
        }
        .user-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          width: 220px;
          background: #fff;
          border: 1px solid rgba(0,0,0,0.08);
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          overflow: hidden;
          z-index: 1001;
        }
        .dropdown-header {
          padding: 0.85rem 1rem;
          background: #f9f7f4;
        }
        .dropdown-header strong {
          display: block;
          font-size: 0.9rem;
          margin-bottom: 0.15rem;
        }
        .dropdown-header span {
          font-size: 0.75rem;
          color: var(--color-text-light, #666);
        }
        .dropdown-divider {
          height: 1px;
          background: rgba(0,0,0,0.06);
        }
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 0.7rem 1rem;
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--color-text-main, #1a1a1a);
          text-decoration: none;
          transition: background 0.15s;
          border: none;
          background: transparent;
          width: 100%;
          cursor: pointer;
          font-family: var(--font-body, sans-serif);
        }
        .dropdown-item:hover {
          background: #f5f0e8;
        }
        .logout-item {
          color: #b91c1c;
        }
        .logout-item:hover {
          background: #fef2f2;
        }

        .mobile-only {
          display: none;
        }

        .mobile-menu {
          background-color: var(--color-background);
          overflow: hidden;
          border-bottom: 1px solid var(--color-border);
        }

        .mobile-menu a,
        .mobile-logout {
          display: block;
          padding: 1rem 2rem;
          border-bottom: 1px solid rgba(0,0,0,0.05);
          font-weight: 500;
          text-decoration: none;
          color: var(--color-text-main);
          font-family: var(--font-body, sans-serif);
          font-size: 1rem;
        }
        .mobile-logout {
          width: 100%;
          border: none;
          background: transparent;
          text-align: left;
          cursor: pointer;
          color: #b91c1c;
          border-bottom: 1px solid rgba(0,0,0,0.05);
        }
        .mobile-divider {
          height: 1px;
          background: rgba(0,0,0,0.1);
          margin: 0.25rem 0;
        }

        @media (max-width: 768px) {
          .desktop-only {
            display: none;
          }
          
          .mobile-only {
            display: block;
          }

          .user-name {
            display: none;
          }
        }
      `}</style>
    </nav>
  );
};

export default Navbar;
