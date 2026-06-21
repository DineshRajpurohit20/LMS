import React, { useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { applySettingNow } from '../hooks/useApplySettings';
import './DashboardLayout.css';
import './SettingsPage.css';

/* ─── Persistence Utilities ─────────────────────────────────── */
// All settings are stored under a single key per user in localStorage.
// Format: lms_settings_<userId>  →  { key: value, ... }

function getStorageKey(userId) {
  return `lms_settings_${userId || 'guest'}`;
}

function loadAll(userId) {
  try {
    return JSON.parse(localStorage.getItem(getStorageKey(userId)) || '{}');
  } catch {
    return {};
  }
}

function persist(userId, updates) {
  const current = loadAll(userId);
  localStorage.setItem(getStorageKey(userId), JSON.stringify({ ...current, ...updates }));
}

function getSaved(userId, key, defaultVal) {
  const all = loadAll(userId);
  return key in all ? all[key] : defaultVal;
}

/* Custom hook: initialise from localStorage, expose save() helper */
function usePersistedState(userId, key, defaultVal) {
  const [value, setValue] = useState(() => getSaved(userId, key, defaultVal));

  const setAndSave = useCallback((val) => {
    setValue(val);
    persist(userId, { [key]: val });
  }, [userId, key]);

  return [value, setValue, setAndSave];
}

/* ─── Small UI Helpers ──────────────────────────────────────── */
function Toggle({ checked, onChange, id }) {
  return (
    <label className="toggle-switch" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="toggle-track" />
    </label>
  );
}

function SettingsCard({ icon, iconColor = 'var(--primary)', iconBg = 'var(--primary-container)', title, subtitle, children, danger }) {
  return (
    <div className={`settings-card${danger ? ' settings-danger-zone' : ''}`}>
      <div className="settings-card-header">
        <div className="settings-card-icon" style={{ background: iconBg }}>
          <span className="material-symbols-outlined filled" style={{ color: iconColor }}>{icon}</span>
        </div>
        <div>
          <p className="settings-card-title">{title}</p>
          {subtitle && <p className="settings-card-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="settings-card-body">{children}</div>
    </div>
  );
}

function SettingsRow({ icon, iconColor = 'var(--primary)', iconBg = 'var(--primary-container)', label, desc, children }) {
  return (
    <div className="settings-row">
      <div className="settings-row-left">
        {icon && (
          <div className="settings-row-icon" style={{ background: iconBg }}>
            <span className="material-symbols-outlined" style={{ color: iconColor }}>{icon}</span>
          </div>
        )}
        <div className="settings-row-info">
          <p className="settings-row-label">{label}</p>
          {desc && <p className="settings-row-desc">{desc}</p>}
        </div>
      </div>
      <div className="settings-row-control">{children}</div>
    </div>
  );
}

function NumberStepper({ value, onChange, min = 1, max = 99, suffix = '' }) {
  return (
    <div className="settings-number-input">
      <button className="settings-number-btn" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="settings-number-value">{value}{suffix}</span>
      <button className="settings-number-btn" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

function PwStrengthBar({ password }) {
  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;
  const colors = ['', '#EF4444', '#F59E0B', '#10B981', '#2563EB'];
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  if (!password) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {[1, 2, 3, 4].map(i => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= strength ? colors[strength] : 'var(--border)', transition: 'background 0.3s' }} />
        ))}
      </div>
      <p style={{ fontSize: 11, color: colors[strength], marginTop: 4, fontWeight: 600 }}>{labels[strength]}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   LIBRARIAN SECTIONS
═══════════════════════════════════════════════════════════════ */

function LibProfileSection({ user, userId, showToast, onProfileUpdate }) {
  // Load from localStorage; fall back to user object from auth
  const [name,  setName]  = useState(() => getSaved(userId, 'profile_name',  user?.name  || ''));
  const [email, setEmail] = useState(() => getSaved(userId, 'profile_email', user?.email || ''));
  const [phone, setPhone] = useState(() => getSaved(userId, 'profile_phone', '+91 98765 43210'));
  const staffId = user?.staffId || 'LIB-001';
  const initials = name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'LB';

  const handleSave = () => {
    persist(userId, { profile_name: name, profile_email: email, profile_phone: phone });
    onProfileUpdate({ name, email });
    showToast('Profile updated successfully!');
  };

  return (
    <SettingsCard icon="person" title="Profile Information" subtitle="Your personal and contact details">
      <div className="settings-profile-hero">
        <div className="settings-avatar-wrap">
          <div className="settings-avatar">{initials}</div>
          <button className="settings-avatar-edit-btn" onClick={() => showToast('Profile picture upload coming soon!')}>
            <span className="material-symbols-outlined">photo_camera</span>
          </button>
        </div>
        <div className="settings-profile-info">
          <p className="settings-profile-name">{name || 'Librarian'}</p>
          <div className="settings-profile-meta">
            <span><span className="material-symbols-outlined">mail</span>{email}</span>
            <span><span className="material-symbols-outlined">badge</span>Staff ID: {staffId}</span>
            <span><span className="material-symbols-outlined">admin_panel_settings</span>Librarian</span>
          </div>
        </div>
      </div>
      <div className="settings-form-grid">
        <div className="settings-form-group">
          <label className="settings-form-label">Full Name</label>
          <input className="settings-form-input" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Staff ID</label>
          <input className="settings-form-input" value={staffId} disabled />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Email Address</label>
          <input className="settings-form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Phone Number</label>
          <input className="settings-form-input" type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
        </div>
      </div>
      <div className="settings-form-footer">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Changes saved to local storage</span>
        <button className="btn-primary" onClick={handleSave}>
          <span className="material-symbols-outlined">save</span> Save Changes
        </button>
      </div>
    </SettingsCard>
  );
}

function LibSecuritySection({ userId, showToast }) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw]         = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [twoFA, , setAndSaveTwoFA] = usePersistedState(userId, 'sec_twoFA', false);
  const [showPw, setShowPw]       = useState(false);

  const loginHistory = [
    { device: 'Chrome on Windows', location: 'Pune, India', time: 'Jun 16, 2026 — 9:58 AM', current: true },
    { device: 'Firefox on Ubuntu', location: 'Pune, India', time: 'Jun 14, 2026 — 3:22 PM', current: false },
    { device: 'Mobile — Chrome',   location: 'Mumbai, India', time: 'Jun 10, 2026 — 11:05 AM', current: false },
  ];

  const handleChangePassword = () => {
    if (!currentPw)                    { showToast('Enter your current password', 'error'); return; }
    if (newPw.length < 8)              { showToast('New password must be at least 8 characters', 'error'); return; }
    if (newPw !== confirmPw)           { showToast('Passwords do not match', 'error'); return; }
    // Password itself is NOT persisted (security); just show success
    setCurrentPw(''); setNewPw(''); setConfirmPw('');
    showToast('Password changed successfully!');
  };

  return (
    <>
      <SettingsCard icon="lock" title="Change Password" subtitle="Keep your account secure with a strong password"
        iconColor="#8B5CF6" iconBg="var(--accent-light)">
        <div className="settings-form-grid single" style={{ gridTemplateColumns: '1fr' }}>
          <div className="settings-form-group">
            <label className="settings-form-label">Current Password</label>
            <div style={{ position: 'relative' }}>
              <input className="settings-form-input" type={showPw ? 'text' : 'password'} value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="••••••••••" style={{ paddingRight: 40 }} />
              <button type="button" onClick={() => setShowPw(p => !p)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{showPw ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>
          <div className="settings-form-group">
            <label className="settings-form-label">New Password</label>
            <input className="settings-form-input" type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min. 8 characters" />
            <PwStrengthBar password={newPw} />
          </div>
          <div className="settings-form-group">
            <label className="settings-form-label">Confirm New Password</label>
            <input className="settings-form-input" type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Repeat new password" />
            {confirmPw && newPw !== confirmPw && <p style={{ fontSize: 11, color: 'var(--error)', marginTop: 4 }}>Passwords don't match</p>}
          </div>
        </div>
        <div className="settings-form-footer">
          <a href="#forgot" className="link-primary" style={{ fontSize: 13 }}>Forgot current password?</a>
          <button className="btn-primary" onClick={handleChangePassword}>
            <span className="material-symbols-outlined">lock_reset</span> Update Password
          </button>
        </div>
      </SettingsCard>

      <SettingsCard icon="verified_user" title="Two-Factor Authentication" subtitle="Add an extra layer of security"
        iconColor="#10B981" iconBg="var(--secondary-container)">
        <SettingsRow icon="smartphone" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="Enable 2FA" desc="Use an authenticator app to generate one-time codes">
          {/* auto-saves via usePersistedState */}
          <Toggle id="lib-2fa" checked={twoFA} onChange={v => { setAndSaveTwoFA(v); showToast(v ? '2FA enabled!' : '2FA disabled'); }} />
        </SettingsRow>
        {twoFA && (
          <div className="settings-2fa-steps">
            {[
              { num: 1, title: 'Download App', desc: 'Install Google Authenticator or Authy on your phone' },
              { num: 2, title: 'Scan QR Code', desc: 'Open the app and scan the QR code we provide' },
              { num: 3, title: 'Enter Code',   desc: 'Enter the 6-digit code to verify and activate 2FA' },
            ].map(s => (
              <div key={s.num} className="settings-2fa-step">
                <div className="settings-2fa-step-num">{s.num}</div>
                <p className="settings-2fa-step-title">{s.title}</p>
                <p className="settings-2fa-step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        )}
      </SettingsCard>

      <SettingsCard icon="history" title="Login History" subtitle="Recent sign-in activity on your account"
        iconColor="var(--warning)" iconBg="var(--warning-light)">
        <div style={{ overflowX: 'auto' }}>
          <table className="settings-login-table">
            <thead><tr><th>Device</th><th>Location</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>
              {loginHistory.map((h, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{h.device}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{h.location}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{h.time}</td>
                  <td>{h.current ? <span className="badge active">Current</span> : <span className="badge returned">Past</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border-light)' }}>
          <button className="btn-danger" style={{ fontSize: 13 }} onClick={() => showToast('Logged out from all other devices')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>logout</span> Logout from All Devices
          </button>
        </div>
      </SettingsCard>
    </>
  );
}

function LibLibraryConfigSection({ userId, showToast }) {
  const [maxBooks,   setMaxBooks]   = useState(() => getSaved(userId, 'lib_maxBooks',   5));
  const [borrowDays, setBorrowDays] = useState(() => getSaved(userId, 'lib_borrowDays', 14));
  const [renewLimit, setRenewLimit] = useState(() => getSaved(userId, 'lib_renewLimit', 2));
  const [reserveDays,setReserveDays]= useState(() => getSaved(userId, 'lib_reserveDays',3));

  const handleSave = () => {
    persist(userId, { lib_maxBooks: maxBooks, lib_borrowDays: borrowDays, lib_renewLimit: renewLimit, lib_reserveDays: reserveDays });
    showToast('Library configuration saved!');
  };

  return (
    <SettingsCard icon="library_books" title="Library Configuration" subtitle="Global rules for borrowing and reservations"
      iconColor="var(--primary)" iconBg="var(--primary-container)">
      <SettingsRow icon="menu_book" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Max Books per Student" desc="Maximum number of books a student can borrow at once">
        <NumberStepper value={maxBooks} onChange={setMaxBooks} min={1} max={20} />
      </SettingsRow>
      <SettingsRow icon="calendar_today" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Borrow Duration" desc="Number of days a student can keep a borrowed book">
        <NumberStepper value={borrowDays} onChange={setBorrowDays} min={3} max={60} suffix="d" />
      </SettingsRow>
      <SettingsRow icon="autorenew" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="Renewal Limit" desc="How many times a student can renew a book">
        <NumberStepper value={renewLimit} onChange={setRenewLimit} min={0} max={10} />
      </SettingsRow>
      <SettingsRow icon="bookmark_added" iconColor="#8B5CF6" iconBg="var(--accent-light)" label="Reservation Hold Period" desc="Days a reserved book is held before it's released">
        <NumberStepper value={reserveDays} onChange={setReserveDays} min={1} max={14} suffix="d" />
      </SettingsRow>
      <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn-primary" onClick={handleSave}>
          <span className="material-symbols-outlined">save</span> Save Configuration
        </button>
      </div>
    </SettingsCard>
  );
}

function LibFineSection({ userId, showToast }) {
  const [finePerDay, setFinePerDay]   = useState(() => getSaved(userId, 'fine_perDay',   5));
  const [gracePeriod,setGracePeriod]  = useState(() => getSaved(userId, 'fine_grace',    1));
  const [maxFine,    setMaxFine]      = useState(() => getSaved(userId, 'fine_max',       200));
  const [autoCalc,   ,setAutoCalcSave]= usePersistedState(userId, 'fine_autoCalc', true);

  const handleSave = () => {
    persist(userId, { fine_perDay: finePerDay, fine_grace: gracePeriod, fine_max: maxFine });
    showToast('Fine settings saved!');
  };

  return (
    <SettingsCard icon="payments" title="Fine Management" subtitle="Configure late return penalties"
      iconColor="#EF4444" iconBg="var(--error-light)">
      <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Fine Per Day</p>
          <div className="settings-fine-display"><sup>₹</sup>{finePerDay}</div>
        </div>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Maximum Fine</p>
          <div className="settings-fine-display" style={{ color: '#D97706' }}><sup>₹</sup>{maxFine}</div>
        </div>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Grace Period</p>
          <div className="settings-fine-display" style={{ color: '#10B981' }}>{gracePeriod}<sup style={{ fontSize: 14 }}>d</sup></div>
        </div>
      </div>
      <SettingsRow icon="currency_rupee" iconColor="#EF4444" iconBg="var(--error-light)" label="Fine Amount per Day (₹)" desc="Amount charged per day after grace period ends">
        <NumberStepper value={finePerDay} onChange={setFinePerDay} min={1} max={100} />
      </SettingsRow>
      <SettingsRow icon="hourglass_top" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="Grace Period" desc="Days after due date before fines start accumulating">
        <NumberStepper value={gracePeriod} onChange={setGracePeriod} min={0} max={7} suffix="d" />
      </SettingsRow>
      <SettingsRow icon="price_check" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Maximum Fine Limit (₹)" desc="Cap on the total fine amount per book">
        <NumberStepper value={maxFine} onChange={setMaxFine} min={50} max={2000} />
      </SettingsRow>
      {/* Toggle auto-saves via usePersistedState */}
      <SettingsRow icon="calculate" iconColor="#8B5CF6" iconBg="var(--accent-light)" label="Automatic Fine Calculation" desc="Automatically compute fines for overdue books">
        <Toggle id="lib-auto-fine" checked={autoCalc} onChange={v => { setAutoCalcSave(v); showToast(v ? 'Auto fine calculation enabled' : 'Disabled'); }} />
      </SettingsRow>
      <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn-primary" onClick={handleSave}>
          <span className="material-symbols-outlined">save</span> Save Fine Settings
        </button>
      </div>
    </SettingsCard>
  );
}

function LibUserMgmtSection({ userId, showToast }) {
  const [defaultRole, ,setDefaultRoleSave] = usePersistedState(userId, 'umgmt_role',        'student');
  const [autoApprove, ,setAutoApproveSave]  = usePersistedState(userId, 'umgmt_autoApprove', false);
  const [emailVerify, ,setEmailVerifySave]  = usePersistedState(userId, 'umgmt_emailVerify', true);

  return (
    <SettingsCard icon="group" title="User Management Preferences" subtitle="Control how student accounts are handled"
      iconColor="var(--secondary)" iconBg="var(--secondary-container)">
      <SettingsRow icon="person_add" iconColor="var(--secondary)" iconBg="var(--secondary-container)" label="Default User Role" desc="Role assigned to new registrations by default">
        <select className="settings-select" value={defaultRole} onChange={e => { setDefaultRoleSave(e.target.value); showToast('Default role updated'); }}>
          <option value="student">Student</option>
          <option value="librarian">Librarian</option>
        </select>
      </SettingsRow>
      <SettingsRow icon="task_alt" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="Auto-Approve Accounts" desc="Automatically approve new student registrations">
        <Toggle id="lib-auto-approve" checked={autoApprove} onChange={v => { setAutoApproveSave(v); showToast(v ? 'Auto-approval enabled' : 'Manual approval required'); }} />
      </SettingsRow>
      <SettingsRow icon="mark_email_read" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Require Email Verification" desc="Students must verify their email before accessing the library">
        <Toggle id="lib-email-verify" checked={emailVerify} onChange={v => { setEmailVerifySave(v); showToast('Email verification preference updated'); }} />
      </SettingsRow>
      <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-light)' }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Quick User Actions</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '8px 14px' }} onClick={() => showToast('Viewing blocked users...')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>block</span> Manage Blocked Users
          </button>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '8px 14px' }} onClick={() => showToast('Opening permissions panel...')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>manage_accounts</span> User Permissions
          </button>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '8px 14px' }} onClick={() => showToast('Pending approvals: 0')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>pending_actions</span> Pending Approvals
          </button>
        </div>
      </div>
    </SettingsCard>
  );
}

function LibNotifSection({ userId, showToast }) {
  // Each toggle uses its own persisted state → auto-saves on click
  const [emailEnabled,        ,saveEmail]       = usePersistedState(userId, 'notif_email',       true);
  const [returnReminder,      ,saveReturn]       = usePersistedState(userId, 'notif_return',      true);
  const [overdueAlert,        ,saveOverdue]      = usePersistedState(userId, 'notif_overdue',     true);
  const [newUserAlert,        ,saveNewUser]      = usePersistedState(userId, 'notif_newuser',     true);
  const [systemAnnouncements, ,saveSysAnnounce]  = usePersistedState(userId, 'notif_sysannounce', false);

  const rows = [
    { val: emailEnabled,        save: saveEmail,       id: 'lib-n-email',  icon: 'mail',        label: 'Email Notifications',      desc: 'Receive all alerts via email',                              color: 'var(--primary)', bg: 'var(--primary-container)' },
    { val: returnReminder,      save: saveReturn,      id: 'lib-n-return', icon: 'alarm',       label: 'Return Reminder Alerts',   desc: 'Notify students 2 days before due date',                   color: '#10B981',        bg: 'rgba(16,185,129,0.1)' },
    { val: overdueAlert,        save: saveOverdue,     id: 'lib-n-over',   icon: 'warning',     label: 'Overdue Book Alerts',      desc: 'Instant alert when a book becomes overdue',                color: '#EF4444',        bg: 'var(--error-light)' },
    { val: newUserAlert,        save: saveNewUser,     id: 'lib-n-usr',    icon: 'person_add',  label: 'New User Registrations',   desc: 'Get notified when a new student registers',                color: '#D97706',        bg: 'rgba(245,158,11,0.1)' },
    { val: systemAnnouncements, save: saveSysAnnounce, id: 'lib-n-sys',    icon: 'campaign',    label: 'System Announcements',     desc: 'Platform updates and maintenance alerts',                  color: '#8B5CF6',        bg: 'var(--accent-light)' },
  ];

  return (
    <SettingsCard icon="notifications" title="Notification Settings" subtitle="Choose what notifications you want to receive"
      iconColor="var(--warning)" iconBg="var(--warning-light)">
      {rows.map(r => (
        <SettingsRow key={r.id} icon={r.icon} iconColor={r.color} iconBg={r.bg} label={r.label} desc={r.desc}>
          <Toggle id={r.id} checked={r.val} onChange={v => { r.save(v); showToast('Notification preference saved'); }} />
        </SettingsRow>
      ))}
    </SettingsCard>
  );
}

function LibAppearanceSection({ userId, showToast }) {
  const [theme,          ,saveTheme]         = usePersistedState(userId, 'app_theme',         'light');
  const [fontSize,       ,saveFontSize]      = usePersistedState(userId, 'app_fontSize',      'medium');
  const [compactSidebar, ,saveCompactSidebar]= usePersistedState(userId, 'app_compactSidebar', false);
  const [denseLayout,    ,saveDenseLayout]   = usePersistedState(userId, 'app_denseLayout',    false);

  return (
    <>
      <SettingsCard icon="palette" title="Theme" subtitle="Choose your preferred color scheme"
        iconColor="#8B5CF6" iconBg="var(--accent-light)">
        <div className="settings-theme-grid">
          {[
            { id: 'light',  name: 'Light',  bars: ['#2563EB', '#E2E8F0', '#F1F5F9'] },
            { id: 'dark',   name: 'Dark',   bars: ['#3B82F6', '#1E293B', '#0F172A'] },
            { id: 'system', name: 'System', bars: ['#2563EB', '#CBD5E1', '#94A3B8'] },
          ].map(t => (
            <div key={t.id} className={`settings-theme-option${theme === t.id ? ' selected' : ''}`}
              onClick={() => { saveTheme(t.id); applySettingNow(userId, 'app_theme', t.id); showToast(`Theme set to ${t.name}`); }}>
              <div className={`settings-theme-preview settings-theme-preview-${t.id}`}>
                {t.bars.map((c, i) => <div key={i} className="settings-theme-bar" style={{ background: c, width: `${80 - i * 20}%` }} />)}
              </div>
              <span className="settings-theme-name">{t.name}</span>
              {theme === t.id && <span className="material-symbols-outlined filled" style={{ fontSize: 16, color: 'var(--primary)' }}>check_circle</span>}
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard icon="text_fields" title="Display Preferences" subtitle="Adjust text size and layout"
        iconColor="var(--primary)" iconBg="var(--primary-container)">
        <SettingsRow icon="format_size" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Font Size" desc="Choose comfortable reading size">
          <select className="settings-select" value={fontSize} onChange={e => { saveFontSize(e.target.value); applySettingNow(userId, 'app_fontSize', e.target.value); showToast('Font size updated'); }}>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
            <option value="xlarge">Extra Large</option>
          </select>
        </SettingsRow>
        <SettingsRow icon="view_sidebar" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Compact Sidebar" desc="Use a narrower, icon-only sidebar">
          <Toggle id="lib-compact-sidebar" checked={compactSidebar} onChange={v => { saveCompactSidebar(v); applySettingNow(userId, 'app_compactSidebar', v); showToast('Sidebar preference saved'); }} />
        </SettingsRow>
        <SettingsRow icon="density_small" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="Dense Table Layout" desc="Show more rows with less spacing in tables">
          <Toggle id="lib-dense" checked={denseLayout} onChange={v => { saveDenseLayout(v); applySettingNow(userId, 'app_denseLayout', v); showToast('Layout preference saved'); }} />
        </SettingsRow>
      </SettingsCard>
    </>
  );
}

function LibDataSection({ userId, showToast }) {
  const [lang,       ,saveLang]       = usePersistedState(userId, 'gen_lang',       'en');
  const [dateFormat, ,saveDateFormat]  = usePersistedState(userId, 'gen_dateFormat', 'dd/mm/yyyy');
  const [timezone,   ,saveTimezone]    = usePersistedState(userId, 'gen_timezone',   'Asia/Kolkata');

  return (
    <>
      <SettingsCard icon="storage" title="Data & System" subtitle="Backup, restore, and export your library data"
        iconColor="var(--primary)" iconBg="var(--primary-container)">
        {[
          { icon: 'backup',   iconColor: '#10B981', iconBg: 'rgba(16,185,129,0.1)', title: 'Backup Database',     desc: 'Create a full snapshot of all library data', btn: 'backup',  label: 'Backup Now',  style: 'btn-success' },
          { icon: 'restore',  iconColor: '#D97706', iconBg: 'rgba(245,158,11,0.1)', title: 'Restore Data',        desc: 'Restore from a previous backup file',        btn: 'restore', label: 'Choose File', style: 'btn-secondary' },
          { icon: 'download', iconColor: '#8B5CF6', iconBg: 'var(--accent-light)',  title: 'Export Reports (CSV)',desc: 'Download transactions and user data as CSV',  btn: 'export',  label: 'Export',      style: 'btn-secondary' },
        ].map(a => (
          <div key={a.btn} className="settings-action-row">
            <div className="settings-row-left">
              <div className="settings-row-icon" style={{ background: a.iconBg }}>
                <span className="material-symbols-outlined" style={{ color: a.iconColor }}>{a.icon}</span>
              </div>
              <div className="settings-row-info">
                <p className="settings-action-title">{a.title}</p>
                <p className="settings-action-desc">{a.desc}</p>
              </div>
            </div>
            <button className={a.style} style={{ fontSize: 12, padding: '8px 16px' }} onClick={() => showToast(`${a.title} initiated...`)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{a.icon}</span> {a.label}
            </button>
          </div>
        ))}
      </SettingsCard>

      <SettingsCard icon="computer" title="System Information" subtitle="Current application and environment details"
        iconColor="var(--text-muted)" iconBg="var(--surface-3)">
        <div className="settings-sysinfo">
          {[
            { k: 'Application', v: 'Bibliotech LMS' },
            { k: 'Version',     v: 'v2.0.0' },
            { k: 'Backend',     v: 'Node.js 20 + Express 5' },
            { k: 'Database',    v: 'MongoDB 7.0' },
            { k: 'Environment', v: 'Production' },
            { k: 'Server Uptime', v: '14h 22m' },
            { k: 'Last Backup', v: 'Jun 15, 2026 — 11:00 PM' },
          ].map(r => (
            <div key={r.k} className="settings-sysinfo-row">
              <span className="settings-sysinfo-key">{r.k}</span>
              <span className="settings-sysinfo-val">{r.v}</span>
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard icon="language" title="General" subtitle="Regional and language preferences"
        iconColor="var(--secondary)" iconBg="var(--secondary-container)">
        <SettingsRow icon="translate" iconColor="var(--secondary)" iconBg="var(--secondary-container)" label="Language" desc="Select the display language">
          <select className="settings-select" value={lang} onChange={e => { saveLang(e.target.value); showToast('Language updated'); }}>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="mr">Marathi</option>
            <option value="ta">Tamil</option>
          </select>
        </SettingsRow>
        <SettingsRow icon="calendar_month" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Date Format" desc="How dates are displayed across the app">
          <select className="settings-select" value={dateFormat} onChange={e => { saveDateFormat(e.target.value); showToast('Date format updated'); }}>
            <option value="dd/mm/yyyy">DD/MM/YYYY</option>
            <option value="mm/dd/yyyy">MM/DD/YYYY</option>
            <option value="yyyy-mm-dd">YYYY-MM-DD</option>
          </select>
        </SettingsRow>
        <SettingsRow icon="schedule" iconColor="#8B5CF6" iconBg="var(--accent-light)" label="Time Zone" desc="Used for due dates and timestamps">
          <select className="settings-select" value={timezone} onChange={e => { saveTimezone(e.target.value); showToast('Time zone updated'); }}>
            <option value="Asia/Kolkata">IST (UTC+5:30)</option>
            <option value="UTC">UTC</option>
            <option value="America/New_York">EST (UTC-5)</option>
          </select>
        </SettingsRow>
      </SettingsCard>
    </>
  );
}

function LibHelpSection({ showToast }) {
  const [openFaq, setOpenFaq] = useState(null);
  const faqs = [
    { q: 'How do I issue a book to a student?',         a: 'Go to "Issue & Return" from the sidebar. Search for the student and book, then click "Issue Book". The system will record the transaction automatically.' },
    { q: 'How are fines calculated?',                   a: 'Fines are calculated based on your Fine Management settings — typically per day after the grace period ends. You can set the daily rate, grace period, and maximum cap in Fine Management.' },
    { q: 'Can I export all student records?',           a: 'Yes! Go to Data & System settings and click "Export Reports (CSV)" to download a full export of transactions, users, and book records.' },
    { q: 'How do I configure max books per student?',   a: 'Navigate to Library Configuration settings and adjust the "Max Books per Student" stepper to your desired limit.' },
    { q: 'What happens when I enable 2FA?',             a: 'You\'ll be prompted to set up an authenticator app. Once enabled, logging in will require both your password and a 6-digit code from the app.' },
  ];

  return (
    <SettingsCard icon="help" title="Help & Support" subtitle="Frequently asked questions and support options"
      iconColor="var(--primary)" iconBg="var(--primary-container)">
      {faqs.map((f, i) => (
        <div key={i} className="settings-faq-item">
          <button className="settings-faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
            <span>{f.q}</span>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--text-muted)', flexShrink: 0, transition: 'transform 0.2s', transform: openFaq === i ? 'rotate(180deg)' : '' }}>expand_more</span>
          </button>
          {openFaq === i && <p className="settings-faq-answer">{f.a}</p>}
        </div>
      ))}
      <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn-secondary" style={{ fontSize: 13 }} onClick={() => showToast('Opening support chat...')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chat</span> Contact Support
        </button>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('About: Bibliotech LMS v2.0')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>info</span> About App
        </button>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('Opening privacy policy...')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>policy</span> Privacy & Terms
        </button>
      </div>
    </SettingsCard>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STUDENT SECTIONS
═══════════════════════════════════════════════════════════════ */

function StuProfileSection({ user, userId, showToast, onProfileUpdate }) {
  const [name,  setName]  = useState(() => getSaved(userId, 'profile_name',  user?.name  || ''));
  const [email, setEmail] = useState(() => getSaved(userId, 'profile_email', user?.email || ''));
  const [phone, setPhone] = useState(() => getSaved(userId, 'profile_phone', '+91 98765 43210'));
  const studentId = user?.studentId || 'STU-001';
  const initials = name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'ST';

  const handleSave = () => {
    persist(userId, { profile_name: name, profile_email: email, profile_phone: phone });
    onProfileUpdate({ name, email });
    showToast('Profile updated successfully!');
  };

  return (
    <SettingsCard icon="person" title="Profile Information" subtitle="Update your personal details">
      <div className="settings-profile-hero">
        <div className="settings-avatar-wrap">
          <div className="settings-avatar" style={{ background: 'linear-gradient(135deg, var(--secondary), #0EA5E9)' }}>{initials}</div>
          <button className="settings-avatar-edit-btn" style={{ background: 'var(--secondary)' }} onClick={() => showToast('Profile picture upload coming soon!')}>
            <span className="material-symbols-outlined">photo_camera</span>
          </button>
        </div>
        <div className="settings-profile-info">
          <p className="settings-profile-name">{name || 'Student'}</p>
          <div className="settings-profile-meta">
            <span><span className="material-symbols-outlined">mail</span>{email}</span>
            <span><span className="material-symbols-outlined">badge</span>ID: {studentId}</span>
            <span><span className="material-symbols-outlined">school</span>Student</span>
          </div>
        </div>
      </div>
      <div className="settings-form-grid">
        <div className="settings-form-group">
          <label className="settings-form-label">Full Name</label>
          <input className="settings-form-input" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Student ID</label>
          <input className="settings-form-input" value={studentId} disabled />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Email Address</label>
          <input className="settings-form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="settings-form-group">
          <label className="settings-form-label">Phone Number</label>
          <input className="settings-form-input" type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
        </div>
      </div>
      <div className="settings-form-footer">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Changes saved to local storage</span>
        <button className="btn-primary" onClick={handleSave}>
          <span className="material-symbols-outlined">save</span> Save Changes
        </button>
      </div>
    </SettingsCard>
  );
}

function StuSecuritySection({ showToast }) {
  const [newPw,     setNewPw]     = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [currentPw, setCurrentPw] = useState('');

  const loginHistory = [
    { device: 'Chrome on Windows', location: 'Pune, India', time: 'Jun 16, 2026 — 9:58 AM', current: true },
    { device: 'Mobile — Safari',   location: 'Pune, India', time: 'Jun 12, 2026 — 7:14 PM', current: false },
  ];

  const handleChangePassword = () => {
    if (!currentPw)         { showToast('Enter your current password', 'error'); return; }
    if (newPw.length < 8)   { showToast('New password must be at least 8 characters', 'error'); return; }
    if (newPw !== confirmPw){ showToast('Passwords do not match', 'error'); return; }
    setCurrentPw(''); setNewPw(''); setConfirmPw('');
    showToast('Password changed!');
  };

  return (
    <>
      <SettingsCard icon="lock" title="Change Password" subtitle="Keep your account secure"
        iconColor="#8B5CF6" iconBg="var(--accent-light)">
        <div className="settings-form-grid single" style={{ gridTemplateColumns: '1fr' }}>
          <div className="settings-form-group">
            <label className="settings-form-label">Current Password</label>
            <input className="settings-form-input" type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="••••••••" />
          </div>
          <div className="settings-form-group">
            <label className="settings-form-label">New Password</label>
            <input className="settings-form-input" type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min. 8 characters" />
            <PwStrengthBar password={newPw} />
          </div>
          <div className="settings-form-group">
            <label className="settings-form-label">Confirm Password</label>
            <input className="settings-form-input" type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Repeat new password" />
            {confirmPw && newPw !== confirmPw && <p style={{ fontSize: 11, color: 'var(--error)', marginTop: 4 }}>Passwords don't match</p>}
          </div>
        </div>
        <div className="settings-form-footer">
          <span />
          <button className="btn-primary" onClick={handleChangePassword}>
            <span className="material-symbols-outlined">lock_reset</span> Update Password
          </button>
        </div>
      </SettingsCard>

      <SettingsCard icon="history" title="Login Activity" subtitle="Recent sessions on your account"
        iconColor="var(--warning)" iconBg="var(--warning-light)">
        <div style={{ overflowX: 'auto' }}>
          <table className="settings-login-table">
            <thead><tr><th>Device</th><th>Location</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>
              {loginHistory.map((h, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{h.device}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{h.location}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{h.time}</td>
                  <td>{h.current ? <span className="badge active">Current</span> : <span className="badge returned">Past</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border-light)' }}>
          <button className="btn-danger" style={{ fontSize: 13 }} onClick={() => showToast('Logged out from all other devices')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>logout</span> Logout All Devices
          </button>
        </div>
      </SettingsCard>
    </>
  );
}

function StuNotifSection({ userId, showToast }) {
  const [dueDateReminders,   ,saveDue]   = usePersistedState(userId, 'snotif_due',         true);
  const [availabilityAlerts, ,saveAvail] = usePersistedState(userId, 'snotif_avail',       true);
  const [reservationUpdates, ,saveRes]   = usePersistedState(userId, 'snotif_res',         true);
  const [newArrivals,        ,saveNew]   = usePersistedState(userId, 'snotif_new',         false);
  const [emailNotifs,        ,saveEmail] = usePersistedState(userId, 'snotif_email',       true);
  const [inAppNotifs,        ,saveInApp] = usePersistedState(userId, 'snotif_inapp',       true);

  const rows = [
    { val: dueDateReminders,   save: saveDue,   id: 'sn-due',   icon: 'alarm',                label: 'Due Date Reminders',         desc: 'Alerts before your books are due',                         color: '#D97706',        bg: 'rgba(245,158,11,0.1)' },
    { val: availabilityAlerts, save: saveAvail, id: 'sn-avail', icon: 'notifications_active',  label: 'Book Availability Alerts',   desc: 'Notify when a wishlisted book becomes available',           color: '#10B981',        bg: 'rgba(16,185,129,0.1)' },
    { val: reservationUpdates, save: saveRes,   id: 'sn-res',   icon: 'bookmark_added',        label: 'Reservation Updates',        desc: 'Status changes on your reservations',                      color: '#8B5CF6',        bg: 'var(--accent-light)' },
    { val: newArrivals,        save: saveNew,   id: 'sn-new',   icon: 'new_releases',          label: 'New Arrival Notifications',  desc: 'Updates when new books are added to the library',          color: 'var(--primary)', bg: 'var(--primary-container)' },
    { val: emailNotifs,        save: saveEmail, id: 'sn-email', icon: 'mail',                  label: 'Email Notifications',        desc: 'Receive alerts via email',                                 color: 'var(--primary)', bg: 'var(--primary-container)' },
    { val: inAppNotifs,        save: saveInApp, id: 'sn-inapp', icon: 'notifications',         label: 'In-App Notifications',       desc: 'Show notification badges inside the app',                  color: '#EF4444',        bg: 'var(--error-light)' },
  ];

  return (
    <SettingsCard icon="notifications" title="Notification Preferences" subtitle="Manage how and when you are notified"
      iconColor="var(--warning)" iconBg="var(--warning-light)">
      {rows.map(r => (
        <SettingsRow key={r.id} icon={r.icon} iconColor={r.color} iconBg={r.bg} label={r.label} desc={r.desc}>
          <Toggle id={r.id} checked={r.val} onChange={v => { r.save(v); showToast('Notification preference saved'); }} />
        </SettingsRow>
      ))}
    </SettingsCard>
  );
}

function StuReadingSection({ userId, showToast }) {
  const [genres,      ,saveGenres]      = usePersistedState(userId, 'read_genres',  ['Fiction', 'Science', 'Technology']);
  const [authors,     ,saveAuthors]     = usePersistedState(userId, 'read_authors', ['Robert C. Martin', 'James Clear']);
  const [readingGoal, ,saveReadingGoal] = usePersistedState(userId, 'read_goal',    12);
  const [defaultSort, ,saveSort]        = usePersistedState(userId, 'read_sort',    'title');
  const [booksRead]                     = useState(7); // would come from backend

  const removeGenre  = g => { const next = genres.filter(x => x !== g);  saveGenres(next);  showToast(`Removed "${g}"`); };
  const addGenre     = () => { const g = prompt('Enter a genre to add:');   if (g && !genres.includes(g))   saveGenres([...genres, g]); };
  const removeAuthor = a => { const next = authors.filter(x => x !== a); saveAuthors(next); showToast('Author removed'); };
  const addAuthor    = () => { const a = prompt('Enter author name:');      if (a && !authors.includes(a))  saveAuthors([...authors, a]); };

  return (
    <>
      <SettingsCard icon="auto_stories" title="Reading Preferences" subtitle="Personalize your library experience"
        iconColor="var(--secondary)" iconBg="var(--secondary-container)">
        <SettingsRow icon="sort" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Default Search Filter" desc="How books are sorted in the catalog by default">
          <select className="settings-select" value={defaultSort} onChange={e => { saveSort(e.target.value); showToast('Sort preference saved'); }}>
            <option value="title">Title A–Z</option>
            <option value="author">Author</option>
            <option value="category">Category</option>
            <option value="available">Available First</option>
            <option value="newest">Newest</option>
          </select>
        </SettingsRow>

        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-light)' }}>
          <p className="settings-form-label" style={{ marginBottom: 10 }}>Favorite Genres</p>
          <div className="settings-tags">
            {genres.map(g => (
              <span key={g} className="settings-tag">
                {g}
                <button onClick={() => removeGenre(g)}><span className="material-symbols-outlined">close</span></button>
              </span>
            ))}
            <button className="settings-tag-add" onClick={addGenre}>
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>add</span> Add
            </button>
          </div>
        </div>

        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-light)' }}>
          <p className="settings-form-label" style={{ marginBottom: 10 }}>Preferred Authors</p>
          <div className="settings-tags">
            {authors.map(a => (
              <span key={a} className="settings-tag" style={{ background: 'var(--secondary-container)', color: 'var(--secondary)' }}>
                {a}
                <button style={{ color: 'var(--secondary)' }} onClick={() => removeAuthor(a)}><span className="material-symbols-outlined">close</span></button>
              </span>
            ))}
            <button className="settings-tag-add" onClick={addAuthor}>
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>add</span> Add
            </button>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard icon="track_changes" title="Reading Goals" subtitle="Set your annual reading target"
        iconColor="#D97706" iconBg="rgba(245,158,11,0.1)">
        <div className="settings-goal-bar-wrap">
          <div className="settings-goal-bar-header">
            <span style={{ color: 'var(--text-muted)' }}>Progress</span>
            <span style={{ color: 'var(--primary)' }}>{booksRead} / {readingGoal} books</span>
          </div>
          <div className="settings-goal-bar-bg">
            <div className="settings-goal-bar-fill" style={{ width: `${Math.min(100, (booksRead / readingGoal) * 100)}%` }} />
          </div>
        </div>
        {/* Stepper auto-saves goal immediately */}
        <SettingsRow icon="flag" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Annual Reading Goal" desc="Number of books you aim to read this year">
          <NumberStepper value={readingGoal} onChange={v => { saveReadingGoal(v); showToast('Reading goal updated!'); }} min={1} max={100} />
        </SettingsRow>
      </SettingsCard>
    </>
  );
}

function StuLibraryPrefSection({ showToast }) {
  const stats = [
    { label: 'Total Borrowed', value: 12 },
    { label: 'Returned',       value: 9  },
    { label: 'Overdue',        value: 1  },
    { label: 'Fines Paid',     value: '₹25' },
  ];

  return (
    <SettingsCard icon="library_books" title="Library Preferences & Activity" subtitle="Your borrowing stats and saved collections"
      iconColor="var(--primary)" iconBg="var(--primary-container)">
      <div className="settings-stat-chips">
        {stats.map(s => (
          <div key={s.label} className="settings-stat-chip">
            <span className="settings-stat-chip-value">{s.value}</span>
            <span className="settings-stat-chip-label">{s.label}</span>
          </div>
        ))}
      </div>
      {[
        { icon: 'bookmark',       color: '#8B5CF6',        bg: 'var(--accent-light)',         title: 'Manage Wishlist',      desc: 'View and remove books from your saved list',         btn: 'Open Wishlist' },
        { icon: 'history',        color: '#10B981',        bg: 'rgba(16,185,129,0.1)',        title: 'Borrowing History',    desc: 'Complete record of all your borrowed books',         btn: 'View History' },
        { icon: 'receipt_long',   color: '#D97706',        bg: 'rgba(245,158,11,0.1)',        title: 'Fine History',         desc: 'View all fines incurred and payments made',          btn: 'View Fines' },
        { icon: 'event_available',color: 'var(--primary)', bg: 'var(--primary-container)',    title: 'Reservation History',  desc: 'See all your past and active reservations',          btn: 'View Reservations' },
      ].map(a => (
        <div key={a.title} className="settings-action-row">
          <div className="settings-row-left">
            <div className="settings-row-icon" style={{ background: a.bg }}>
              <span className="material-symbols-outlined" style={{ color: a.color }}>{a.icon}</span>
            </div>
            <div className="settings-row-info">
              <p className="settings-action-title">{a.title}</p>
              <p className="settings-action-desc">{a.desc}</p>
            </div>
          </div>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '7px 14px' }} onClick={() => showToast(`Opening ${a.title}...`)}>
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>open_in_new</span> {a.btn}
          </button>
        </div>
      ))}
    </SettingsCard>
  );
}

function StuAppearanceSection({ userId, showToast }) {
  const [theme,         ,saveTheme]        = usePersistedState(userId, 'sapp_theme',         'light');
  const [lang,          ,saveLang]         = usePersistedState(userId, 'sapp_lang',          'en');
  const [fontSize,      ,saveFontSize]     = usePersistedState(userId, 'sapp_fontSize',      'medium');
  const [highContrast,  ,saveHighContrast] = usePersistedState(userId, 'sapp_highContrast',  false);
  const [reducedMotion, ,saveReducedMotion]= usePersistedState(userId, 'sapp_reducedMotion', false);

  return (
    <>
      <SettingsCard icon="palette" title="Appearance" subtitle="Theme and display preferences"
        iconColor="#8B5CF6" iconBg="var(--accent-light)">
        <div className="settings-theme-grid">
          {[
            { id: 'light',  name: 'Light',  bars: ['#2563EB', '#E2E8F0', '#F1F5F9'] },
            { id: 'dark',   name: 'Dark',   bars: ['#3B82F6', '#1E293B', '#0F172A'] },
            { id: 'system', name: 'System', bars: ['#2563EB', '#CBD5E1', '#94A3B8'] },
          ].map(t => (
            <div key={t.id} className={`settings-theme-option${theme === t.id ? ' selected' : ''}`}
              onClick={() => { saveTheme(t.id); applySettingNow(userId, 'sapp_theme', t.id); showToast(`Theme set to ${t.name}`); }}>
              <div className={`settings-theme-preview settings-theme-preview-${t.id}`}>
                {t.bars.map((c, i) => <div key={i} className="settings-theme-bar" style={{ background: c, width: `${80 - i * 20}%` }} />)}
              </div>
              <span className="settings-theme-name">{t.name}</span>
              {theme === t.id && <span className="material-symbols-outlined filled" style={{ fontSize: 16, color: 'var(--primary)' }}>check_circle</span>}
            </div>
          ))}
        </div>
        <SettingsRow icon="format_size" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Font Size" desc="Adjust text size for readability">
          <select className="settings-select" value={fontSize} onChange={e => { saveFontSize(e.target.value); applySettingNow(userId, 'sapp_fontSize', e.target.value); showToast('Font size updated'); }}>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </SettingsRow>
        <SettingsRow icon="translate" iconColor="var(--secondary)" iconBg="var(--secondary-container)" label="Language" desc="App display language">
          <select className="settings-select" value={lang} onChange={e => { saveLang(e.target.value); showToast('Language updated'); }}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="mr">मराठी</option>
          </select>
        </SettingsRow>
      </SettingsCard>

      <SettingsCard icon="accessibility" title="Accessibility" subtitle="Make the app more comfortable to use"
        iconColor="#10B981" iconBg="rgba(16,185,129,0.1)">
        <SettingsRow icon="contrast" iconColor="#10B981" iconBg="rgba(16,185,129,0.1)" label="High Contrast Mode" desc="Increase contrast for better readability">
          <Toggle id="stu-hc" checked={highContrast} onChange={v => { saveHighContrast(v); applySettingNow(userId, 'sapp_highContrast', v); showToast('High contrast mode ' + (v ? 'on' : 'off')); }} />
        </SettingsRow>
        <SettingsRow icon="motion_photos_off" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" label="Reduce Motion" desc="Minimize animations and transitions">
          <Toggle id="stu-motion" checked={reducedMotion} onChange={v => { saveReducedMotion(v); applySettingNow(userId, 'sapp_reducedMotion', v); showToast('Motion preference updated'); }} />
        </SettingsRow>
      </SettingsCard>
    </>
  );
}

function StuPrivacySection({ userId, showToast }) {
  const [profilePublic, ,saveProfilePublic] = usePersistedState(userId, 'priv_profilePublic', false);
  const [shareData,     ,saveShareData]     = usePersistedState(userId, 'priv_shareData',     true);

  return (
    <SettingsCard icon="privacy_tip" title="Privacy" subtitle="Control your data and visibility"
      iconColor="#8B5CF6" iconBg="var(--accent-light)">
      <SettingsRow icon="visibility" iconColor="#8B5CF6" iconBg="var(--accent-light)" label="Profile Visibility" desc="Allow the librarian to view your full reading history">
        <Toggle id="stu-vis" checked={profilePublic} onChange={v => { saveProfilePublic(v); showToast('Visibility preference saved'); }} />
      </SettingsRow>
      <SettingsRow icon="share" iconColor="var(--primary)" iconBg="var(--primary-container)" label="Data Sharing" desc="Allow anonymized data to improve library services">
        <Toggle id="stu-share" checked={shareData} onChange={v => { saveShareData(v); showToast('Data sharing preference updated'); }} />
      </SettingsRow>
      <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-light)' }}>
        <button className="btn-danger" style={{ fontSize: 13 }} onClick={() => {
          if (window.confirm('Are you sure you want to request account deletion? This cannot be undone.')) showToast('Account deletion request submitted');
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete_forever</span> Request Account Deletion
        </button>
      </div>
    </SettingsCard>
  );
}

function StuHelpSection({ showToast }) {
  const [openFaq, setOpenFaq] = useState(null);
  const faqs = [
    { q: 'How do I borrow a book?',             a: 'Go to the Book Catalog, find the book you want, and click "Request to Borrow". A librarian will approve and issue the book to you.' },
    { q: 'What happens if I return a book late?',a: 'A fine is applied per day after the due date, following the configured grace period. You can see your fine history in Library Preferences.' },
    { q: 'How do I renew a borrowed book?',      a: 'Go to "My Books" and look for the renewal option next to your borrowed book. Renewals depend on the librarian\'s configuration.' },
    { q: 'How do I add books to my wishlist?',   a: 'From the Book Catalog, click the heart icon on any book to add it to your wishlist. You can view and manage your wishlist from the sidebar.' },
    { q: 'Can I change my student ID?',          a: 'Student IDs are assigned by the system and cannot be changed. Please contact the librarian if there\'s an error in your ID.' },
  ];

  return (
    <SettingsCard icon="help" title="Help & Support" subtitle="Get answers and reach out to us"
      iconColor="var(--primary)" iconBg="var(--primary-container)">
      {faqs.map((f, i) => (
        <div key={i} className="settings-faq-item">
          <button className="settings-faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
            <span>{f.q}</span>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--text-muted)', flexShrink: 0, transition: 'transform 0.2s', transform: openFaq === i ? 'rotate(180deg)' : '' }}>expand_more</span>
          </button>
          {openFaq === i && <p className="settings-faq-answer">{f.a}</p>}
        </div>
      ))}
      <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn-secondary" style={{ fontSize: 13 }} onClick={() => showToast('Opening librarian chat...')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>support_agent</span> Contact Librarian
        </button>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('Submitting issue report...')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>bug_report</span> Report an Issue
        </button>
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('Bibliotech LMS v2.0')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>info</span> About App
        </button>
      </div>
    </SettingsCard>
  );
}

/* ─── NAV CONFIGS ─────────────────────────────────────────────── */
const LIBRARIAN_NAV = [
  { section: 'Account', items: [
    { id: 'profile',    icon: 'person',        label: 'Profile' },
    { id: 'security',   icon: 'lock',          label: 'Security' },
  ]},
  { section: 'Library', items: [
    { id: 'libconfig',  icon: 'library_books', label: 'Library Config' },
    { id: 'fines',      icon: 'payments',      label: 'Fine Management' },
    { id: 'usermgmt',   icon: 'group',         label: 'User Management' },
  ]},
  { section: 'Preferences', items: [
    { id: 'notifs',     icon: 'notifications', label: 'Notifications' },
    { id: 'appearance', icon: 'palette',       label: 'Appearance' },
  ]},
  { section: 'System', items: [
    { id: 'data',       icon: 'storage',       label: 'Data & System' },
    { id: 'help',       icon: 'help',          label: 'Help & Support' },
  ]},
];

const STUDENT_NAV = [
  { section: 'Account', items: [
    { id: 'profile',    icon: 'person',        label: 'Profile' },
    { id: 'security',   icon: 'lock',          label: 'Security' },
  ]},
  { section: 'Preferences', items: [
    { id: 'notifs',     icon: 'notifications', label: 'Notifications' },
    { id: 'reading',    icon: 'auto_stories',  label: 'Reading Prefs' },
    { id: 'libprefs',   icon: 'library_books', label: 'Library Prefs' },
  ]},
  { section: 'Display', items: [
    { id: 'appearance', icon: 'palette',       label: 'Appearance' },
    { id: 'privacy',    icon: 'privacy_tip',   label: 'Privacy' },
  ]},
  { section: 'Support', items: [
    { id: 'help',       icon: 'help',          label: 'Help & Support' },
  ]},
];

const SECTION_META = {
  profile:    { title: 'Profile',              desc: 'Manage your personal information and contact details.' },
  security:   { title: 'Account & Security',   desc: 'Password, two-factor auth, and login history.' },
  libconfig:  { title: 'Library Configuration',desc: 'Set borrowing limits, durations, and renewal policies.' },
  fines:      { title: 'Fine Management',      desc: 'Configure late-return penalties and grace periods.' },
  usermgmt:   { title: 'User Management',      desc: 'Manage student accounts, roles, and permissions.' },
  notifs:     { title: 'Notifications',        desc: 'Choose which alerts you want to receive.' },
  appearance: { title: 'Appearance',           desc: 'Theme, font size, and layout preferences.' },
  data:       { title: 'Data & System',        desc: 'Backup, export, and system information.' },
  help:       { title: 'Help & Support',       desc: 'FAQs, support contact, and app information.' },
  reading:    { title: 'Reading Preferences',  desc: 'Favourite genres, authors, and reading goals.' },
  libprefs:   { title: 'Library Preferences',  desc: 'Wishlist, borrowing history, and activity stats.' },
  privacy:    { title: 'Privacy',              desc: 'Control profile visibility and data sharing.' },
};

/* ─── MAIN COMPONENT ──────────────────────────────────────────── */
export default function SettingsPage({ role }) {
  const { user, updateUser } = useAuth();
  const effectiveRole   = role || user?.role || 'student';
  const userId          = user?._id || user?.email || 'guest';
  const navSections     = effectiveRole === 'librarian' ? LIBRARIAN_NAV : STUDENT_NAV;

  // Persist the active tab across refreshes
  const [activeSection, setActiveSection] = useState(
    () => getSaved(userId, 'settings_activeTab', 'profile')
  );
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleTabChange = (id) => {
    setActiveSection(id);
    persist(userId, { settings_activeTab: id });
  };

  /* Update AuthContext user — immediately reflects in Sidebar & TopBar */
  const handleProfileUpdate = useCallback(({ name, email }) => {
    updateUser({ name, email });
  }, [updateUser]);

  const meta = SECTION_META[activeSection] || {};

  const sharedProps = { userId, showToast };

  const renderContent = () => {
    if (effectiveRole === 'librarian') {
      switch (activeSection) {
        case 'profile':    return <LibProfileSection    user={user} onProfileUpdate={handleProfileUpdate} {...sharedProps} />;
        case 'security':   return <LibSecuritySection   {...sharedProps} />;
        case 'libconfig':  return <LibLibraryConfigSection {...sharedProps} />;
        case 'fines':      return <LibFineSection       {...sharedProps} />;
        case 'usermgmt':   return <LibUserMgmtSection   {...sharedProps} />;
        case 'notifs':     return <LibNotifSection      {...sharedProps} />;
        case 'appearance': return <LibAppearanceSection {...sharedProps} />;
        case 'data':       return <LibDataSection       {...sharedProps} />;
        case 'help':       return <LibHelpSection       showToast={showToast} />;
        default:           return <LibProfileSection    user={user} onProfileUpdate={handleProfileUpdate} {...sharedProps} />;
      }
    } else {
      switch (activeSection) {
        case 'profile':    return <StuProfileSection    user={user} onProfileUpdate={handleProfileUpdate} {...sharedProps} />;
        case 'security':   return <StuSecuritySection   showToast={showToast} />;
        case 'notifs':     return <StuNotifSection      {...sharedProps} />;
        case 'reading':    return <StuReadingSection    {...sharedProps} />;
        case 'libprefs':   return <StuLibraryPrefSection showToast={showToast} />;
        case 'appearance': return <StuAppearanceSection {...sharedProps} />;
        case 'privacy':    return <StuPrivacySection    {...sharedProps} />;
        case 'help':       return <StuHelpSection       showToast={showToast} />;
        default:           return <StuProfileSection    user={user} onProfileUpdate={handleProfileUpdate} {...sharedProps} />;
      }
    }
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar role={effectiveRole} />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <div style={{ padding: '32px 36px 12px', borderBottom: '1px solid var(--border-light)' }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, fontFamily: 'var(--font-heading)', margin: 0 }}>Settings</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
              Manage your account preferences and configurations.
            </p>
          </div>

          <div className="settings-root">
            {/* Settings Sidebar Nav */}
            <nav className="settings-sidebar custom-scrollbar">
              {navSections.map(sec => (
                <div key={sec.section} className="settings-nav-section">
                  <p className="settings-nav-section-title">{sec.section}</p>
                  {sec.items.map(item => (
                    <button
                      key={item.id}
                      id={`settings-nav-${item.id}`}
                      className={`settings-nav-item${activeSection === item.id ? ' active' : ''}`}
                      onClick={() => handleTabChange(item.id)}
                    >
                      <span className={`material-symbols-outlined${activeSection === item.id ? ' filled' : ''}`}>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>
              ))}
            </nav>

            {/* Main Content */}
            <div className="settings-main">
              <div className="settings-section-header">
                <h2 className="settings-section-title">{meta.title}</h2>
                <p className="settings-section-desc">{meta.desc}</p>
              </div>
              <div key={activeSection} className="fade-in">
                {renderContent()}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`settings-toast ${toast.type}`}>
          <span className="material-symbols-outlined filled">
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
