import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = ({ userRole, onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const closeMenu = () => setMenuOpen(false);

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    ...(userRole === 'admin' ? [{ to: '/admin', label: 'Admin Panel' }] : []),
    ...(userRole === 'coordinator' ? [{ to: '/coordinator', label: 'Coordinator Panel' }] : []),
    { to: '/profile', label: 'Profile' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="logo" onClick={closeMenu}>EventEdge</Link>

        {/* Hamburger button */}
        <button
          className={`hamburger ${menuOpen ? 'open' : ''}`}
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        {/* Desktop nav */}
        <ul className="nav-links desktop-nav">
          {navLinks.map(link => (
            <li key={link.to}>
              <Link to={link.to} className={location.pathname === link.to ? 'active' : ''}>
                {link.label}
              </Link>
            </li>
          ))}
          <li><button onClick={onLogout} className="logout-btn">Logout</button></li>
        </ul>
      </div>

      {/* Mobile nav overlay */}
      <div className={`mobile-nav ${menuOpen ? 'open' : ''}`}>
        <ul className="mobile-nav-links">
          {navLinks.map(link => (
            <li key={link.to}>
              <Link
                to={link.to}
                className={location.pathname === link.to ? 'active' : ''}
                onClick={closeMenu}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li><button onClick={() => { onLogout(); closeMenu(); }} className="logout-btn mobile-logout">Logout</button></li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;