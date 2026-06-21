import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats, getTransactions, getUsers, sendReminder } from '../services/api';
import './DashboardLayout.css';

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
// ─── Borrowers Page ────────────────────────────────────────────────────────────
function BorrowersPage() {
  const [users, setUsers]           = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch]         = useState('');
  const [loading, setLoading]       = useState(true);
  const [selectedBorrower, setSelectedBorrower] = useState(null);
  const [toast, setToast]           = useState(null);
  const [sendingReminder, setSendingReminder] = useState(null);
  const [sentReminders, setSentReminders]     = useState({});
  // Reminder modal state
  const [reminderTarget, setReminderTarget]   = useState(null); // user object
  const [reminderMsg, setReminderMsg]         = useState('');
  const [reminderError, setReminderError]     = useState('');

  const fetchUsers = useCallback(() => {
    setLoading(true);
    Promise.all([
      getUsers(search ? { search } : {}),
      getTransactions({ limit: 200 }),
    ]).then(([uRes, tRes]) => {
      setUsers(uRes.data || []);
      setTransactions(tRes.data || []);
    }).catch(() => {
      setUsers([]);
      setTransactions([]);
    }).finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const initials = (name) => name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
  const avatarColors = ['var(--primary-container)', 'var(--secondary-container)', 'var(--tertiary-container)', 'var(--surface-container-high)'];
  const avatarText   = ['var(--primary)', 'var(--on-secondary-container)', 'var(--on-tertiary)', 'var(--on-surface)'];

  const activeBorrowCounts = transactions.reduce((acc, t) => {
    if (['issued', 'overdue'].includes(t.status) && t.borrower?._id) {
      acc[t.borrower._id] = (acc[t.borrower._id] || 0) + 1;
    }
    return acc;
  }, {});

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 5000);
  };

  const openReminderModal = (user) => {
    setReminderTarget(user);
    setReminderMsg('');
    setReminderError('');
  };

  const closeReminderModal = () => {
    setReminderTarget(null);
    setReminderMsg('');
    setReminderError('');
  };

  const handleSendReminder = async () => {
    if (!reminderTarget) return;
    setSendingReminder(reminderTarget._id);
    setReminderError('');
    try {
      await sendReminder(reminderTarget._id, {
        email: reminderTarget.email,
        subject: 'Library Return Reminder',
        message: reminderMsg.trim() || undefined,
      });
      setSentReminders(prev => ({ ...prev, [reminderTarget._id]: true }));
      showToast(`✅ Reminder email sent to ${reminderTarget.email}`);
      closeReminderModal();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send reminder. Please try again.';
      setReminderError(msg);
    } finally {
      setSendingReminder(null);
    }
  };

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">Borrowers</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Registered student accounts and their borrowing activity.
        </p>
      </section>

      {/* Search */}
      <div className="input-with-icon" style={{ maxWidth: 400 }}>
        <span className="material-symbols-outlined input-icon">search</span>
        <input className="input-field" type="text" placeholder="Search by name or email..."
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="skeleton-list">
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 12 }} />)}
        </div>
      ) : users.length === 0 ? (
        <div className="empty-state card" style={{ padding: 64 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: 'var(--outline-variant)' }}>person_search</span>
          <p>No borrowers found.</p>
        </div>
      ) : (
        <div className="activity-table-wrap">
          <div style={{ overflowX: 'auto' }}>
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Borrower</th>
                  <th>Student ID</th>
                  <th className="hide-mobile">Email</th>
                  <th className="hide-tablet">Joined</th>
                  <th>Borrows</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => {
                  const colorIdx = idx % 4;
                  const alreadySent = sentReminders[u._id];
                  return (
                    <tr key={u._id} className="bm-row">
                      <td>
                        <div className="avatar-chip">
                          <div className="avatar-initials" style={{ background: avatarColors[colorIdx], color: avatarText[colorIdx], width: 36, height: 36, fontSize: 13 }}>
                            {initials(u.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>{u.role}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--on-surface-variant)', fontSize: 13, fontFamily: 'monospace' }}>{u.studentId || '—'}</td>
                      <td className="hide-mobile" style={{ color: 'var(--on-surface-variant)', fontSize: 13 }}>{u.email}</td>
                      <td className="hide-tablet" style={{ color: 'var(--on-surface-variant)', fontSize: 13 }}>{fmtDate(u.createdAt)}</td>
                      <td>
                        <span className={`badge ${activeBorrowCounts[u._id] > 0 ? 'issued' : 'returned'}`}>
                          {activeBorrowCounts[u._id] ?? 0} book{(activeBorrowCounts[u._id] ?? 0) !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="bm-row-actions" style={{ opacity: 1 }}>
                          <button className="bm-action-btn" title="View borrowings" onClick={() => setSelectedBorrower(u)}>
                            <span className="material-symbols-outlined">visibility</span>
                          </button>
                          <button
                            className="bm-action-btn"
                            title={alreadySent ? 'Reminder already sent' : 'Send reminder email'}
                            onClick={() => openReminderModal(u)}
                            disabled={sendingReminder === u._id}
                            style={alreadySent ? { color: 'var(--secondary)' } : {}}
                          >
                            <span className="material-symbols-outlined">
                              {alreadySent ? 'mark_email_read' : 'mail'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '12px 24px', borderTop: '1px solid rgba(195,198,215,0.2)', fontSize: 13, color: 'var(--on-surface-variant)' }}>
            {users.length} borrower{users.length !== 1 ? 's' : ''} found
          </div>
        </div>
      )}

      {/* ── View Borrowings Modal ─────────────────────────────────────── */}
      {selectedBorrower && (
        <div className="modal-backdrop" onClick={() => setSelectedBorrower(null)}>
          <div className="modal-card" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'var(--secondary-container)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--secondary)', fontSize: 28 }}>list_alt</span>
                </div>
                <div>
                  <h3>{selectedBorrower.name}'s Borrowings</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{selectedBorrower.email}</p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedBorrower(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {transactions.filter(t => t.borrower?._id === selectedBorrower._id).length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--on-surface-variant)' }}>
                  No borrowings found for this student.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  {transactions
                    .filter(t => t.borrower?._id === selectedBorrower._id)
                    .map(t => (
                      <div key={t._id} style={{ padding: 16, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 700 }}>{t.book?.title || 'Unknown Book'}</div>
                            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{t.book?.author}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>Status</div>
                            <span className={`badge ${t.status === 'overdue' ? 'overdue' : t.status === 'returned' ? 'returned' : 'issued'}`}>
                              {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10, color: 'var(--on-surface-variant)', fontSize: 12 }}>
                          <div>Issue: {fmtDate(t.issueDate)}</div>
                          <div>Due: {fmtDate(t.dueDate)}</div>
                          {t.returnDate && <div>Returned: {fmtDate(t.returnDate)}</div>}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Send Reminder Modal ───────────────────────────────────────── */}
      {reminderTarget && (
        <div className="modal-backdrop" onClick={closeReminderModal}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'rgba(59,130,246,0.12)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: '#3b82f6', fontSize: 28 }}>forward_to_inbox</span>
                </div>
                <div>
                  <h3>Send Reminder</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    To: <strong>{reminderTarget.email}</strong>
                  </p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={closeReminderModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Student info */}
              <div style={{ padding: '12px 16px', background: 'var(--surface-container)', borderRadius: 10, fontSize: 13, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <span><strong>Student:</strong> {reminderTarget.name}</span>
                {reminderTarget.studentId && <span><strong>ID:</strong> {reminderTarget.studentId}</span>}
                <span><strong>Active books:</strong> {activeBorrowCounts[reminderTarget._id] ?? 0}</span>
              </div>

              {/* Custom message field */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--on-surface)', display: 'block', marginBottom: 6 }}>
                  Custom message <span style={{ fontWeight: 400, color: 'var(--on-surface-variant)' }}>(optional)</span>
                </label>
                <textarea
                  value={reminderMsg}
                  onChange={e => setReminderMsg(e.target.value)}
                  placeholder="Leave blank to send the default reminder message about returning books on time..."
                  rows={4}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid rgba(195,198,215,0.4)',
                    background: 'var(--surface-container-lowest)', color: 'var(--on-surface)', fontSize: 14,
                    fontFamily: 'inherit', resize: 'vertical', outline: 'none', boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(195,198,215,0.4)'; }}
                />
              </div>

              {/* Error banner */}
              {reminderError && (
                <div style={{
                  padding: '12px 16px', borderRadius: 10, background: 'rgba(186,26,26,0.08)',
                  border: '1px solid rgba(186,26,26,0.25)', display: 'flex', gap: 10, alignItems: 'flex-start',
                }}>
                  <span className="material-symbols-outlined" style={{ color: '#ba1a1a', fontSize: 20, flexShrink: 0, marginTop: 1 }}>error</span>
                  <span style={{ color: '#ba1a1a', fontSize: 13, lineHeight: 1.5 }}>{reminderError}</span>
                </div>
              )}

              {/* Info note */}
              <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', margin: 0, lineHeight: 1.5 }}>
                📧 The email will include the student's currently borrowed books and their due dates. Make sure email credentials are configured in the server <code>.env</code> file.
              </p>
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px', borderTop: '1px solid rgba(195,198,215,0.2)' }}>
              <button className="btn-secondary" onClick={closeReminderModal} disabled={sendingReminder === reminderTarget._id}>
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleSendReminder}
                disabled={sendingReminder === reminderTarget._id}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                {sendingReminder === reminderTarget._id ? 'Sending…' : 'Send Reminder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ─── Reports Page ──────────────────────────────────────────────────────────────
function ReportsPage() {
  const [stats, setStats]     = useState(null);
  const [txns, setTxns]       = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDashboardStats().catch(() => null),
      getTransactions({ limit: 50 }).catch(() => ({ data: [] })),
    ]).then(([s, t]) => {
      setStats(s?.data || null);
      setTxns(t?.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const catData = txns.reduce((acc, t) => {
    const cat = t.book?.category || 'Unknown';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const catEntries = Object.entries(catData).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCat = catEntries[0]?.[1] || 1;

  const CHART_PTS = [
    { x: 0, y: 80 }, { x: 20, y: 60 }, { x: 40, y: 72 },
    { x: 60, y: 45 }, { x: 80, y: 30 }, { x: 100, y: 18 },
  ];
  const toPath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

  const summaryCards = [
    { label: 'Total Books',      value: stats?.totalBooks      ?? 12, icon: 'library_books', color: 'var(--primary)',   bg: 'var(--primary-container)' },
    { label: 'Total Students',   value: stats?.totalBorrowers  ?? 7,  icon: 'groups',        color: 'var(--secondary)', bg: 'var(--secondary-container)' },
    { label: 'Active Borrows',   value: stats?.activeBorrowings ?? 4, icon: 'swap_horiz',    color: 'var(--tertiary)',  bg: 'var(--tertiary-container)' },
    { label: 'Overdue',          value: stats?.overdueBooks    ?? 2,  icon: 'warning',       color: 'var(--error)',     bg: 'var(--error-container)' },
    { label: 'Issued Today',     value: stats?.booksIssuedToday ?? 3, icon: 'add_circle',    color: '#10B981',          bg: 'rgba(16,185,129,0.1)' },
    { label: 'Returned Today',   value: stats?.booksReturnedToday ?? 1, icon: 'assignment_return', color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
    { label: 'Fines Collected',  value: `₹${(stats?.collectedFines ?? 12.5).toFixed(2)}`, icon: 'payments', color: '#D97706', bg: 'rgba(245,158,11,0.1)' },
  ];

  if (loading) {
    return (
      <div className="dashboard-content fade-in">
        <section><h2 className="welcome-title">Reports & Analytics</h2></section>
        <div className="librarian-stats-grid">
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 110, borderRadius: 16 }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-content fade-in">
      <section>
        <h2 className="welcome-title">Reports & Analytics</h2>
        <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
          Library usage statistics and performance metrics.
        </p>
      </section>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
        {summaryCards.map(s => (
          <div key={s.label} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined filled" style={{ color: s.color, fontSize: 22 }}>{s.icon}</span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--on-surface)', lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)', fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="bento-grid">
        {/* Line Chart */}
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Monthly Borrow Trends</h3>
              <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', margin: '4px 0 0' }}>Books issued over the past 6 months</p>
            </div>
            <span className="badge issued">↑ 12%</span>
          </div>
          <div className="chart-area">
            <div style={{ position: 'absolute', left: -32, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: 10, color: 'var(--outline)' }}>
              {['1.5k','1.0k','0.5k','0'].map(l => <span key={l}>{l}</span>)}
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: -24, display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--outline)' }}>
              {MONTHS.map(m => <span key={m}>{m}</span>)}
            </div>
            <svg width="100%" height="200" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#004ac6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#004ac6" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={toPath(CHART_PTS)} fill="none" stroke="#004ac6" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`${toPath(CHART_PTS)} L 100 100 L 0 100 Z`} fill="url(#chartGrad)" />
              {CHART_PTS.map(p => (
                <circle key={p.x} cx={p.x} cy={p.y} r="2.5" fill="white" stroke="#004ac6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          </div>
        </div>

        {/* Category bar chart */}
        <div className="chart-card">
          <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 16px' }}>Top Categories</h3>
          {catEntries.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 160, color: 'var(--outline)' }}>
              No data available
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
              {catEntries.map(([cat, count], i) => {
                const pct = Math.round((count / maxCat) * 100);
                const colors = ['var(--primary)', 'var(--secondary)', 'var(--tertiary)', '#10B981', '#D97706'];
                return (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13, fontWeight: 500 }}>
                      <span>{cat}</span>
                      <span style={{ color: 'var(--on-surface-variant)' }}>{count}</span>
                    </div>
                    <div style={{ height: 8, background: 'var(--surface-container)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: colors[i % colors.length], borderRadius: 99, transition: 'width 0.8s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Status breakdown */}
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 20px' }}>Transaction Status Breakdown</h3>
        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
          {[
            { label: 'Issued',   count: txns.filter(t => t.status === 'issued').length,   color: '#D97706', bg: 'rgba(245,158,11,0.1)' },
            { label: 'Returned', count: txns.filter(t => t.status === 'returned').length, color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
            { label: 'Overdue',  count: txns.filter(t => t.status === 'overdue').length,  color: '#ba1a1a', bg: 'rgba(186,26,26,0.1)' },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800, color: s.color }}>{s.count}</div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>transactions</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 20 }}>
          <Link to="/librarian/requests" className="btn-secondary" style={{ fontSize: 13, padding: '8px 16px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>open_in_new</span>
            View All Transactions
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard Home ────────────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun'];
const CHART_POINTS = [
  { x: 0, y: 80 }, { x: 20, y: 65 }, { x: 40, y: 70 },
  { x: 60, y: 45 }, { x: 80, y: 35 }, { x: 100, y: 20 },
];
function toPath(pts) { return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '); }

// ─── Main LibrarianDashboard ───────────────────────────────────────────────────
export default function LibrarianDashboard() {
  const { user }  = useAuth();
  const location  = useLocation();
  const [stats, setStats]         = useState(null);
  const [activity, setActivity]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [dashboardSearch, setDashboardSearch] = useState('');

  useEffect(() => {
    Promise.all([
      getDashboardStats().catch(() => null),
      getTransactions({ limit: 5 }).catch(() => ({ data: [] })),
    ]).then(([statsRes, actRes]) => {
      setStats(statsRes?.data || null);
      setActivity(actRes?.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const path = location.pathname;
  if (path === '/librarian/borrowers') return (
    <div className="dashboard-wrapper">
      <Sidebar role="librarian" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <BorrowersPage />
        </main>
      </div>
    </div>
  );
  if (path === '/librarian/reports') return (
    <div className="dashboard-wrapper">
      <Sidebar role="librarian" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar"><ReportsPage /></main>
      </div>
    </div>
  );

  const statCards = [
    { label: 'Total Books',      value: stats?.totalBooks      ?? 12,   trend: '+3 this month',        icon: 'library_books', bg: 'var(--primary-container)',   iconColor: 'var(--primary)',             trendColor: 'var(--secondary)',        blobBg: 'var(--primary-container)' },
    { label: 'Total Borrowers',  value: stats?.totalBorrowers  ?? 7,    trend: '+2 new registrations', icon: 'groups',        bg: 'var(--secondary-container)', iconColor: 'var(--on-secondary-container)', trendColor: 'var(--secondary)',       blobBg: 'var(--secondary-container)' },
    { label: 'Active Borrowings',value: stats?.activeBorrowings ?? 4,   trend: 'Stable capacity',      icon: 'swap_horiz',    bg: 'var(--tertiary-container)',  iconColor: 'var(--on-tertiary)',         trendColor: 'var(--on-surface-variant)',blobBg: 'var(--tertiary-container)' },
    { label: 'Overdue Books',    value: stats?.overdueBooks    ?? 2,    trend: '+1 since yesterday',   icon: 'warning',       bg: 'var(--error-container)',     iconColor: 'var(--on-error-container)', trendColor: 'var(--error)',            blobBg: 'var(--error-container)', isError: true },
  ];

  const STATUS_CONFIG = {
    issued:   { bg: 'rgba(245,158,11,0.1)', color: '#D97706', label: 'Issued' },
    returned: { bg: 'rgba(16,185,129,0.1)', color: '#10B981', label: 'Returned' },
    overdue:  { bg: 'rgba(186,26,26,0.1)', color: '#ba1a1a', label: 'Overdue' },
  };

  const sampleActivity = [
    { _id: 's1', book: { title: 'The Structure of Scientific Revolutions' }, borrower: { name: 'Jane Doe', studentId: 'S-4092' }, status: 'issued', issueDate: '2026-06-08' },
    { _id: 's2', book: { title: 'Design of Everyday Things' }, borrower: { name: 'Alan Smith', studentId: 'F-1102' }, status: 'returned', issueDate: '2026-06-05' },
    { _id: 's3', book: { title: 'Introduction to Algorithms' }, borrower: { name: 'Maria Khan', studentId: 'S-2201' }, status: 'overdue', issueDate: '2026-05-20' },
  ];
  const allActivity = activity.length > 0 ? activity : sampleActivity;
  const displayActivity = dashboardSearch
    ? allActivity.filter(t => {
        const q = dashboardSearch.toLowerCase();
        return t.book?.title?.toLowerCase().includes(q) || t.borrower?.name?.toLowerCase().includes(q);
      })
    : allActivity;

  return (
    <div className="dashboard-wrapper">
      <Sidebar role="librarian" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <div className="dashboard-content fade-in">

            <section>
              <h1 className="welcome-title">Dashboard Overview</h1>
              <p style={{ color: 'var(--on-surface-variant)', marginTop: 4, fontSize: 16 }}>
                Welcome back, {user?.name?.split(' ')[0] || 'Admin'}. Here is the current status of the library.
              </p>
            </section>

            {/* Quick nav cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
              {[
                { icon: 'menu_book', label: 'Manage Books', to: '/librarian/books', color: 'var(--primary)' },
                { icon: 'swap_horiz', label: 'Issue & Return', to: '/librarian/requests', color: '#D97706' },
                { icon: 'group', label: 'Borrowers', to: '/librarian/borrowers', color: 'var(--secondary)' },
                { icon: 'analytics', label: 'Reports', to: '/librarian/reports', color: 'var(--tertiary)' },
              ].map(q => (
                <Link key={q.label} to={q.to} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', transition: 'box-shadow 0.2s, transform 0.2s', cursor: 'pointer' }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-2)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 28, color: q.color }}>{q.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--on-surface)' }}>{q.label}</span>
                </Link>
              ))}
            </div>

            {/* Stats grid */}
            <section className="librarian-stats-grid">
              {statCards.map(s => (
                <div className="librarian-stat-card card" key={s.label}>
                  <div className="blob-bg" style={{ background: s.blobBg }} />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <p className="stat-label">{s.label}</p>
                      <div className="stat-icon-badge" style={{ background: s.bg, color: s.iconColor }}>
                        <span className="material-symbols-outlined filled">{s.icon}</span>
                      </div>
                    </div>
                    <div className={`librarian-stat-number${s.isError ? ' error' : ''}`}>{s.value}</div>
                    <div className="librarian-stat-trend" style={{ color: s.trendColor }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>trending_up</span>
                      <span style={{ fontSize: 12 }}>{s.trend}</span>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Charts row */}
            <section className="bento-grid">
              <div className="chart-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Monthly Borrow Trends</h3>
                  <button className="btn-ghost" style={{ padding: '6px 8px' }}>
                    <span className="material-symbols-outlined">more_vert</span>
                  </button>
                </div>
                <div className="chart-area">
                  <div style={{ position: 'absolute', left: -32, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: 10, color: 'var(--outline)' }}>
                    {['1.5k','1.0k','0.5k','0'].map(l => <span key={l}>{l}</span>)}
                  </div>
                  <div style={{ position: 'absolute', left: 0, right: 0, bottom: -24, display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--outline)' }}>
                    {MONTHS.map(m => <span key={m}>{m}</span>)}
                  </div>
                  <svg width="100%" height="200" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#004ac6" />
                        <stop offset="100%" stopColor="#004ac6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={toPath(CHART_POINTS)} fill="none" stroke="#004ac6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    <path d={`${toPath(CHART_POINTS)} L 100 100 L 0 100 Z`} fill="url(#chartGrad)" opacity="0.15" />
                    {CHART_POINTS.map(p => (
                      <circle key={p.x} cx={p.x} cy={p.y} r="2" fill="#004ac6" />
                    ))}
                  </svg>
                </div>
              </div>

              <div className="chart-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 4px', alignSelf: 'flex-start' }}>Category Distribution</h3>
                <div className="donut-wrap">
                  <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'conic-gradient(#004ac6 0% 45%, #006c49 45% 75%, #585be6 75% 90%, #dbe1ff 90% 100%)' }} />
                  <div className="donut-inner">
                    <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--on-surface)' }}>100%</span>
                    <span style={{ fontSize: 10, color: 'var(--outline)' }}>Total</span>
                  </div>
                </div>
                <div className="donut-legend">
                  {[
                    { color: '#004ac6', label: 'Sciences',   pct: '45%' },
                    { color: '#006c49', label: 'Humanities', pct: '30%' },
                    { color: '#585be6', label: 'Technology', pct: '15%' },
                    { color: '#dbe1ff', label: 'Fiction',    pct: '10%' },
                  ].map(d => (
                    <div className="legend-row" key={d.label}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="legend-dot" style={{ background: d.color }} />
                        <span>{d.label}</span>
                      </div>
                      <span style={{ fontWeight: 700, color: 'var(--on-surface)' }}>{d.pct}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Recent Activity */}
            <section>
              <div className="activity-table-wrap" style={{ background: 'var(--surface-container-lowest)' }}>
                <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderBottom: '1px solid rgba(195,198,215,0.2)', background: 'var(--surface-bright)' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Recent Activity</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="input-with-icon" style={{ minWidth: 200 }}>
                      <span className="material-symbols-outlined input-icon">search</span>
                      <input
                        className="input-field"
                        type="text"
                        placeholder="Search activity…"
                        value={dashboardSearch}
                        onChange={e => setDashboardSearch(e.target.value)}
                        style={{ padding: '7px 12px 7px 36px', fontSize: 13 }}
                      />
                    </div>
                    <Link to="/librarian/requests" className="link-primary" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                      View All <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_forward</span>
                    </Link>
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="activity-table">
                    <thead>
                      <tr>
                        {['Book Name','Borrower','Status','Date','Action'].map(h => (
                          <th key={h} style={h === 'Action' ? { textAlign: 'right' } : {}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--on-surface-variant)' }}>Loading…</td></tr>
                      ) : displayActivity.map(t => {
                        const s = STATUS_CONFIG[t.status] || STATUS_CONFIG.issued;
                        const initials = t.borrower?.name ? t.borrower.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
                        return (
                          <tr key={t._id}>
                            <td style={{ fontWeight: 500 }}>{t.book?.title || '—'}</td>
                            <td>
                              <div className="avatar-chip">
                                <div className="avatar-initials" style={{ background: 'var(--primary-container)', color: 'var(--primary)' }}>{initials}</div>
                                {t.borrower?.name}
                              </div>
                            </td>
                            <td>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: s.bg, color: s.color, padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, display: 'inline-block' }} />{s.label}
                              </span>
                            </td>
                            <td style={{ color: 'var(--on-surface-variant)' }}>{fmtDate(t.issueDate)}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button className="row-action" style={{ opacity: 1 }}>
                                <span className="material-symbols-outlined">edit</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

          </div>
        </main>
      </div>

      {/* FABs */}
      <div style={{ position: 'fixed', bottom: 32, right: 32, display: 'flex', flexDirection: 'column', gap: 16, zIndex: 50 }}>
        <Link to="/librarian/requests" className="fab" title="Issue Book" style={{ background: 'var(--surface-container-lowest)', color: 'var(--primary)', border: '1px solid rgba(195,198,215,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
          <span className="material-symbols-outlined">assignment_return</span>
        </Link>
        <Link to="/librarian/books" className="fab" title="Add Book" style={{ background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
          <span className="material-symbols-outlined filled">add</span>
        </Link>
      </div>
    </div>
  );
}
