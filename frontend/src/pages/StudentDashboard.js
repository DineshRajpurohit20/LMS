import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { getBooks, getMyTransactions, createRequest, getMyRequests } from '../services/api';
import './DashboardLayout.css';

const CATEGORIES = ['All', 'Fiction', 'Non-Fiction', 'Science', 'History', 'Technology', 'Design', 'Computing', 'Arts'];
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const daysUntil = (d) => Math.ceil((new Date(d) - new Date()) / 86400000);

// ─── Book Catalog Page ─────────────────────────────────────────────────────────
function CatalogPage({ wishlist, setWishlist, search, setSearch }) {
  const [books, setBooks]           = useState([]);
  const [category, setCategory]     = useState('All');
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [myRequests, setMyRequests] = useState([]); // pending request bookIds
  const [toast, setToast]           = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchBooks = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search)             params.search   = search;
    if (category !== 'All') params.category = category;
    Promise.all([
      getBooks(params),
      getMyRequests(),
    ])
      .then(([bRes, rRes]) => {
        setBooks(bRes.data || []);
        const pending = (rRes.data || []).filter(r => r.status === 'pending').map(r => r.book?._id || r.book);
        setMyRequests(pending);
      })
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, [search, category]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  const handleBorrowRequest = async (book) => {
    if (requesting) return;
    setRequesting(true);
    try {
      await createRequest({ bookId: book._id });
      setMyRequests(prev => [...prev, book._id]);
      showToast(`Request sent for "${book.title}"! A librarian will process it shortly.`);
      setSelected(null);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to send request.', 'error');
    } finally {
      setRequesting(false);
    }
  };

  const toggleWish = (bookId) =>
    setWishlist(prev => prev.includes(bookId) ? prev.filter(id => id !== bookId) : [...prev, bookId]);

  const statusColor = (b) =>
    b.availableCopies > 0 ? { bg: 'rgba(16,185,129,0.1)', color: '#10B981', label: 'Available' }
                           : { bg: 'rgba(186,26,26,0.1)',  color: '#ba1a1a', label: 'Not Available' };

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">Book Catalog</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Browse and search through our library's complete collection.
        </p>
      </section>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="input-with-icon" style={{ flex: 2, minWidth: 200 }}>
          <span className="material-symbols-outlined input-icon">filter_list</span>
          <input className="input-field" type="text" placeholder="Filter catalog by title or author..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ position: 'relative', minWidth: 140 }}>
          <select className="input-field" value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <span className="material-symbols-outlined" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--outline)' }}>expand_more</span>
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="catalog-grid">
          {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton" style={{ height: 280, borderRadius: 16 }} />)}
        </div>
      ) : books.length === 0 ? (
        <div className="empty-state card" style={{ padding: 64 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: 'var(--outline-variant)' }}>search_off</span>
          <p>No books found matching your search.</p>
          <button className="btn-primary" onClick={() => { setSearch(''); setCategory('All'); }}>Clear Filters</button>
        </div>
      ) : (
        <div className="catalog-grid">
          {books.map(book => {
            const s = statusColor(book);
            const wished = wishlist.includes(book._id);
            return (
              <div key={book._id} className="catalog-card card" onClick={() => setSelected(book)}>
                <div className="catalog-cover">
                  <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline-variant)' }}>menu_book</span>
                  <button
                    className={`catalog-wish-btn${wished ? ' wished' : ''}`}
                    onClick={e => { e.stopPropagation(); toggleWish(book._id); }}
                    title={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <span
                      className={`material-symbols-outlined${wished ? ' filled' : ''}`}
                      style={{
                        fontSize: 26,
                        color: wished ? '#e53935' : 'rgba(255,255,255,0.85)',
                        filter: wished
                          ? 'drop-shadow(0 1px 4px rgba(229,57,53,0.5))'
                          : 'drop-shadow(0 1px 3px rgba(0,0,0,0.4))',
                        transition: 'color 0.2s ease, filter 0.2s ease',
                      }}
                    >
                      favorite
                    </span>
                  </button>
                </div>
                <div className="catalog-info">
                  <span className="catalog-category-badge">{book.category}</span>
                  <div className="catalog-title">{book.title}</div>
                  <div className="catalog-author">{book.author}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                    <span style={{ fontSize: 11, background: s.bg, color: s.color, padding: '3px 8px', borderRadius: 99, fontWeight: 600 }}>
                      {s.label}
                    </span>
                    {book.availableCopies > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--outline)' }}>{book.availableCopies} copies</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Book Detail Modal */}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-card" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Book Details</h3>
              <button className="modal-close-btn" onClick={() => setSelected(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                <div style={{ width: 120, height: 160, background: 'var(--surface-container)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 56, color: 'var(--outline-variant)' }}>menu_book</span>
                </div>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 11, background: 'var(--primary-container)', color: 'var(--primary)', padding: '3px 10px', borderRadius: 99, fontWeight: 600 }}>{selected.category}</span>
                  <h2 style={{ fontSize: 22, fontWeight: 700, margin: '10px 0 4px', color: 'var(--on-surface)' }}>{selected.title}</h2>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: 15, margin: '0 0 12px' }}>by {selected.author}</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 13 }}>
                    {[
                      { label: 'ISBN', val: selected.isbn || '—' },
                      { label: 'Publisher', val: selected.publisher || '—' },
                      { label: 'Year', val: selected.year || '—' },
                      { label: 'Copies Available', val: selected.availableCopies ?? '—' },
                    ].map(m => (
                      <div key={m.label}>
                        <div style={{ color: 'var(--outline)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{m.label}</div>
                        <div style={{ color: 'var(--on-surface)', fontWeight: 500, marginTop: 2 }}>{m.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {selected.description && (
                <p style={{ margin: '16px 0 0', color: 'var(--on-surface-variant)', fontSize: 14, lineHeight: 1.7 }}>{selected.description}</p>
              )}
              <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                <button
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  disabled={(selected.availableCopies ?? 1) < 1 || myRequests.includes(selected._id) || requesting}
                  onClick={() => handleBorrowRequest(selected)}
                >
                  <span className="material-symbols-outlined">
                    {myRequests.includes(selected._id) ? 'schedule' : 'library_add'}
                  </span>
                  {(selected.availableCopies ?? 1) < 1
                    ? 'Unavailable'
                    : myRequests.includes(selected._id)
                    ? 'Request Pending…'
                    : requesting ? 'Sending…' : 'Request to Borrow'}
                </button>
                <button
                  className="btn-secondary"
                  style={{ justifyContent: 'center', padding: '10px 14px' }}
                  onClick={() => toggleWish(selected._id)}
                >
                  <span
                    className={`material-symbols-outlined${wishlist.includes(selected._id) ? ' filled' : ''}`}
                    style={{ color: wishlist.includes(selected._id) ? '#e53935' : undefined }}
                  >
                    favorite
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Catalog toast */}
      {toast && (
        <div className={`toast ${toast.type}`} style={{ position: 'fixed', bottom: 32, right: 32, zIndex: 999 }}>
          <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ─── My Books Page ─────────────────────────────────────────────────────────────
function MyBooksPage() {
  const [txns, setTxns]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyTransactions()
      .then(r => setTxns((r.data || []).filter(t => t.status === 'issued' || t.status === 'overdue')))
      .catch(() => setTxns([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">My Books</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Your currently borrowed books and their due dates.
        </p>
      </section>

      {loading ? (
        <div className="skeleton-list">
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 12 }} />)}
        </div>
      ) : txns.length === 0 ? (
        <div className="empty-state card" style={{ padding: 64 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: 'var(--outline-variant)' }}>menu_book</span>
          <p style={{ fontWeight: 500 }}>You have no books currently borrowed.</p>
          <Link to="/student/catalog" className="btn-primary" style={{ marginTop: 4 }}>Browse Catalog</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {txns.map(t => {
            const days = daysUntil(t.dueDate);
            const isOverdue = days < 0;
            const dueSoon = !isOverdue && days <= 3;
            return (
              <div key={t._id} className="card" style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ width: 52, height: 68, background: 'var(--surface-container)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--primary)', fontSize: 28 }}>menu_book</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--on-surface)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.book?.title}</div>
                  <div style={{ color: 'var(--on-surface-variant)', fontSize: 13, marginTop: 2 }}>{t.book?.author}</div>
                  <div style={{ fontSize: 12, color: 'var(--outline)', marginTop: 4 }}>Issued: {fmtDate(t.issueDate)}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span className={`badge ${isOverdue ? 'overdue' : 'issued'}`} style={{ marginBottom: 6, display: 'inline-flex' }}>
                    {isOverdue ? 'Overdue' : 'Issued'}
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, color: isOverdue ? 'var(--error)' : dueSoon ? '#D97706' : 'var(--on-surface-variant)' }}>
                    {isOverdue ? `${Math.abs(days)} days overdue` : `Due in ${days} day${days !== 1 ? 's' : ''}`}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--outline)', marginTop: 2 }}>{fmtDate(t.dueDate)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── History Page ──────────────────────────────────────────────────────────────
function HistoryPage() {
  const [txns, setTxns]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('all');

  useEffect(() => {
    getMyTransactions()
      .then(r => setTxns(r.data || []))
      .catch(() => setTxns([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? txns : txns.filter(t => t.status === filter);

  const STATUS = {
    issued:   { bg: 'rgba(245,158,11,0.1)',   color: '#D97706', label: 'Issued' },
    returned: { bg: 'rgba(16,185,129,0.1)',   color: '#10B981', label: 'Returned' },
    overdue:  { bg: 'rgba(186,26,26,0.1)',    color: '#ba1a1a', label: 'Overdue' },
  };

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">Borrow History</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Your complete borrowing history.
        </p>
      </section>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 8 }}>
        {[{ key: 'all', label: 'All' }, { key: 'issued', label: 'Active' }, { key: 'returned', label: 'Returned' }, { key: 'overdue', label: 'Overdue' }].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={filter === f.key ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '7px 16px', fontSize: 13 }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="skeleton-list">
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 12 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card" style={{ padding: 48 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 56, color: 'var(--outline-variant)' }}>history</span>
          <p>No {filter === 'all' ? '' : filter} transactions found.</p>
        </div>
      ) : (
        <div className="activity-table-wrap">
          <div style={{ overflowX: 'auto' }}>
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th className="hide-mobile">Author</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th className="hide-mobile">Return Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const s = STATUS[t.status] || STATUS.issued;
                  return (
                    <tr key={t._id}>
                      <td style={{ fontWeight: 600, fontSize: 14 }}>{t.book?.title || '—'}</td>
                      <td className="hide-mobile" style={{ color: 'var(--on-surface-variant)', fontSize: 13 }}>{t.book?.author || '—'}</td>
                      <td style={{ color: 'var(--on-surface-variant)', fontSize: 13 }}>{fmtDate(t.issueDate)}</td>
                      <td style={{ color: t.status === 'overdue' ? 'var(--error)' : 'var(--on-surface-variant)', fontWeight: t.status === 'overdue' ? 600 : 400, fontSize: 13 }}>{fmtDate(t.dueDate)}</td>
                      <td className="hide-mobile" style={{ color: 'var(--on-surface-variant)', fontSize: 13 }}>{fmtDate(t.returnDate)}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: s.bg, color: s.color, padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, display: 'inline-block' }} />
                          {s.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Wishlist Page ─────────────────────────────────────────────────────────────
function WishlistPage({ wishlist, setWishlist }) {
  const [books, setBooks]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wishlist.length === 0) { setLoading(false); return; }
    getBooks()
      .then(r => setBooks((r.data || []).filter(b => wishlist.includes(b._id))))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, [wishlist]);

  const remove = (id) => setWishlist(prev => prev.filter(x => x !== id));

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">Wishlist</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Books you've saved to read later.
        </p>
      </section>

      {loading ? (
        <div className="catalog-grid">
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 200, borderRadius: 16 }} />)}
        </div>
      ) : wishlist.length === 0 ? (
        <div className="empty-state card" style={{ padding: 64 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: 'var(--outline-variant)' }}>favorite_border</span>
          <p style={{ fontWeight: 500 }}>Your wishlist is empty.</p>
          <Link to="/student/catalog" className="btn-primary" style={{ marginTop: 4 }}>Browse Catalog</Link>
        </div>
      ) : (
        <div className="catalog-grid">
          {books.map(book => (
            <div key={book._id} className="catalog-card card">
              <div className="catalog-cover">
                <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline-variant)' }}>menu_book</span>
              </div>
              <div className="catalog-info">
                <span className="catalog-category-badge">{book.category}</span>
                <div className="catalog-title">{book.title}</div>
                <div className="catalog-author">{book.author}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <Link to="/student/catalog" className="btn-primary" style={{ flex: 1, justifyContent: 'center', padding: '8px 12px', fontSize: 12 }}>
                    Borrow
                  </Link>
                  <button
                    className="btn-secondary"
                    style={{ padding: '8px 10px' }}
                    onClick={() => remove(book._id)}
                    title="Remove from wishlist"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--error)' }}>delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main StudentDashboard ─────────────────────────────────────────────────────
export default function StudentDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [txns, setTxns]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lms_wishlist') || '[]'); } catch { return []; }
  });

  // Persist wishlist to localStorage
  useEffect(() => {
    localStorage.setItem('lms_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    getMyTransactions()
      .then(r => setTxns(r.data || []))
      .catch(() => setTxns([]))
      .finally(() => setLoading(false));
  }, []);

  const activeBorrows = txns.filter(t => t.status === 'issued' || t.status === 'overdue');
  const overdue = txns.filter(t => t.status === 'overdue');

  const renderPage = () => {
    const p = location.pathname;
    if (p === '/student/catalog')  return <CatalogPage wishlist={wishlist} setWishlist={setWishlist} search={''} setSearch={() => {}} />;
    if (p === '/student/mybooks')  return <MyBooksPage />;
    if (p === '/student/history')  return <HistoryPage />;
    if (p === '/student/wishlist') return <WishlistPage wishlist={wishlist} setWishlist={setWishlist} />;
    // Dashboard home
    return (
      <div className="dashboard-content fade-in">
        {/* Welcome */}
        <section>
          <h2 className="welcome-title">Hello, {user?.name?.split(' ')[0] || 'Student'} 👋</h2>
          <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
            Here's your reading overview for today.
          </p>
        </section>

        {/* Stats */}
        <section className="stats-grid">
          {[
            { icon: 'book', label: 'Borrowed', value: `${activeBorrows.length} Books`, bg: 'var(--primary-container)', color: 'var(--primary)' },
            { icon: 'schedule', label: 'Overdue', value: `${overdue.length} Item${overdue.length !== 1 ? 's' : ''}`, bg: 'var(--error-container)', color: 'var(--on-error-container)' },
            { icon: 'favorite', label: 'Wishlist', value: `${wishlist.length} Books`, bg: 'var(--surface-container-high)', color: 'var(--on-surface)' },
          ].map(card => (
            <div className="stat-card card fade-in" key={card.label}>
              <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
                <span className="material-symbols-outlined filled">{card.icon}</span>
              </div>
              <div>
                <p className="stat-label">{card.label}</p>
                <p className="stat-value-text">{card.value}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Currently Borrowed */}
        <section>
          <div className="section-title-row">
            <h3 className="section-title">Currently Borrowed</h3>
            <Link to="/student/mybooks" className="link-primary" style={{ fontSize: 12, letterSpacing: '0.05em' }}>View All →</Link>
          </div>
          {loading ? (
            <div className="skeleton-list">
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12 }} />)}
            </div>
          ) : activeBorrows.length === 0 ? (
            <div className="empty-state card">
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline-variant)' }}>menu_book</span>
              <p>No books currently borrowed.</p>
              <Link to="/student/catalog" className="btn-primary">Browse Catalog</Link>
            </div>
          ) : (
            <div className="borrowed-list">
              {activeBorrows.slice(0, 3).map(t => {
                const days = daysUntil(t.dueDate);
                const isOverdue = days < 0;
                return (
                  <div className="borrowed-row card" key={t._id}>
                    <div className="borrowed-book-icon">
                      <span className="material-symbols-outlined filled" style={{ color: 'var(--primary)' }}>menu_book</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="borrowed-title">{t.book?.title || 'Unknown Book'}</div>
                      <div className="borrowed-author">{t.book?.author || ''}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={`badge ${isOverdue ? 'overdue' : 'issued'}`}>{isOverdue ? 'Overdue' : 'Issued'}</span>
                      <div style={{ fontSize: 11, color: isOverdue ? 'var(--error)' : 'var(--on-surface-variant)', marginTop: 4, fontWeight: isOverdue ? 600 : 400 }}>
                        {isOverdue ? `${Math.abs(days)}d overdue` : `Due ${fmtDate(t.dueDate)}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section>
          <h3 className="section-title" style={{ marginBottom: 16 }}>Quick Actions</h3>
          <div className="quick-actions-grid">
            {[
              { icon: 'search',    label: 'Search Catalog',  href: '/student/catalog',  color: 'var(--primary)'   },
              { icon: 'bookmark',  label: 'My Books',         href: '/student/mybooks',  color: 'var(--tertiary)'  },
              { icon: 'history',   label: 'Borrow History',   href: '/student/history',  color: 'var(--secondary)' },
              { icon: 'favorite',  label: 'Wishlist',         href: '/student/wishlist', color: 'var(--error)'     },
            ].map(a => (
              <Link key={a.label} to={a.href} className="quick-action-card card">
                <span className="material-symbols-outlined" style={{ fontSize: 28, color: a.color }}>{a.icon}</span>
                <span className="quick-action-label">{a.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar role="student" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
