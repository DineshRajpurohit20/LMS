import React, { useEffect, useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import SearchableSelect from '../components/SearchableSelect';
import { useAuth } from '../context/AuthContext';
import { getTransactions, issueBook, returnBook, getBooks, getUsers, getRequests, approveRequest, rejectRequest } from '../services/api';
import '../components/SearchableSelect.css';
import './IssueReturn.css';
import './DashboardLayout.css';

const FINE_DEFAULTS = {
  perDay: 2,
  grace: 1,
  max: 200,
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const daysOverdue = (dueDate, referenceDate = new Date()) => {
  if (!dueDate) return 0;
  const diff = Math.ceil((new Date(referenceDate) - new Date(dueDate)) / 86400000);
  return diff > 0 ? diff : 0;
};

function getStorageKey(userId) {
  return `lms_settings_${userId || 'guest'}`;
}

function loadAllSettings(userId) {
  try {
    return JSON.parse(localStorage.getItem(getStorageKey(userId)) || '{}');
  } catch {
    return {};
  }
}

function getSaved(all, key, defaultVal) {
  return key in all ? all[key] : defaultVal;
}

function loadFineSettings(userId) {
  const all = loadAllSettings(userId);
  return {
    finePerDay: getSaved(all, 'fine_perDay', FINE_DEFAULTS.perDay),
    fineGrace: getSaved(all, 'fine_grace', FINE_DEFAULTS.grace),
    fineMax: getSaved(all, 'fine_max', FINE_DEFAULTS.max),
  };
}

function calculateFineAmount(dueDate, effectiveDate, config) {
  if (!dueDate) return 0;
  const overdueDays = daysOverdue(dueDate, effectiveDate);
  const chargeableDays = Math.max(0, overdueDays - config.fineGrace);
  return Math.min(config.fineMax, chargeableDays * config.finePerDay);
}

function calcFineTxn(txn, config) {
  if (!txn?.dueDate) return 0;
  if (txn.status === 'returned' && txn.returnDate) {
    return calculateFineAmount(txn.dueDate, txn.returnDate, config);
  }
  return calculateFineAmount(txn.dueDate, new Date(), config);
}

const STATUS_CFG = {
  issued:   { label: 'Issued',   bg: 'var(--status-issued-bg)',    color: 'var(--status-issued-text)' },
  returned: { label: 'Returned', bg: 'var(--surface-3)',           color: 'var(--text-muted)' },
  overdue:  { label: 'Overdue',  bg: 'var(--status-overdue-bg)',   color: 'var(--status-overdue-text)' },
};

function StatusPill({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.issued;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: cfg.bg, color: cfg.color, padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color, display: 'inline-block' }} />
      {cfg.label}
    </span>
  );
}

function AvatarChip({ name, sub }) {
  const initials = name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--primary-container)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>{initials}</div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{name || '—'}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sub}</div>}
      </div>
    </div>
  );
}

