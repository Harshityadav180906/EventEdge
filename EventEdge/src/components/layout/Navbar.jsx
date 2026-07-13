import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = ({ userRole, onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const closeMenu = () => setMenuOpen(false);
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/my-events', label: 'My Events', icon: '📅' },
    { to: '/profile', label: 'Profile', icon: '👤' },
    ...(userRole === 'admin' ? [
      { to: '/admin', label: 'Admin Panel', icon: '🛡️' }
    ] : []),
    ...(userRole === 'coordinator' ? [
      { to: '/coordinator', label: 'Coordinator Panel', icon: '🎯' }
    ] : []),
  ];

  const breadcrumbMap = {
    '/': 'Home',
    '/dashboard': 'Dashboard',
    '/my-events': 'My Events',
    '/profile': 'Profile',
    '/admin': 'Admin Panel',
    '/coordinator': 'Coordinator Panel',
  };

  const generateBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    const breadcrumbs = [{ label: 'Home', to: '/' }];
    let currentPath = '';

    paths.forEach((segment) => {
      currentPath += `/${segment}`;
      const label = breadcrumbMap[currentPath] || segment.charAt(0).toUpperCase() + segment.slice(1);
      breadcrumbs.push({ label, to: currentPath });
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();
  const currentPageTitle = breadcrumbs[breadcrumbs.length - 1]?.label || 'Page';

  const pageSubtitles = {
    '/dashboard': 'Discover and register for upcoming events',
    '/my-events': 'Track your registered events and their status',
    '/profile': 'Manage your personal information',
    '/admin': 'Manage events, users, and system settings',
    '/coordinator': 'Oversee and coordinate event operations',
  };

  return (
    <>
      {/* ═══ TOP NAVIGATION BAR (Fixed) ═══ */}
      <nav className="navbar">
        <div className="navbar-content">
          <div className="navbar-left">
            <button
              className="sidebar-toggle"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
            >
              <span className="hamburger-icon">☰</span>
            </button>
            <Link to="/" className="logo" onClick={closeMenu}>
              <span className="logo-icon">🎓</span>
              EventEdge
            </Link>
          </div>

          <ul className="nav-links desktop-nav">
            {navLinks.map(link => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className={location.pathname === link.to ? 'active' : ''}
                  title={link.label}
                >
                  <span className="nav-icon">{link.icon}</span>
                  <span className="nav-label">{link.label}</span>
                </Link>
              </li>
            ))}
            <li>
              <button onClick={onLogout} className="logout-btn">
                <span className="nav-icon">🚪</span>
                <span className="nav-label">Logout</span>
              </button>
            </li>
          </ul>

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
        </div>

        <div className={`mobile-nav ${menuOpen ? 'open' : ''}`}>
          <ul className="mobile-nav-links">
            {navLinks.map(link => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className={location.pathname === link.to ? 'active' : ''}
                  onClick={closeMenu}
                >
                  <span className="nav-icon">{link.icon}</span>
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                onClick={() => { onLogout(); closeMenu(); }}
                className="logout-btn mobile-logout"
              >
                <span className="nav-icon">🚪</span>
                Logout
              </button>
            </li>
          </ul>
        </div>
      </nav>

      {/* ═══ SIDEBAR NAVIGATION ═══ */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span className="sidebar-logo">🎓 EventEdge</span>
          <button className="sidebar-close" onClick={closeSidebar} aria-label="Close sidebar">
            ✕
          </button>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`sidebar-link ${location.pathname === link.to ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              <span className="sidebar-icon">{link.icon}</span>
              <span className="sidebar-label">{link.label}</span>
            </Link>
          ))}
          <button
            onClick={() => { onLogout(); closeSidebar(); }}
            className="sidebar-link sidebar-logout"
          >
            <span className="sidebar-icon">🚪</span>
            <span className="sidebar-label">Logout</span>
          </button>
        </nav>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar}></div>}

      {/* ═══ PAGE HEADER (NOT fixed - scrolls with content) ═══ */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="breadcrumbs">
            {breadcrumbs.map((crumb, index) => (
              <span key={crumb.to} className="breadcrumb-item">
                {index > 0 && <span className="breadcrumb-separator">›</span>}
                {index === breadcrumbs.length - 1 ? (
                  <span className="breadcrumb-current">{crumb.label}</span>
                ) : (
                  <Link to={crumb.to} className="breadcrumb-link">{crumb.label}</Link>
                )}
              </span>
            ))}
          </div>
          <h1 className="page-title">{currentPageTitle}</h1>
          <p className="page-subtitle">{pageSubtitles[location.pathname] || ''}</p>
        </div>
      </div>
    </>
  );
};

export default Navbar;