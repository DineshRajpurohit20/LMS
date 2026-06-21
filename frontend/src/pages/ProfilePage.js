import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import './DashboardLayout.css';
import './ProfilePage.css';

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const today = new Date();
const regDate = new Date(today.getFullYear(), today.getMonth() - 3, 12);

/* ── localStorage helpers ────────────────────────────────── */
function loadProfile(userId, defaults) {
  try {
    const saved = JSON.parse(localStorage.getItem(`lms_profile_${userId}`) || '{}');
    return { ...defaults, ...saved };
  } catch { return defaults; }
}
function saveProfile(userId, data) {
  localStorage.setItem(`lms_profile_${userId}`, JSON.stringify(data));
}

/* ── Avatar ─────────────────────────────────────────────── */
function Avatar({ name, size = 96, gradient = 'linear-gradient(135deg,#2563EB,#8B5CF6)', onUpload }) {
  const initials = name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'U?';
  return (
    <div className="profile-avatar-wrap" style={{ width: size, height: size }}>
      <div className="profile-avatar" style={{ width: size, height: size, fontSize: size * 0.36, background: gradient }}>
        {initials}
      </div>
      <button className="profile-avatar-edit" onClick={onUpload} title="Change photo">
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>photo_camera</span>
      </button>
    </div>
  );
}

/* ── Info Row ────────────────────────────────────────────── */
function InfoRow({ icon, label, value, badge }) {
  return (
    <div className="profile-info-row">
      <span className="material-symbols-outlined profile-info-icon">{icon}</span>
      <div className="profile-info-body">
        <span className="profile-info-label">{label}</span>
        <span className="profile-info-value">{value}</span>
      </div>
      {badge && <span className={`badge ${badge.type}`}>{badge.text}</span>}
    </div>
  );
}

/* ── Stat Card ───────────────────────────────────────────── */
function StatCard({ icon, iconColor, iconBg, value, label, sub }) {
  return (
    <div className="profile-stat-card card">
      <div className="profile-stat-icon" style={{ background: iconBg }}>
        <span className="material-symbols-outlined filled" style={{ color: iconColor }}>{icon}</span>
      </div>
      <div className="profile-stat-value">{value}</div>
      <div className="profile-stat-label">{label}</div>
      {sub && <div className="profile-stat-sub">{sub}</div>}
    </div>
  );
}

