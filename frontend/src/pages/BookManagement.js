import React, { useState, useCallback, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { getBooks, createBook, updateBook, deleteBook } from '../services/api';
import './BookManagement.css';
import './DashboardLayout.css';

const CATEGORIES = ['All', 'Fiction', 'Non-Fiction', 'Science', 'History', 'Technology', 'Design', 'Computing', 'Arts', 'Philosophy', 'Mathematics', 'Literature'];
const STATUS_OPTIONS = ['All', 'available', 'issued'];

const BOOK_COLORS = {
  Fiction: '#D97706', Science: '#2563EB', Technology: '#0891B2',
  History: '#7C3AED', Design: '#DB2777', Arts: '#059669',
  Computing: '#DC2626', Philosophy: '#9333EA', Mathematics: '#16A34A',
  Literature: '#EA580C', 'Non-Fiction': '#0F766E', default: '#64748B'
};

function getCategoryColor(cat) { return BOOK_COLORS[cat] || BOOK_COLORS.default; }

const EMPTY_BOOK = { title: '', author: '', category: 'Fiction', isbn: '', publisher: '', year: '', stock: 1, availableCopies: 1, description: '' };

function FormField({ label, children, required }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && <span style={{ color: 'var(--error)' }}> *</span>}</label>
      {children}
    </div>
  );
}