export default function IssueReturn() {
  const { user } = useAuth();
  const userId = user?._id || user?.email || 'guest';
  const fineConfig = loadFineSettings(userId);
  const [txns, setTxns]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('all');
  const [search, setSearch]       = useState('');
  const [modal, setModal]         = useState(null); // 'issue' | 'return' | 'fine'
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [books, setBooks]         = useState([]);
  const [users, setUsers]         = useState([]);
  const [issueForm, setIssueForm] = useState({ bookId: '', userId: '', dueDate: '' });
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState(null);

  // Fine calculator state
  const [fineForm, setFineForm] = useState({ issueDate: '', dueDate: '', returnDate: '' });
  const [fineResult, setFineResult] = useState(null);

  // Borrow requests
  const [requests, setRequests]     = useState([]);
  const [activeTab, setActiveTab]   = useState('transactions'); // 'transactions' | 'requests'
  const [reqModal, setReqModal]     = useState(null); // { type: 'approve'|'reject', req }
  const [rejectNote, setRejectNote] = useState('');
  const [approveDue, setApproveDue] = useState('');

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      getTransactions({ limit: 100 }).catch(() => ({ data: [] })),
      getBooks().catch(() => ({ data: [] })),
      getUsers().catch(() => ({ data: [] })),
      getRequests().catch(() => ({ data: [] })),
    ]).then(([tRes, bRes, uRes, rRes]) => {
      setTxns(tRes.data || []);
      setBooks(bRes.data || []);
      setUsers(uRes.data || []);
      setRequests(rRes.data || []);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Filtered transactions
  const filtered = txns.filter(t => {
    const q = search.toLowerCase();
    const matchSearch = !q || t.book?.title?.toLowerCase().includes(q) || t.borrower?.name?.toLowerCase().includes(q);
    const matchFilter = filter === 'all' || t.status === filter;
    return matchSearch && matchFilter;
  });

  // Stats
  const issuedToday = txns.filter(t => {
    const today = new Date().toDateString();
    return t.status === 'issued' && new Date(t.issueDate).toDateString() === today;
  }).length;
  const returnedToday = txns.filter(t => t.status === 'returned' && t.returnDate && new Date(t.returnDate).toDateString() === new Date().toDateString()).length;
  const pending  = txns.filter(t => t.status === 'issued').length;
  const overdue  = txns.filter(t => t.status === 'overdue').length;
  const totalFines = txns.reduce((sum, t) => sum + calcFineTxn(t, fineConfig), 0);

  const handleIssue = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await issueBook(issueForm);
      const book = books.find(b => b._id === issueForm.bookId);
      const user_ = users.find(u => u._id === issueForm.userId);
      setTxns(prev => [{ ...r.data, book, borrower: user_ }, ...prev]);
      showToast('Book issued successfully!');
      setModal(null);
      setIssueForm({ bookId: '', userId: '', dueDate: '' });
    } catch { showToast('Failed to issue book.', 'error'); }
    finally { setSaving(false); }
  };

  const handleReturn = async () => {
    if (!selectedTxn) return;
    setSaving(true);
    try {
      await returnBook(selectedTxn._id);
      setTxns(prev => prev.map(t => t._id === selectedTxn._id ? { ...t, status: 'returned', returnDate: new Date().toISOString() } : t));
      showToast('Book returned successfully!', 'success');
      setModal(null); setSelectedTxn(null);
    } catch { showToast('Return failed.', 'error'); }
    finally { setSaving(false); }
  };

  const calcFineResult = () => {
    if (!fineForm.dueDate || !fineForm.returnDate) return;
    const amount = calculateFineAmount(fineForm.dueDate, fineForm.returnDate, fineConfig);
    const days   = Math.max(0, Math.ceil((new Date(fineForm.returnDate) - new Date(fineForm.dueDate)) / 86400000));
    setFineResult({ days, amount });
  };

  const handleApproveRequest = async () => {
    if (!reqModal?.req) return;
    setSaving(true);
    try {
      const due = approveDue || (() => { const d = new Date(); d.setDate(d.getDate()+14); return d.toISOString().split('T')[0]; })();
      await approveRequest(reqModal.req._id, { dueDate: due });
      setRequests(prev => prev.map(r => r._id === reqModal.req._id ? { ...r, status: 'approved' } : r));
      // Refresh transactions to show new issue
      getTransactions({ limit: 100 }).then(r => setTxns(r.data || []));
      getBooks().then(r => setBooks(r.data || []));
      showToast(`Approved! "${reqModal.req.book?.title}" issued to ${reqModal.req.student?.name}.`);
      setReqModal(null); setApproveDue('');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Approval failed.', 'error');
    } finally { setSaving(false); }
  };

  const handleRejectRequest = async () => {
    if (!reqModal?.req) return;
    setSaving(true);
    try {
      await rejectRequest(reqModal.req._id, { rejectedNote: rejectNote });
      setRequests(prev => prev.map(r => r._id === reqModal.req._id ? { ...r, status: 'rejected' } : r));
      showToast(`Request rejected.`, 'warning');
      setReqModal(null); setRejectNote('');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Rejection failed.', 'error');
    } finally { setSaving(false); }
  };

  const TIMELINE = [
    { icon: 'library_add', color: 'var(--primary)', bg: 'var(--primary-container)', title: 'Book Issued', meta: '"Atomic Habits" → Sarah Johnson', time: '2h ago' },
    { icon: 'assignment_return', color: 'var(--secondary)', bg: 'var(--secondary-container)', title: 'Book Returned', meta: '"Clean Code" returned by Alan Smith', time: '4h ago' },
    { icon: 'warning', color: 'var(--warning)', bg: 'var(--warning-light)', title: 'Overdue Alert', meta: '"Sapiens" overdue for Maria Khan (3 days)', time: '6h ago' },
    { icon: 'payments', color: 'var(--error)', bg: 'var(--error-light)', title: 'Fine Collected', meta: '₹14 collected from Bob Johnson', time: '1d ago' },
    { icon: 'new_releases', color: 'var(--accent)', bg: 'var(--accent-light)', title: 'New Addition', meta: '"The Republic" added to catalog', time: '2d ago' },
  ];

  const defaultDueDate = () => {
    const d = new Date(); d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar role="librarian" />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <div className="ir-page fade-in">

            {/* ── Header ── */}
            <div className="ir-header">
              <div>
                <h1>Issue & Return</h1>
                <p>Manage book lending, returns, fines, and transaction history.</p>
              </div>
              <div className="ir-header-actions">
                <button className="btn-ghost" onClick={() => setModal('fine')}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>calculate</span>
                  Fine Calculator
                </button>
                <button className="btn-success" onClick={() => { setModal('issue'); setIssueForm({ bookId: '', userId: '', dueDate: defaultDueDate() }); }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>library_add</span>
                  Issue Book
                </button>
              </div>
            </div>

            {/* ── Stat Cards ── */}
            <div className="ir-stats-row">
              {[
                { icon: 'library_add',       label: 'Issued Today',    value: issuedToday,  trend: 'New today',       bg: 'var(--primary-container)',   color: 'var(--primary)' },
                { icon: 'assignment_return', label: 'Returned Today',  value: returnedToday,trend: 'Returned today',  bg: 'var(--secondary-container)', color: 'var(--secondary)' },
                { icon: 'pending_actions',   label: 'Pending Returns', value: pending,      trend: 'Active loans',    bg: 'var(--warning-light)',       color: 'var(--warning)' },
                { icon: 'payments',          label: 'Fines Due',       value: `₹${totalFines}`, trend: `${overdue} overdue`, bg: 'var(--error-light)', color: 'var(--error)' },
              ].map(s => (
                <div key={s.label} className="ir-stat-card card">
                  <div className="ir-stat-icon" style={{ background: s.bg }}>
                    <span className="material-symbols-outlined filled" style={{ color: s.color }}>{s.icon}</span>
                  </div>
                  <div className="ir-stat-num">{loading ? '—' : s.value}</div>
                  <div className="ir-stat-label">{s.label}</div>
                  <div className="ir-stat-trend">{s.trend}</div>
                </div>
              ))}
            </div>

            {/* ── Tab Switch ── */}
            <div style={{ display: 'flex', gap: 4, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 4, alignSelf: 'flex-start' }}>
              {[
                { key: 'transactions', label: 'Transactions', icon: 'receipt_long' },
                { key: 'requests',     label: 'Borrow Requests', icon: 'inbox', badge: requests.filter(r => r.status === 'pending').length },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
                    borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
                    background: activeTab === tab.key ? 'var(--primary)' : 'transparent',
                    color: activeTab === tab.key ? 'white' : 'var(--text-muted)',
                    transition: 'all 0.2s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{tab.icon}</span>
                  {tab.label}
                  {tab.badge > 0 && (
                    <span style={{ background: activeTab === tab.key ? 'rgba(255,255,255,0.3)' : 'var(--error)', color: 'white', fontSize: 10, fontWeight: 800, borderRadius: 99, padding: '1px 6px', minWidth: 18, textAlign: 'center' }}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* ── Main content grid ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {activeTab === 'transactions' && (<>
                {/* Toolbar */}
                <div className="ir-toolbar">
                  <div className="ir-search input-with-icon">
                    <span className="material-symbols-outlined input-icon">search</span>
                    <input className="input-field" placeholder="Filter by student or book..." value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <div className="ir-filter-tabs">
                    {[{ key: 'all', label: 'All' }, { key: 'issued', label: 'Active' }, { key: 'overdue', label: 'Overdue' }, { key: 'returned', label: 'Returned' }].map(f => (
                      <button key={f.key} className={`ir-filter-tab ${filter === f.key ? 'active' : ''}`} onClick={() => setFilter(f.key)}>
                        {f.label}
                        {!loading && f.key !== 'all' && (
                          <span style={{ marginLeft: 6, fontSize: 11, opacity: 0.8 }}>
                            ({txns.filter(t => t.status === f.key).length})
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transaction table */}
                <div className="ir-table-wrap">
                  <div className="ir-table-header">
                    <h3>Transactions</h3>
                    <span className="ir-table-count">{loading ? 'Loading…' : `${filtered.length} record${filtered.length !== 1 ? 's' : ''}`}</span>
                  </div>
                  <div className="ir-table-scroll">
                    <table className="ir-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Book</th>
                          <th className="hide-mobile">Issue Date</th>
                          <th>Due Date</th>
                          <th className="hide-tablet">Returned</th>
                          <th>Fine</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          Array.from({ length: 5 }).map((_, i) => (
                            <tr key={i}>{[1,2,3,4,5,6,7,8].map(j => <td key={j}><div className="skeleton" style={{ height: 18, width: j===1?120:80 }} /></td>)}</tr>
                          ))
                        ) : filtered.length === 0 ? (
                          <tr><td colSpan={8}>
                            <div className="ir-empty">
                              <span className="material-symbols-outlined" style={{ fontSize: 56, color: 'var(--border)' }}>receipt_long</span>
                              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700 }}>No transactions found</div>
                              <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>Try adjusting your filters or issue a new book</div>
                            </div>
                          </td></tr>
                        ) : (
                          filtered.map(t => {
                            const fine = calcFineTxn(t, fineConfig);
                            const overdueDays = daysOverdue(t.dueDate);
                            return (
                              <tr key={t._id}>
                                <td><AvatarChip name={t.borrower?.name} sub={t.borrower?.studentId} /></td>
                                <td style={{ maxWidth: 160 }}>
                                  <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.book?.title || '—'}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{t.book?.author}</div>
                                </td>
                                <td className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{fmtDate(t.issueDate)}</td>
                                <td style={{ color: t.status === 'overdue' ? 'var(--error)' : 'var(--text-secondary)', fontWeight: t.status === 'overdue' ? 700 : 400, fontSize: 13 }}>
                                  {fmtDate(t.dueDate)}
                                  {t.status === 'overdue' && <div style={{ fontSize: 10, color: 'var(--error)' }}>{overdueDays}d overdue</div>}
                                </td>
                                <td className="hide-tablet" style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{fmtDate(t.returnDate)}</td>
                                <td>
                                  {fine > 0
                                    ? <span className="ir-fine-cell ir-fine-positive">₹{fine}</span>
                                    : <span className="ir-fine-cell ir-fine-none">—</span>
                                  }
                                </td>
                                <td><StatusPill status={t.status} /></td>
                                <td style={{ textAlign: 'right' }}>
                                  {t.status === 'issued' || t.status === 'overdue' ? (
                                    <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => { setSelectedTxn(t); setModal('return'); }}>
                                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>assignment_return</span>
                                      Return
                                    </button>
                                  ) : (
                                    <span className="badge returned">Closed</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>)}

                {/* ── Borrow Requests tab ── */}
                {activeTab === 'requests' && (
                  <div className="ir-table-wrap">
                    <div className="ir-table-header">
                      <h3>Borrow Requests</h3>
                      <span className="ir-table-count">
                        {loading ? 'Loading…' : `${requests.filter(r=>r.status==='pending').length} pending`}
                      </span>
                    </div>
                    <div className="ir-table-scroll">
                      <table className="ir-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Book</th>
                            <th>Category</th>
                            <th>Requested On</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                              <tr key={i}>{[1,2,3,4,5,6].map(j => <td key={j}><div className="skeleton" style={{ height: 18, width: j===1?120:80 }} /></td>)}</tr>
                            ))
                          ) : requests.length === 0 ? (
                            <tr><td colSpan={6}>
                              <div className="ir-empty">
                                <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--border)' }}>inbox</span>
                                <div style={{ fontWeight: 700, fontSize: 15 }}>No borrow requests yet</div>
                                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Student requests will appear here</div>
                              </div>
                            </td></tr>
                          ) : requests.map(req => (
                            <tr key={req._id}>
                              <td><AvatarChip name={req.student?.name} sub={req.student?.studentId} /></td>
                              <td style={{ maxWidth: 180 }}>
                                <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{req.book?.title || '—'}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{req.book?.author}</div>
                              </td>
                              <td>
                                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)', background: 'var(--primary-container)', padding: '2px 8px', borderRadius: 99 }}>
                                  {req.book?.category || '—'}
                                </span>
                              </td>
                              <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                                {req.requestedAt ? new Date(req.requestedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                              </td>
                              <td>
                                {req.status === 'pending'  && <span style={{ display:'inline-flex',alignItems:'center',gap:4,background:'rgba(245,158,11,0.12)',color:'#D97706',padding:'3px 10px',borderRadius:99,fontSize:11,fontWeight:700 }}><span style={{ width:5,height:5,borderRadius:'50%',background:'#D97706',display:'inline-block'}}/>Pending</span>}
                                {req.status === 'approved' && <StatusPill status="issued" />}
                                {req.status === 'rejected' && <span style={{ display:'inline-flex',alignItems:'center',gap:4,background:'var(--error-light)',color:'var(--error)',padding:'3px 10px',borderRadius:99,fontSize:11,fontWeight:700 }}><span style={{ width:5,height:5,borderRadius:'50%',background:'var(--error)',display:'inline-block'}}/>Rejected</span>}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {req.status === 'pending' && (
                                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                    <button
                                      className="btn-success"
                                      style={{ padding: '5px 12px', fontSize: 12 }}
                                      onClick={() => { setReqModal({ type: 'approve', req }); setApproveDue(defaultDueDate()); }}
                                    >
                                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check_circle</span>
                                      Approve
                                    </button>
                                    <button
                                      className="btn-ghost"
                                      style={{ padding: '5px 10px', fontSize: 12, color: 'var(--error)' }}
                                      onClick={() => { setReqModal({ type: 'reject', req }); setRejectNote(''); }}
                                    >
                                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>cancel</span>
                                      Reject
                                    </button>
                                  </div>
                                )}
                                {req.status !== 'pending' && (
                                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>by {req.processedBy?.name || 'Librarian'}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Right column: Timeline ── */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Overdue summary */}
                {overdue > 0 && (
                  <div className="card" style={{ padding: '16px 20px', borderLeft: '4px solid var(--error)', display: 'flex', gap: 12, alignItems: 'center' }}>
                    <span className="material-symbols-outlined filled" style={{ fontSize: 28, color: 'var(--error)' }}>warning</span>
                    <div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, color: 'var(--error)' }}>{overdue} Overdue Book{overdue !== 1 ? 's' : ''}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>₹{txns.filter(t => t.status === 'overdue').reduce((s, t) => s + calcFineTxn(t, fineConfig), 0)} in pending fines</div>
                    </div>
                  </div>
                )}

                {/* Pending requests summary */}
                {requests.filter(r => r.status === 'pending').length > 0 && (
                  <div className="card" style={{ padding: '16px 20px', borderLeft: '4px solid var(--warning)', display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer' }} onClick={() => setActiveTab('requests')}>
                    <span className="material-symbols-outlined filled" style={{ fontSize: 28, color: 'var(--warning)' }}>inbox</span>
                    <div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, color: 'var(--warning)' }}>{requests.filter(r=>r.status==='pending').length} Pending Request{requests.filter(r=>r.status==='pending').length !== 1 ? 's' : ''}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Click to review</div>
                    </div>
                  </div>
                )}

                {/* Activity Timeline */}
                <div className="card" style={{ padding: 24 }}>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Recent Activity</h3>
                  <div className="ir-timeline">
                    {TIMELINE.map((item, i) => (
                      <div key={i} className="ir-timeline-item">
                        <div className="ir-timeline-left">
                          <div className="ir-timeline-dot" style={{ background: item.bg }}>
                            <span className="material-symbols-outlined filled" style={{ fontSize: 18, color: item.color }}>{item.icon}</span>
                          </div>
                          {i < TIMELINE.length - 1 && <div className="ir-timeline-line" />}
                        </div>
                        <div className="ir-timeline-content">
                          <div className="ir-timeline-title">{item.title}</div>
                          <div className="ir-timeline-meta">{item.meta}</div>
                          <div className="ir-timeline-time">{item.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* ── APPROVE REQUEST MODAL ── */}
      {reqModal?.type === 'approve' && (
        <div className="modal-backdrop" onClick={() => setReqModal(null)}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'var(--success-light, #dcfce7)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--success, #16a34a)', fontSize: 28 }}>check_circle</span>
                </div>
                <div>
                  <h3>Approve Request</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Issue book to student</p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setReqModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Book</span>
                  <span style={{ fontWeight: 700, fontSize: 14, textAlign: 'right', maxWidth: 220 }}>{reqModal.req.book?.title}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Student</span>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{reqModal.req.student?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Available</span>
                  <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--primary)' }}>{reqModal.req.book?.availableCopies ?? '—'} copies</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date <span style={{ color: 'var(--error)' }}>*</span></label>
                <input className="input-field" type="date" value={approveDue} onChange={e => setApproveDue(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                <p className="form-hint">Default: 14 days from today.</p>
              </div>
              <div style={{ padding: 12, background: 'var(--primary-container)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--primary)', display: 'flex', gap: 8 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>info</span>
                Approving will immediately issue this book to the student.
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => setReqModal(null)}>Cancel</button>
              <button className="btn-success" onClick={handleApproveRequest} disabled={saving}>
                {saving ? 'Processing…' : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>Approve & Issue</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECT REQUEST MODAL ── */}
      {reqModal?.type === 'reject' && (
        <div className="modal-backdrop" onClick={() => setReqModal(null)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'var(--error-light)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--error)', fontSize: 28 }}>cancel</span>
                </div>
                <div>
                  <h3>Reject Request</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>"{reqModal.req.book?.title}"</p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setReqModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Reason (optional)</label>
                <textarea className="input-field" rows={3} placeholder="e.g. Book is reserved, student has overdue books…" value={rejectNote} onChange={e => setRejectNote(e.target.value)} style={{ resize: 'vertical', minHeight: 80 }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => setReqModal(null)}>Cancel</button>
              <button onClick={handleRejectRequest} disabled={saving} style={{ background: 'var(--error)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', padding: '10px 20px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                {saving ? 'Rejecting…' : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>cancel</span>Reject Request</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ISSUE MODAL ── */}
      {modal === 'issue' && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'var(--primary-container)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--primary)', fontSize: 28 }}>library_add</span>
                </div>
                <div>
                  <h3>Issue Book</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Assign a book to a student</p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleIssue} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Select Book <span style={{ color: 'var(--error)' }}>*</span></label>
                  <SearchableSelect
                    required
                    value={issueForm.bookId}
                    onChange={val => setIssueForm(f => ({ ...f, bookId: val }))}
                    placeholder="Search by title, author, or ISBN..."
                    emptyText="No available books found"
                    options={books
                      .map(b => ({
                        value: b._id,
                        label: b.title,
                        sub: `${b.author}${b.isbn ? '  ·  ISBN: ' + b.isbn : ''}`,
                        badge: (b.availableCopies ?? 0) > 0
                          ? { text: `${b.availableCopies} available`, type: 'available' }
                          : { text: 'All issued', type: 'unavailable' },
                        disabled: (b.availableCopies ?? 0) < 1,
                      }))
                      .filter(o => !o.disabled)}
                    renderOption={opt => (
                      <div className="ss-option-inner">
                        <div className="ss-option-label">{opt.label}</div>
                        <div className="ss-option-sub">{opt.sub}</div>
                      </div>
                    )}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Select Student <span style={{ color: 'var(--error)' }}>*</span></label>
                  <SearchableSelect
                    required
                    value={issueForm.userId}
                    onChange={val => setIssueForm(f => ({ ...f, userId: val }))}
                    placeholder="Search by name or register number..."
                    emptyText="No students found"
                    options={users.map(u => ({
                      value: u._id,
                      label: u.name,
                      sub: `${u.studentId ? 'Reg: ' + u.studentId : ''}${u.studentId && u.email ? '  ·  ' : ''}${u.email || ''}`,
                    }))}
                    renderOption={opt => (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--primary-container)', color: 'var(--primary)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 800, fontSize: 13,
                        }}>
                          {opt.label?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                        </div>
                        <div className="ss-option-inner">
                          <div className="ss-option-label">{opt.label}</div>
                          <div className="ss-option-sub">{opt.sub}</div>
                        </div>
                      </div>
                    )}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date <span style={{ color: 'var(--error)' }}>*</span></label>
                  <input className="input-field" type="date" required value={issueForm.dueDate} onChange={e => setIssueForm(f => ({ ...f, dueDate: e.target.value }))} min={new Date().toISOString().split('T')[0]} />
                  <p className="form-hint">Default: 14 days from today. Maximum: 30 days.</p>
                </div>
                <div style={{ padding: 14, background: 'var(--primary-container)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--primary)', display: 'flex', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>info</span>
                  A fine of ₹{fineConfig.finePerDay}/day applies after a {fineConfig.fineGrace}-day grace period, capped at ₹{fineConfig.fineMax}.
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Issuing…' : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>Issue Book</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── RETURN MODAL ── */}
      {modal === 'return' && selectedTxn && (
        <div className="modal-backdrop" onClick={() => { setModal(null); setSelectedTxn(null); }}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ir-modal-icon" style={{ background: 'var(--secondary-container)' }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--secondary)', fontSize: 28 }}>assignment_return</span>
                </div>
                <div>
                  <h3>Return Book</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Confirm book return</p>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => { setModal(null); setSelectedTxn(null); }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Book</span>
                  <span style={{ fontWeight: 700, fontSize: 14, textAlign: 'right', maxWidth: 220 }}>{selectedTxn.book?.title}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Student</span>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{selectedTxn.borrower?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Due Date</span>
                  <span style={{ fontWeight: 600, fontSize: 14, color: selectedTxn.status === 'overdue' ? 'var(--error)' : 'var(--text-primary)' }}>{fmtDate(selectedTxn.dueDate)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Return Date</span>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </div>
              {calcFineTxn(selectedTxn, fineConfig) > 0 && (
                <div style={{ background: 'var(--error-light)', borderRadius: 'var(--radius-md)', padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Fine Due</div>
                    <div style={{ fontSize: 13, color: 'var(--error)', marginTop: 2 }}>
                      {daysOverdue(selectedTxn.dueDate)} days overdue, {Math.max(0, daysOverdue(selectedTxn.dueDate) - fineConfig.fineGrace)} fine day{Math.max(0, daysOverdue(selectedTxn.dueDate) - fineConfig.fineGrace) !== 1 ? 's' : ''} after {fineConfig.fineGrace}d grace
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 28, fontWeight: 900, color: 'var(--error)' }}>₹{calcFineTxn(selectedTxn, fineConfig)}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => { setModal(null); setSelectedTxn(null); }}>Cancel</button>
              <button className="btn-success" onClick={handleReturn} disabled={saving}>
                {saving ? 'Processing…' : <><span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span>Confirm Return</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FINE CALCULATOR MODAL ── */}
      {modal === 'fine' && (
        <div className="modal-backdrop" onClick={() => { setModal(null); setFineResult(null); }}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="material-symbols-outlined filled" style={{ color: 'var(--error)' }}>calculate</span>
                Fine Calculator
              </h3>
              <button className="modal-close-btn" onClick={() => { setModal(null); setFineResult(null); }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="input-field" type="date" value={fineForm.dueDate} onChange={e => setFineForm(f => ({ ...f, dueDate: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Return Date</label>
                <input className="input-field" type="date" value={fineForm.returnDate} onChange={e => setFineForm(f => ({ ...f, returnDate: e.target.value }))} />
              </div>
              <div style={{ padding: 12, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--text-muted)' }}>
                Fine rate: <strong style={{ color: 'var(--text-primary)' }}>₹{fineConfig.finePerDay} per overdue day after {fineConfig.fineGrace}-day grace, capped at ₹{fineConfig.fineMax}</strong>
              </div>
              <button className="btn-primary" style={{ justifyContent: 'center' }} onClick={calcFineResult}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>calculate</span>
                Calculate Fine
              </button>
              {fineResult && (
                <div className="ir-fine-result">
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Fine Amount</div>
                    <div className="ir-fine-breakdown">{fineResult.days} overdue day{fineResult.days !== 1 ? 's' : ''} × ₹{fineConfig.finePerDay}</div>
                  </div>
                  <div className="ir-fine-amount">₹{fineResult.amount}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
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
