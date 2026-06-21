import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getBooks } from '../services/api';
import './TopBar.css';

const CATEGORY_COLORS = {
  Fiction: '#D97706', Science: '#2563EB', Technology: '#0891B2',
  History: '#7C3AED', Design: '#DB2777', Arts: '#059669',
  Computing: '#DC2626', Philosophy: '#9333EA', Mathematics: '#16A34A',
  Literature: '#EA580C', 'Non-Fiction': '#0F766E', default: '#64748B',
};

export default function TopBar({ user }) {
  const [query, setQuery]             = useState('');
  const [results, setResults]         = useState([]);
  const [searching, setSearching]     = useState(false);
  const [showDrop, setShowDrop]       = useState(false);
  const [activeIdx, setActiveIdx]     = useState(-1);
  const [showNotifs, setShowNotifs]   = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null); // detail modal

  const inputRef    = useRef(null);
  const dropRef     = useRef(null);
  const debounceRef = useRef(null);

  const { logout } = useAuth();
  const navigate   = useNavigate();

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  // ── Book search with debounce ────────────────────────────────────────────────
  const doSearch = useCallback((q) => {
    if (!q.trim()) { setResults([]); setShowDrop(false); return; }
    setSearching(true);
    setShowDrop(true);
    getBooks({ search: q })
      .then(r => {
        setResults((r.data || []).slice(0, 8));
        setActiveIdx(-1);
      })
      .catch(() => setResults([]))
      .finally(() => setSearching(false));
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 250);
  };

  const handleKeyDown = (e) => {
    if (!showDrop) return;
    if (e.key === 'ArrowDown')  { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp')    { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, -1)); }
    if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); openBook(results[activeIdx]); }
    if (e.key === 'Escape')     { clearQuery(); }
  };

  const clearQuery = () => {
    setQuery('');
    setResults([]);
    setShowDrop(false);
    setActiveIdx(-1);
    inputRef.current?.blur();
  };

  const openBook = (book) => {
    setSelectedBook(book);
    setShowDrop(false);
    setQuery('');
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!dropRef.current?.contains(e.target) && !inputRef.current?.contains(e.target)) {
        setShowDrop(false);
      }
      if (!e.target.closest('.topbar-notif-wrap'))   setShowNotifs(false);
      if (!e.target.closest('.topbar-profile-wrap')) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Notifications ────────────────────────────────────────────────────────────
  const NOTIFS = [
    { icon: 'schedule',     text: '"Atomic Habits" is due in 2 days',         time: '2h ago', type: 'warning' },
    { icon: 'new_releases', text: 'New arrivals: 15 books added to catalog',   time: '5h ago', type: 'info'    },
    { icon: 'check_circle', text: 'Your return of "Clean Code" was confirmed', time: '1d ago', type: 'success' },
  ];

  const catColor = (cat) => CATEGORY_COLORS[cat] || CATEGORY_COLORS.default;

  return (
    <>
      <header className="topbar">

        {/* ── Global Book Search ─────────────────────────────────────────────── */}
        <div className={`topbar-search ${showDrop ? 'topbar-search-open' : ''}`}>
          <span className="material-symbols-outlined topbar-search-icon">search</span>
          <input
            ref={inputRef}
            className="topbar-search-input"
            type="text"
            placeholder="Search books by title, author, or ISBN..."
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (results.length > 0) setShowDrop(true); }}
            autoComplete="off"
          />
          {searching && (
            <span className="material-symbols-outlined topbar-search-spinner">progress_activity</span>
          )}
          {query && !searching && (
            <button className="topbar-search-clear" onClick={clearQuery} title="Clear">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
            </button>
          )}
          {!query && <kbd className="topbar-search-kbd">⌘K</kbd>}
        </div>

        {/* ── Actions ──────────────────────────────────────────────────────── */}
        <div className="topbar-actions">

          {/* Notifications */}
          <div className="topbar-notif-wrap">
            <button
              className="topbar-icon-btn"
              onClick={() => setShowNotifs(n => !n)}
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined">notifications</span>
              <span className="topbar-badge">3</span>
            </button>
            {showNotifs && (
              <div className="topbar-dropdown topbar-notif-panel">
                <div className="topbar-dropdown-header">
                  <span className="topbar-dropdown-title">Notifications</span>
                  <button className="topbar-dropdown-action">Mark all read</button>
                </div>
                <div className="topbar-notif-list">
                  {NOTIFS.map((n, i) => (
                    <div key={i} className={`topbar-notif-item topbar-notif-${n.type}`}>
                      <div className="topbar-notif-icon">
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{n.icon}</span>
                      </div>
                      <div className="topbar-notif-content">
                        <p>{n.text}</p>
                        <span>{n.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="topbar-dropdown-footer">
                  <button className="topbar-dropdown-action">View all notifications</button>
                </div>
              </div>
            )}
          </div>

          {/* Profile */}
          <div className="topbar-profile-wrap">
            <button
              className="topbar-avatar-btn"
              onClick={() => setShowProfile(p => !p)}
            >
              <div
                className="topbar-avatar"
                style={{ background: user?.role === 'librarian' ? 'var(--primary)' : 'var(--secondary)' }}
              >
                {initials}
              </div>
              {user?.name && (
                <div className="topbar-user-info">
                  <span className="topbar-user-name">{user.name.split(' ')[0]}</span>
                  <span className="topbar-user-role">{user.role === 'librarian' ? 'Librarian' : 'Student'}</span>
                </div>
              )}
              <span className="material-symbols-outlined topbar-chevron">expand_more</span>
            </button>
            {showProfile && (
              <div className="topbar-dropdown topbar-profile-panel">
                <div className="topbar-profile-header">
                  <div
                    className="topbar-avatar topbar-avatar-lg"
                    style={{ background: user?.role === 'librarian' ? 'var(--primary)' : 'var(--secondary)' }}
                  >
                    {initials}
                  </div>
                  <div>
                    <div className="topbar-profile-name">{user?.name || 'User'}</div>
                    <div className="topbar-profile-email">{user?.email || ''}</div>
                  </div>
                </div>
                <div className="topbar-profile-menu">
                  {[
                    { icon: 'person',   label: 'My Profile',    path: 'profile' },
                    { icon: 'settings', label: 'Settings',      path: 'settings' },
                    { icon: 'help',     label: 'Help & Support', path: 'help' },
                  ].map(item => (
                    <button
                      key={item.label}
                      className="topbar-profile-item"
                      onClick={() => {
                        setShowProfile(false);
                        navigate(`/${user?.role || 'student'}/${item.path}`);
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="topbar-profile-footer">
                  <button
                    className="topbar-profile-item topbar-logout-btn"
                    onClick={() => { setShowProfile(false); logout(); navigate('/'); }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Search Results Dropdown ─────────────────────────────────────────── */}
      {showDrop && (
        <div className="topbar-search-drop" ref={dropRef}>
          {searching ? (
            <div className="topbar-drop-loading">
              <span className="material-symbols-outlined topbar-drop-spin">progress_activity</span>
              Searching books…
            </div>
          ) : results.length === 0 ? (
            <div className="topbar-drop-empty">
              <span className="material-symbols-outlined" style={{ fontSize: 36, color: 'var(--border)' }}>search_off</span>
              <div>No books found for "<strong>{query}</strong>"</div>
            </div>
          ) : (
            <>
              <div className="topbar-drop-label">
                {results.length} result{results.length !== 1 ? 's' : ''} for "{query}"
              </div>
              <div className="topbar-drop-list">
                {results.map((book, i) => (
                  <button
                    key={book._id}
                    className={`topbar-drop-item ${activeIdx === i ? 'active' : ''}`}
                    onClick={() => openBook(book)}
                    onMouseEnter={() => setActiveIdx(i)}
                  >
                    <div className="topbar-drop-cover">
                      <span className="material-symbols-outlined filled" style={{ fontSize: 22, color: catColor(book.category) }}>menu_book</span>
                    </div>
                    <div className="topbar-drop-info">
                      <div className="topbar-drop-title">{book.title}</div>
                      <div className="topbar-drop-meta">
                        <span>{book.author}</span>
                        <span className="topbar-drop-dot">·</span>
                        <span style={{ color: catColor(book.category), fontWeight: 600 }}>{book.category}</span>
                      </div>
                    </div>
                    <div className="topbar-drop-right">
                      <span
                        className={`topbar-drop-avail ${(book.availableCopies ?? 0) > 0 ? 'yes' : 'no'}`}
                      >
                        {(book.availableCopies ?? 0) > 0 ? 'Available' : 'Issued'}
                      </span>
                      {book.isbn && (
                        <div className="topbar-drop-isbn">ISBN {book.isbn}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
              <div className="topbar-drop-footer">
                Press <kbd>↑↓</kbd> to navigate · <kbd>Enter</kbd> to select · <kbd>Esc</kbd> to close
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Book Detail Modal ───────────────────────────────────────────────── */}
      {selectedBook && (
        <div className="modal-backdrop" onClick={() => setSelectedBook(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Book Details</h3>
              <button className="modal-close-btn" onClick={() => setSelectedBook(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              {/* Cover */}
              <div style={{ width: '100%', height: 120, borderRadius: 'var(--radius-lg)', background: `linear-gradient(135deg, ${catColor(selectedBook.category)}22, ${catColor(selectedBook.category)}44)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <span className="material-symbols-outlined filled" style={{ fontSize: 56, color: catColor(selectedBook.category) }}>menu_book</span>
              </div>

              {/* Category pill */}
              <div style={{ marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: catColor(selectedBook.category), background: catColor(selectedBook.category) + '22', padding: '3px 12px', borderRadius: 99, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {selectedBook.category}
                </span>
              </div>

              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{selectedBook.title}</div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>by {selectedBook.author}</div>

              {selectedBook.description && (
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 20 }}>{selectedBook.description}</p>
              )}

              {/* Metadata grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                {[
                  { label: 'ISBN',        val: selectedBook.isbn       || '—' },
                  { label: 'Publisher',   val: selectedBook.publisher  || '—' },
                  { label: 'Year',        val: selectedBook.year       || '—' },
                  { label: 'Total Stock', val: selectedBook.stock      ?? '—' },
                  { label: 'Available',   val: `${selectedBook.availableCopies ?? '—'} copies` },
                  { label: 'Status',      val: (selectedBook.availableCopies ?? 0) > 0 ? '✅ Available' : '❌ All Issued' },
                ].map(m => (
                  <div key={m.label} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{m.label}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{String(m.val)}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => setSelectedBook(null)}>Close</button>
              {(selectedBook.availableCopies ?? 0) > 0 && (
                <button className="btn-primary" onClick={() => setSelectedBook(null)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>bookmark_add</span>
                  Request Borrow
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