/* ── Section Card ────────────────────────────────────────── */
function SectionCard({ title, icon, iconColor = 'var(--primary)', iconBg = 'var(--primary-container)', children, action }) {
  return (
    <div className="profile-section-card card">
      <div className="profile-section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="profile-section-icon" style={{ background: iconBg }}>
            <span className="material-symbols-outlined filled" style={{ color: iconColor }}>{icon}</span>
          </div>
          <h3 className="profile-section-title">{title}</h3>
        </div>
        {action && <button className="btn-secondary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={action.fn}>{action.label}</button>}
      </div>
      <div className="profile-section-body">{children}</div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   STUDENT PROFILE
═══════════════════════════════════════════════════════════ */
function StudentProfile({ user, showToast }) {
  const userId    = user?._id || 'student-guest';
  const studentId = user?.studentId || 'STU-001';
  const email     = user?.email || 'student@bibliotech.com';

  // ── Saved (displayed) profile — loaded from localStorage ─
  const [saved, setSaved] = useState(() =>
    loadProfile(userId, {
      name:  user?.name || 'Student User',
      phone: '+91 98765 43210',
      dept:  'Computer Science Engineering',
      bio:   'Passionate about technology and literature. Library member since 2024.',
    })
  );

  // ── Draft lives only in the edit form — applied on Save ──
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(saved);

  const openEdit   = () => { setDraft(saved); setEditing(true); };
  const cancelEdit = () => setEditing(false);

  const handleSave = () => {
    if (!draft.name.trim()) { showToast('Name cannot be empty', 'error'); return; }
    saveProfile(userId, draft);   // ← persist to localStorage
    setSaved(draft);              // ← update the displayed values
    setEditing(false);
    showToast('✅ Profile updated successfully!');
  };

  const updateDraft = (key, val) => setDraft(d => ({ ...d, [key]: val }));

  const mockBorrowings = [
    { id: 1, title: 'Clean Code', author: 'Robert C. Martin', issueDate: '2026-06-01', dueDate: '2026-06-25', status: 'issued', fine: 0 },
    { id: 2, title: 'Introduction to Algorithms', author: 'Cormen et al.', issueDate: '2026-05-20', dueDate: '2026-06-03', status: 'overdue', fine: 8.0 },
    { id: 3, title: 'Deep Learning', author: 'Goodfellow et al.', issueDate: '2026-06-08', dueDate: '2026-06-22', status: 'issued', fine: 0 },
  ];

  const mockHistory = [
    { id: 4, title: 'Sapiens', author: 'Yuval Noah Harari', returnDate: '2026-05-14', rating: 5 },
    { id: 5, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', returnDate: '2026-04-22', rating: 4 },
    { id: 6, title: 'Atomic Habits', author: 'James Clear', returnDate: '2026-03-10', rating: 5 },
    { id: 7, title: 'The Republic', author: 'Plato', returnDate: '2026-02-18', rating: 3 },
  ];

  const totalFine = mockBorrowings.reduce((a, b) => a + b.fine, 0);
  const active    = mockBorrowings.filter(b => b.status === 'issued').length;
  const overdue   = mockBorrowings.filter(b => b.status === 'overdue').length;

  return (
    <div className="profile-page fade-in">
      {/* ── Hero Banner ─────────────────────────────────── */}
      <div className="profile-hero card">
        <div className="profile-hero-banner" />
        <div className="profile-hero-body">
          <Avatar name={saved.name} gradient="linear-gradient(135deg,#10B981,#0EA5E9)" onUpload={() => showToast('Photo upload coming soon!')} />
          <div className="profile-hero-info">
            <div className="profile-hero-name-row">
              <h1 className="profile-hero-name">{saved.name}</h1>
              <span className="badge active">Active</span>
            </div>
            <p className="profile-hero-role">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>school</span>
              Student · {saved.dept}
            </p>
            <div className="profile-hero-meta">
              <span><span className="material-symbols-outlined">badge</span>{studentId}</span>
              <span><span className="material-symbols-outlined">mail</span>{email}</span>
              <span><span className="material-symbols-outlined">phone</span>{saved.phone}</span>
              <span><span className="material-symbols-outlined">calendar_today</span>Joined {fmtDate(regDate)}</span>
            </div>
          </div>
          <button className="btn-primary profile-edit-btn" onClick={editing ? cancelEdit : openEdit}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{editing ? 'close' : 'edit'}</span>
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {/* ── Edit Form ───────────────────────────────────── */}
      {editing && (
        <SectionCard title="Edit Profile" icon="edit" iconColor="#8B5CF6" iconBg="var(--accent-light)">
          <div className="profile-form-grid">
            <div className="profile-form-group">
              <label>Full Name *</label>
              <input
                className="input-field"
                value={draft.name}
                onChange={e => updateDraft('name', e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div className="profile-form-group">
              <label>Student ID</label>
              <input className="input-field" value={studentId} disabled />
            </div>
            <div className="profile-form-group">
              <label>Phone Number</label>
              <input
                className="input-field"
                type="tel"
                value={draft.phone}
                onChange={e => updateDraft('phone', e.target.value)}
                placeholder="+91 XXXXX XXXXX"
              />
            </div>
            <div className="profile-form-group">
              <label>Department / Course</label>
              <input
                className="input-field"
                value={draft.dept}
                onChange={e => updateDraft('dept', e.target.value)}
                placeholder="e.g. Computer Science"
              />
            </div>
            <div className="profile-form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Bio</label>
              <textarea
                className="input-field"
                rows={3}
                value={draft.bio}
                onChange={e => updateDraft('bio', e.target.value)}
                placeholder="Write a short bio..."
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>
          <div className="profile-form-actions">
            <button className="btn-ghost" onClick={cancelEdit}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>save</span>
              Save Changes
            </button>
          </div>
        </SectionCard>
      )}

      {/* ── Stats Row ───────────────────────────────────── */}
      <div className="profile-stats-row">
        <StatCard icon="menu_book" iconColor="var(--primary)" iconBg="var(--primary-container)" value={mockBorrowings.length} label="Active Borrows" sub={`${active} on time`} />
        <StatCard icon="warning" iconColor="var(--error)" iconBg="var(--error-light)" value={overdue} label="Overdue Books" sub="Return ASAP" />
        <StatCard icon="history" iconColor="var(--secondary)" iconBg="var(--secondary-container)" value={mockHistory.length} label="Books Read" sub="All time" />
        <StatCard icon="payments" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" value={`₹${totalFine.toFixed(2)}`} label="Fine Balance" sub={totalFine > 0 ? 'Pay at desk' : 'No dues!'} />
      </div>

      {/* ── Account Info ────────────────────────────────── */}
      <div className="profile-two-col">
        <SectionCard title="Account Details" icon="person" iconColor="var(--primary)" iconBg="var(--primary-container)">
          <InfoRow icon="badge"          label="Student ID"     value={studentId} />
          <InfoRow icon="mail"           label="Email Address"  value={email} />
          <InfoRow icon="phone"          label="Phone"          value={saved.phone} />
          <InfoRow icon="school"         label="Department"     value={saved.dept} />
          <InfoRow icon="verified_user"  label="Account Status" value="Active & Verified" badge={{ type: 'active', text: 'Verified' }} />
          <InfoRow icon="calendar_today" label="Member Since"   value={fmtDate(regDate)} />
          <InfoRow icon="format_quote"   label="Bio"            value={saved.bio} />
        </SectionCard>

        <SectionCard title="Fine Balance" icon="payments" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)">
          {totalFine > 0 ? (
            <>
              <div className="profile-fine-amount">
                <span className="profile-fine-label">Total Outstanding</span>
                <span className="profile-fine-value">₹{totalFine.toFixed(2)}</span>
              </div>
              <p className="profile-fine-note">Please pay your dues at the library desk or online portal to continue borrowing books.</p>
              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={() => showToast('Redirecting to payment portal...')}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>payments</span> Pay Fine Now
              </button>
            </>
          ) : (
            <div className="profile-fine-clear">
              <span className="material-symbols-outlined filled" style={{ fontSize: 48, color: 'var(--secondary)' }}>check_circle</span>
              <p>No outstanding fines!</p>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Your account is in good standing.</span>
            </div>
          )}
        </SectionCard>
      </div>

      {/* ── Active Borrowings ───────────────────────────── */}
      <SectionCard title="Current Borrowings" icon="book" iconColor="var(--primary)" iconBg="var(--primary-container)">
        {mockBorrowings.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No active borrowings.</p>
        ) : (
          <div className="profile-book-list">
            {mockBorrowings.map(b => {
              const due = new Date(b.dueDate);
              const daysLeft = Math.ceil((due - today) / 86400000);
              const isOverdue = b.status === 'overdue';
              return (
                <div key={b.id} className={`profile-book-row ${isOverdue ? 'overdue' : ''}`}>
                  <div className="profile-book-icon">
                    <span className="material-symbols-outlined filled" style={{ color: isOverdue ? 'var(--error)' : 'var(--primary)', fontSize: 28 }}>auto_stories</span>
                  </div>
                  <div className="profile-book-info">
                    <div className="profile-book-title">{b.title}</div>
                    <div className="profile-book-author">{b.author}</div>
                    <div className="profile-book-dates">
                      <span>Issued: {fmtDate(b.issueDate)}</span>
                      <span>Due: {fmtDate(b.dueDate)}</span>
                    </div>
                  </div>
                  <div className="profile-book-status">
                    {isOverdue
                      ? <span className="badge overdue">⚠ Overdue · ₹{b.fine}</span>
                      : <span className="badge issued">{daysLeft}d left</span>
                    }
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* ── Reading History ──────────────────────────────── */}
      <SectionCard title="Reading History" icon="history" iconColor="var(--secondary)" iconBg="var(--secondary-container)">
        <div className="profile-history-grid">
          {mockHistory.map(h => (
            <div key={h.id} className="profile-history-card card">
              <div className="profile-history-icon">
                <span className="material-symbols-outlined filled" style={{ color: 'var(--secondary)', fontSize: 32 }}>auto_stories</span>
              </div>
              <div className="profile-history-title">{h.title}</div>
              <div className="profile-history-author">{h.author}</div>
              <div className="profile-history-meta">
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Returned {fmtDate(h.returnDate)}</span>
                <div className="profile-history-stars">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className="material-symbols-outlined filled" style={{ fontSize: 14, color: s <= h.rating ? '#F59E0B' : 'var(--border)' }}>star</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   LIBRARIAN PROFILE
═══════════════════════════════════════════════════════════ */
function LibrarianProfile({ user, showToast }) {
  const userId  = user?._id || 'lib-guest';
  const staffId = user?.staffId || 'LIB-001';
  const email   = user?.email || 'admin@bibliotech.com';

  // ── Saved (displayed) profile — loaded from localStorage ─
  const [saved, setSaved] = useState(() =>
    loadProfile(userId, {
      name:        user?.name || 'Admin Librarian',
      phone:       '+91 90123 45678',
      designation: 'Senior Librarian',
      department:  'Central Library',
    })
  );

  // ── Draft lives only in the edit form — applied on Save ──
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(saved);

  const openEdit   = () => { setDraft(saved); setEditing(true); };
  const cancelEdit = () => setEditing(false);

  const handleSave = () => {
    if (!draft.name.trim()) { showToast('Name cannot be empty', 'error'); return; }
    saveProfile(userId, draft);   // ← persist to localStorage
    setSaved(draft);              // ← update the displayed values
    setEditing(false);
    showToast('✅ Profile updated successfully!');
  };

  const updateDraft = (key, val) => setDraft(d => ({ ...d, [key]: val }));

  const stats = [
    { icon: 'library_books', iconColor: 'var(--primary)', iconBg: 'var(--primary-container)', value: 1248, label: 'Books Managed', sub: 'Total catalog' },
    { icon: 'swap_horiz',    iconColor: '#D97706',        iconBg: 'rgba(245,158,11,0.1)',      value: 47,   label: 'Active Issues', sub: 'Currently out' },
    { icon: 'warning',       iconColor: 'var(--error)',   iconBg: 'var(--error-light)',         value: 8,    label: 'Overdue',       sub: 'Need follow-up' },
    { icon: 'payments',      iconColor: '#10B981',        iconBg: 'rgba(16,185,129,0.1)',       value: '₹2,840', label: 'Fines This Month', sub: 'Collected' },
  ];

  const recentActivity = [
    { action: 'Issued book',         detail: '"Clean Code" → Sarah Johnson',   time: '10 min ago', icon: 'book',            color: 'var(--primary)' },
    { action: 'Returned book',       detail: '"Sapiens" from Alan Smith',       time: '45 min ago', icon: 'assignment_return',color: 'var(--secondary)' },
    { action: 'Reminder sent',       detail: 'Overdue notice → Maria Khan',     time: '2 hrs ago',  icon: 'mail',            color: '#D97706' },
    { action: 'New user registered', detail: 'James Wilson — STU-006',          time: 'Yesterday',  icon: 'person_add',      color: '#8B5CF6' },
    { action: 'Book added',          detail: '"Advanced Chemistry" — 3 copies', time: 'Yesterday',  icon: 'add_circle',      color: '#10B981' },
  ];

  return (
    <div className="profile-page fade-in">
      {/* ── Hero Banner ─────────────────────────────────── */}
      <div className="profile-hero card">
        <div className="profile-hero-banner" style={{ background: 'linear-gradient(135deg,#1e40af 0%,#7c3aed 100%)' }} />
        <div className="profile-hero-body">
          <Avatar name={saved.name} gradient="linear-gradient(135deg,#2563EB,#7c3aed)" onUpload={() => showToast('Photo upload coming soon!')} />
          <div className="profile-hero-info">
            <div className="profile-hero-name-row">
              <h1 className="profile-hero-name">{saved.name}</h1>
              <span className="badge active">Active</span>
            </div>
            <p className="profile-hero-role">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>admin_panel_settings</span>
              {saved.designation} · {saved.department}
            </p>
            <div className="profile-hero-meta">
              <span><span className="material-symbols-outlined">badge</span>{staffId}</span>
              <span><span className="material-symbols-outlined">mail</span>{email}</span>
              <span><span className="material-symbols-outlined">phone</span>{saved.phone}</span>
              <span><span className="material-symbols-outlined">calendar_today</span>Joined {fmtDate(regDate)}</span>
            </div>
          </div>
          <button className="btn-primary profile-edit-btn" onClick={editing ? cancelEdit : openEdit}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{editing ? 'close' : 'edit'}</span>
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {/* ── Edit Form ───────────────────────────────────── */}
      {editing && (
        <SectionCard title="Edit Profile" icon="edit" iconColor="#8B5CF6" iconBg="var(--accent-light)">
          <div className="profile-form-grid">
            <div className="profile-form-group">
              <label>Full Name *</label>
              <input
                className="input-field"
                value={draft.name}
                onChange={e => updateDraft('name', e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div className="profile-form-group">
              <label>Staff ID</label>
              <input className="input-field" value={staffId} disabled />
            </div>
            <div className="profile-form-group">
              <label>Phone Number</label>
              <input
                className="input-field"
                type="tel"
                value={draft.phone}
                onChange={e => updateDraft('phone', e.target.value)}
                placeholder="+91 XXXXX XXXXX"
              />
            </div>
            <div className="profile-form-group">
              <label>Designation</label>
              <input
                className="input-field"
                value={draft.designation}
                onChange={e => updateDraft('designation', e.target.value)}
                placeholder="e.g. Senior Librarian"
              />
            </div>
            <div className="profile-form-group">
              <label>Department</label>
              <input
                className="input-field"
                value={draft.department}
                onChange={e => updateDraft('department', e.target.value)}
                placeholder="e.g. Central Library"
              />
            </div>
          </div>
          <div className="profile-form-actions">
            <button className="btn-ghost" onClick={cancelEdit}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>save</span>
              Save Changes
            </button>
          </div>
        </SectionCard>
      )}

      {/* ── Stats Row ───────────────────────────────────── */}
      <div className="profile-stats-row">
        {stats.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="profile-two-col">
        {/* ── Account Info ──────────────────────────────── */}
        <SectionCard title="Account Details" icon="person" iconColor="var(--primary)" iconBg="var(--primary-container)">
          <InfoRow icon="badge"          label="Staff ID"       value={staffId} />
          <InfoRow icon="mail"           label="Email Address"  value={email} />
          <InfoRow icon="phone"          label="Phone"          value={saved.phone} />
          <InfoRow icon="work"           label="Designation"    value={saved.designation} />
          <InfoRow icon="domain"         label="Department"     value={saved.department} />
          <InfoRow icon="verified_user"  label="Account Status" value="Active & Verified" badge={{ type: 'active', text: 'Verified' }} />
          <InfoRow icon="security"       label="Role"           value="Librarian (Admin)" badge={{ type: 'info', text: 'Admin' }} />
          <InfoRow icon="calendar_today" label="Member Since"   value={fmtDate(regDate)} />
        </SectionCard>

        {/* ── Recent Activity ───────────────────────────── */}
        <SectionCard title="Recent Activity" icon="history" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)">
          <div className="profile-activity-list">
            {recentActivity.map((a, i) => (
              <div key={i} className="profile-activity-row">
                <div className="profile-activity-dot" style={{ background: a.color }} />
                <div className="profile-activity-icon" style={{ background: `${a.color}18` }}>
                  <span className="material-symbols-outlined filled" style={{ color: a.color, fontSize: 18 }}>{a.icon}</span>
                </div>
                <div className="profile-activity-info">
                  <span className="profile-activity-action">{a.action}</span>
                  <span className="profile-activity-detail">{a.detail}</span>
                </div>
                <span className="profile-activity-time">{a.time}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* ── Library Management Stats ─────────────────────── */}
      <SectionCard title="Library Management Overview" icon="analytics" iconColor="var(--tertiary)" iconBg="var(--tertiary-container)">
        <div className="profile-lib-stats">
          {[
            { label: 'Total Books in Catalog', value: '1,248', pct: 100, color: 'var(--primary)' },
            { label: 'Available Books',         value: '1,189', pct: 95,  color: 'var(--secondary)' },
            { label: 'Currently Issued',        value: '47',    pct: 38,  color: '#D97706' },
            { label: 'Overdue Books',           value: '8',     pct: 6,   color: 'var(--error)' },
            { label: 'Reserved',                value: '12',    pct: 10,  color: 'var(--tertiary)' },
          ].map(s => (
            <div key={s.label} className="profile-lib-stat-row">
              <div className="profile-lib-stat-header">
                <span className="profile-lib-stat-label">{s.label}</span>
                <span className="profile-lib-stat-val" style={{ color: s.color }}>{s.value}</span>
              </div>
              <div className="profile-lib-stat-bar">
                <div style={{ width: `${s.pct}%`, height: '100%', background: s.color, borderRadius: 99, transition: 'width 1s ease' }} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PAGE WRAPPER
═══════════════════════════════════════════════════════════ */
export default function ProfilePage({ role = 'student' }) {
  const { user } = useAuth();
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar role={role} />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          {role === 'librarian'
            ? <LibrarianProfile user={user} showToast={showToast} />
            : <StudentProfile   user={user} showToast={showToast} />
          }
        </main>
      </div>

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