export default function BookManagement() {
  const { user } = useAuth();
  const [books, setBooks]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [catFilter, setCatFilter]   = useState('All');
  const [statusFilter, setStatus]   = useState('All');
  const [sortBy, setSortBy]     = useState('title');
  const [page, setPage]         = useState(1);
  const PER_PAGE = 8;

  // Modals
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete'
  const [selectedBook, setSelectedBook] = useState(null);
  const [form, setForm]         = useState(EMPTY_BOOK);
  const [saving, setSaving]     = useState(false);
  const [toast, setToast]       = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchBooks = useCallback(() => {
    setLoading(true);
    getBooks()
      .then(r => setBooks(r.data || []))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  // Filtered + sorted
  const filtered = books
    .filter(b => {
      const q = search.toLowerCase();
      const matchSearch = !q || b.title?.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q) || b.isbn?.includes(q);
      const matchCat = catFilter === 'All' || b.category === catFilter;
      const matchStatus = statusFilter === 'All' || (statusFilter === 'available' ? b.availableCopies > 0 : b.availableCopies <= 0);
      return matchSearch && matchCat && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'title')  return (a.title || '').localeCompare(b.title || '');
      if (sortBy === 'author') return (a.author || '').localeCompare(b.author || '');
      if (sortBy === 'stock')  return (b.stock || 0) - (a.stock || 0);
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // Stats
  const totalBooks = books.length;
  const availableBooks = books.filter(b => b.availableCopies > 0).length;
  const issuedBooks = books.filter(b => b.availableCopies <= 0).length;
  const categories = [...new Set(books.map(b => b.category).filter(Boolean))].length;

  const openAdd = () => { setForm(EMPTY_BOOK); setModalMode('add'); };
  const openEdit = (book, e) => { e?.stopPropagation(); setForm({ ...book }); setSelectedBook(book); setModalMode('edit'); };
  const openView = (book) => { setSelectedBook(book); setModalMode('view'); };
  const openDelete = (book, e) => { e?.stopPropagation(); setSelectedBook(book); setModalMode('delete'); };
  const closeModal = () => { setModalMode(null); setSelectedBook(null); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalMode === 'add') {
        const r = await createBook(form);
        setBooks(prev => [r.data, ...prev]);
        showToast(`"${form.title}" added successfully!`);
      } else {
        const r = await updateBook(selectedBook._id, form);
        setBooks(prev => prev.map(b => b._id === selectedBook._id ? { ...b, ...r.data } : b));
        showToast(`"${form.title}" updated!`);
      }
      closeModal();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Something went wrong. Try again.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteBook(selectedBook._id);
      setBooks(prev => prev.filter(b => b._id !== selectedBook._id));
      showToast(`"${selectedBook.title}" deleted.`, 'warning');
      closeModal();
    } catch {
      showToast('Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar role="librarian" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <div className="bm-page fade-in">

            {/* ── Page Header ── */}
            <div className="bm-header">
              <div className="bm-header-left">
                <h1>Book Management</h1>
                <p>Manage your library's complete catalog — add, edit, and track all books.</p>
              </div>
              <div className="bm-header-actions">
                <button className="btn-ghost" title="Export">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
                  Export
                </button>
                <button className="btn-ghost" title="Import">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>upload</span>
                  Import
                </button>
                <button className="btn-primary" onClick={openAdd}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
                  Add Book
                </button>
              </div>
            </div>

            {/* ── Stat Cards ── */}
            <div className="bm-stats-row">
              {[
                { icon: 'library_books', label: 'Total Books',  value: totalBooks,     bg: 'var(--primary-container)',  color: 'var(--primary)' },
                { icon: 'check_circle',  label: 'Available',    value: availableBooks, bg: 'var(--secondary-container)',color: 'var(--secondary)' },
                { icon: 'hourglass_top', label: 'Issued',       value: issuedBooks,    bg: 'var(--warning-light)',      color: 'var(--warning)' },
                { icon: 'category',      label: 'Categories',   value: categories,     bg: 'var(--accent-light)',       color: 'var(--accent)' },
              ].map(s => (
                <div key={s.label} className="bm-stat-card card">
                  <div className="bm-stat-icon" style={{ background: s.bg }}>
                    <span className="material-symbols-outlined filled" style={{ color: s.color }}>{s.icon}</span>
                  </div>
                  <div className="bm-stat-num">{loading ? '—' : s.value}</div>
                  <div className="bm-stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* ── Toolbar ── */}
            <div className="bm-toolbar">
              <div className="bm-search-wrap input-with-icon">
                <span className="material-symbols-outlined input-icon">search</span>
                <input
                  className="input-field"
                  type="text"
                  placeholder="Filter by title, author, ISBN..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
              <div className="bm-filters">
                <select className="bm-filter-select" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1); }}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <select className="bm-filter-select" value={statusFilter} onChange={e => { setStatus(e.target.value); setPage(1); }}>
                  {STATUS_OPTIONS.map(s => <option key={s}>{s === 'All' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
                <select className="bm-filter-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                  <option value="title">Sort: Title</option>
                  <option value="author">Sort: Author</option>
                  <option value="stock">Sort: Stock</option>
                </select>
              </div>
            </div>

            {/* ── Table ── */}
            <div className="bm-table-wrap">
              <div className="bm-table-header">
                <h3>Book Catalog</h3>
                <span className="bm-table-meta">{loading ? 'Loading…' : `${filtered.length} book${filtered.length !== 1 ? 's' : ''} found`}</span>
              </div>

              <div className="bm-table-scroll">
                <table className="bm-table">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th className="sortable hide-mobile" onClick={() => setSortBy('author')}>Author {sortBy === 'author' && '↑'}</th>
                      <th className="hide-tablet">Category</th>
                      <th className="hide-mobile">ISBN</th>
                      <th>Available</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          {[1,2,3,4,5,6].map(j => (
                            <td key={j}><div className="skeleton" style={{ height: 20, width: j === 1 ? 180 : 80 }} /></td>
                          ))}
                        </tr>
                      ))
                    ) : paginated.length === 0 ? (
                      <tr><td colSpan={6}>
                        <div className="bm-empty">
                          <span className="material-symbols-outlined bm-empty-icon">search_off</span>
                          <div className="bm-empty-title">No books found</div>
                          <div className="bm-empty-sub">Try adjusting your search or filters</div>
                          <button className="btn-primary" onClick={() => { setSearch(''); setCatFilter('All'); setStatus('All'); }}>Clear Filters</button>
                        </div>
                      </td></tr>
                    ) : (
                      paginated.map(book => {
                        const catColor = getCategoryColor(book.category);
                        const avail = book.availableCopies ?? 0;
                        return (
                          <tr key={book._id} onClick={() => openView(book)}>
                            <td>
                              <div className="bm-book-name-cell">
                                <div className="bm-book-thumb-placeholder">
                                  <span className="material-symbols-outlined filled">menu_book</span>
                                </div>
                                <div>
                                  <div className="bm-book-name">{book.title}</div>
                                  <div className="bm-book-isbn">ISBN: {book.isbn || '—'}</div>
                                </div>
                              </div>
                            </td>
                            <td className="hide-mobile" style={{ color: 'var(--text-secondary)' }}>{book.author}</td>
                            <td className="hide-tablet">
                              <span style={{ fontSize: 12, fontWeight: 700, color: catColor, background: catColor + '18', padding: '3px 10px', borderRadius: 99 }}>
                                {book.category}
                              </span>
                            </td>
                            <td className="hide-mobile" style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 12 }}>{book.isbn || '—'}</td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span className={`badge ${avail > 0 ? 'available' : 'overdue'}`}>{avail > 0 ? 'Available' : 'Issued'}</span>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{avail} / {book.stock ?? '—'}</span>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="bm-row-actions" onClick={e => e.stopPropagation()}>
                                <button className="bm-action-btn" title="View" onClick={() => openView(book)}>
                                  <span className="material-symbols-outlined">visibility</span>
                                </button>
                                <button className="bm-action-btn" title="Edit" onClick={e => openEdit(book, e)}>
                                  <span className="material-symbols-outlined">edit</span>
                                </button>
                                <button className="bm-action-btn danger" title="Delete" onClick={e => openDelete(book, e)}>
                                  <span className="material-symbols-outlined">delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {!loading && filtered.length > PER_PAGE && (
                <div className="bm-pagination">
                  <span className="bm-pagination-info">
                    Showing {Math.min((page-1)*PER_PAGE+1, filtered.length)}–{Math.min(page*PER_PAGE, filtered.length)} of {filtered.length}
                  </span>
                  <div className="bm-pagination-btns">
                    <button className="bm-page-btn nav" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chevron_left</span>
                    </button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                      <button key={p} className={`bm-page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                    ))}
                    <button className="bm-page-btn nav" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chevron_right</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </main>
      </div>

      {/* ── ADD / EDIT MODAL ── */}
      {(modalMode === 'add' || modalMode === 'edit') && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modalMode === 'add' ? 'Add New Book' : 'Edit Book'}</h3>
              <button className="modal-close-btn" onClick={closeModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="modal-body">
                <div className="bm-form-grid">
                  <div className="bm-form-full">
                    <FormField label="Book Title" required>
                      <input className="input-field" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Atomic Habits" />
                    </FormField>
                  </div>
                  <FormField label="Author" required>
                    <input className="input-field" required value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} placeholder="Author name" />
                  </FormField>
                  <FormField label="Category">
                    <select className="input-field" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
                    </select>
                  </FormField>
                  <FormField label="ISBN">
                    <input className="input-field" value={form.isbn} onChange={e => setForm(f => ({ ...f, isbn: e.target.value }))} placeholder="978-XXXXXXXXX" />
                  </FormField>
                  <FormField label="Publisher">
                    <input className="input-field" value={form.publisher} onChange={e => setForm(f => ({ ...f, publisher: e.target.value }))} placeholder="Publisher name" />
                  </FormField>
                  <FormField label="Year">
                    <input className="input-field" type="number" min="1900" max="2099" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))} placeholder="e.g. 2023" />
                  </FormField>
                  <FormField label="Total Copies">
                    <input
                      className="input-field"
                      type="number"
                      min="1"
                      step="1"
                      value={form.stock}
                      placeholder="e.g. 5"
                      onChange={e => {
                        const val = e.target.value;
                        setForm(f => ({
                          ...f,
                          stock: val,                          // keep raw string while typing
                          availableCopies: val === '' ? '' : parseInt(val) || 1,
                        }));
                      }}
                      onBlur={e => {
                        // On blur, clamp to at least 1 if empty or invalid
                        const val = parseInt(e.target.value);
                        const clamped = isNaN(val) || val < 1 ? 1 : val;
                        setForm(f => ({ ...f, stock: clamped, availableCopies: clamped }));
                      }}
                    />
                  </FormField>
                  <div className="bm-form-full">
                    <FormField label="Description">
                      <textarea className="input-field" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description of the book..." style={{ resize: 'vertical' }} />
                    </FormField>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (
                    <><span className="material-symbols-outlined" style={{ fontSize: 16, animation: 'spin 1s linear infinite' }}>progress_activity</span> Saving…</>
                  ) : (
                    <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>save</span> {modalMode === 'add' ? 'Add Book' : 'Save Changes'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW MODAL ── */}
      {modalMode === 'view' && selectedBook && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Book Details</h3>
              <button className="modal-close-btn" onClick={closeModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="bm-detail-cover">
                <span className="material-symbols-outlined filled">menu_book</span>
              </div>
              <div style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: getCategoryColor(selectedBook.category), background: getCategoryColor(selectedBook.category) + '18', padding: '3px 10px', borderRadius: 99, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{selectedBook.category}</span>
              </div>
              <div className="bm-detail-title">{selectedBook.title}</div>
              <div className="bm-detail-author">by {selectedBook.author}</div>
              {selectedBook.description && <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 20 }}>{selectedBook.description}</p>}
              <div className="bm-detail-grid">
                {[
                  { label: 'ISBN',      val: selectedBook.isbn || '—' },
                  { label: 'Publisher', val: selectedBook.publisher || '—' },
                  { label: 'Year',      val: selectedBook.year || '—' },
                  { label: 'Total Copies', val: selectedBook.stock ?? '—' },
                  { label: 'Available', val: `${selectedBook.availableCopies ?? '—'} copies` },
                  { label: 'Status',    val: (selectedBook.availableCopies ?? 0) > 0 ? 'Available' : 'All Issued' },
                ].map(m => (
                  <div key={m.label} className="bm-detail-field">
                    <label>{m.label}</label>
                    <p>{m.val}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={e => openEdit(selectedBook, e)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span> Edit
                </button>
                <button className="btn-danger" onClick={e => openDelete(selectedBook, e)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRM MODAL ── */}
      {modalMode === 'delete' && selectedBook && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delete Book</h3>
              <button className="modal-close-btn" onClick={closeModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--error-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <span className="material-symbols-outlined filled" style={{ fontSize: 32, color: 'var(--error)' }}>delete_forever</span>
                </div>
                <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>Delete "{selectedBook.title}"?</p>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>This action cannot be undone. All associated data will be permanently removed.</p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn-danger" style={{ background: 'var(--error)', color: 'white' }} onClick={handleDelete} disabled={saving}>
                {saving ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>
            {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'warning'}
          </span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
