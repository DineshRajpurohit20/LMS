import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const STUDENT_NAV = [
  { icon: 'dashboard', label: 'Dashboard', path: '/student', section: 'main' },
  { icon: 'search', label: 'Catalog', path: '/student/catalog', section: 'main' },
  { icon: 'bookmark', label: 'My Books', path: '/student/mybooks', section: 'main' },
  { icon: 'favorite', label: 'Wishlist', path: '/student/wishlist', section: 'main' },
  { icon: 'history', label: 'History', path: '/student/history', section: 'main' },
];

const LIBRARIAN_NAV = [
  { icon: 'dashboard', label: 'Dashboard', path: '/librarian', section: 'main' },
  { icon: 'menu_book', label: 'Books', path: '/librarian/books', section: 'main' },
  { icon: 'group', label: 'Borrowers', path: '/librarian/borrowers', section: 'main' },
  { icon: 'assignment_late', label: 'Issue & Return', path: '/librarian/requests', section: 'main' },
  { icon: 'analytics', label: 'Reports', path: '/librarian/reports', section: 'main' },
];

export default function Sidebar({ role = 'student' }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  const navItems = role === 'librarian' ? LIBRARIAN_NAV : STUDENT_NAV;
  const initials = user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'U';

  const isActive = (item) => {
    if (item.path === '/student' || item.path === '/librarian') return location.pathname === item.path;
    return location.pathname.startsWith(item.path);
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand */}
      <div className="sidebar-brand">
        <Link to="/" className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <span className="material-symbols-outlined filled">local_library</span>
          </div>
          {!collapsed && (
            <div className="sidebar-logo-text">
              <span className="sidebar-logo-name">Bibliotech</span>
              <span className="sidebar-logo-role">{role === 'librarian' ? 'Admin Portal' : 'Student Portal'}</span>
            </div>
          )}
        </Link>
        <button className="sidebar-collapse-btn" onClick={() => setCollapsed(c => !c)} title={collapsed ? 'Expand' : 'Collapse'}>
          <span className="material-symbols-outlined">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
        </button>
      </div>

      {/* User profile card */}
      {!collapsed && (
        <div className="sidebar-user-card">
          <div className="sidebar-user-avatar" style={{ background: role === 'librarian' ? 'var(--primary)' : 'var(--secondary)' }}>
            {initials}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || (role === 'librarian' ? 'Admin' : 'Student')}</div>
            <div className="sidebar-user-role">{role === 'librarian' ? `Staff ID: ${user?.staffId || 'LIB-001'}` : `ID: ${user?.studentId || 'STU-001'}`}</div>
          </div>
        </div>
      )}

      {/* Nav Section */}
      <nav className="sidebar-nav custom-scrollbar">
        {!collapsed && <div className="sidebar-nav-label">Menu</div>}
        {navItems.map(item => {
          const active = isActive(item);
          return (
            <Link key={item.path} to={item.path} className={`sidebar-nav-item ${active ? 'active' : ''}`} title={collapsed ? item.label : ''}>
              <span className={`material-symbols-outlined ${active ? 'filled' : ''}`}>{item.icon}</span>
              {!collapsed && <span className="sidebar-nav-label-text">{item.label}</span>}
              {active && !collapsed && <div className="sidebar-active-dot" />}
            </Link>
          );
        })}
      </nav>

      {/* Librarian quick action */}
      {role === 'librarian' && !collapsed && (
        <div className="sidebar-quick-action">
          <Link to="/librarian/books" className="sidebar-add-btn">
            <span className="material-symbols-outlined">add</span>
            Add New Book
          </Link>
        </div>
      )}

      {/* Bottom */}
      {/* <div className="sidebar-bottom">
        {!collapsed && <div className="sidebar-nav-label">Account</div>}
        <Link to={role === 'librarian' ? '/librarian/profile' : '/student/profile'}
          className={`sidebar-nav-item ${location.pathname.endsWith('/profile') ? 'active' : ''}`}
          title={collapsed ? 'My Profile' : ''}>
          <span className={`material-symbols-outlined ${location.pathname.endsWith('/profile') ? 'filled' : ''}`}>account_circle</span>
          {!collapsed && <span className="sidebar-nav-label-text">My Profile</span>}
        </Link>
        <Link to={role === 'librarian' ? '/librarian/settings' : '/student/settings'}
          className={`sidebar-nav-item ${location.pathname.endsWith('/settings') ? 'active' : ''}`}
          title={collapsed ? 'Settings' : ''}>
          <span className={`material-symbols-outlined ${location.pathname.endsWith('/settings') ? 'filled' : ''}`}>settings</span>
          {!collapsed && <span className="sidebar-nav-label-text">Settings</span>}
        </Link>
        <Link to={role === 'librarian' ? '/librarian/help' : '/student/help'}
          className={`sidebar-nav-item ${location.pathname.endsWith('/help') ? 'active' : ''}`}
          title={collapsed ? 'Help & Support' : ''}>
          <span className={`material-symbols-outlined ${location.pathname.endsWith('/help') ? 'filled' : ''}`}>help</span>
          {!collapsed && <span className="sidebar-nav-label-text">Help & Support</span>}
        </Link>
        <button className="sidebar-nav-item sidebar-logout" onClick={handleLogout} title={collapsed ? 'Logout' : ''}>
          <span className="material-symbols-outlined">logout</span>
          {!collapsed && <span className="sidebar-nav-label-text">Logout</span>}
        </button>
      </div> */}
    </aside>
  );
}
