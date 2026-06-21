import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const [role, setRole]       = useState('student');  // 'student' | 'librarian'
  const [view, setView]       = useState('login');    // 'login' | 'signup'
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [name, setName]       = useState('');
  const [idField, setIdField] = useState('');
  const [confirm, setConfirm] = useState('');
  const [remember, setRemember] = useState(false);
  const [terms, setTerms]     = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register, loginAsGuest } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password, role);
      if (role && user.role !== role) {
        setError(`This account is registered as ${user.role}. Please switch to the ${user.role} login or use the correct ${role} credentials.`);
        setLoading(false);
        return;
      }
      navigate(user.role === 'librarian' ? '/librarian' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (!terms) { setError('Please accept the terms of service.'); return; }
    setLoading(true);
    try {
      const payload = { name, email, password, role,
        ...(role === 'student' ? { studentId: idField } : { staffId: idField }) };
      const user = await register(payload);
      navigate(user.role === 'librarian' ? '/librarian' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Decorative blobs */}
      <div className="blob blob-1" />
      <div className="blob blob-2" />

      <div className="login-card fade-in">
        {/* LEFT PANEL */}
        <div className="login-left-panel">
          <div className="lp-orb-panel" />

          <div className="panel-brand">
            <div className="panel-logo">
              <span className="material-symbols-outlined filled">local_library</span>
              <span className="panel-logo-text">Bibliotech</span>
            </div>
            <h2 className="panel-headline">Your Gateway to Knowledge</h2>
            <p className="panel-sub">Access thousands of books, manage borrowings, and stay on top of your reading journey.</p>
          </div>

          <div className="panel-features">
            {[
              { icon: 'search', text: 'Search 25,000+ books instantly' },
              { icon: 'notifications_active', text: 'Smart due-date reminders' },
              { icon: 'analytics', text: 'Track your reading progress' },
            ].map(f => (
              <div key={f.text} className="panel-feature">
                <div className="panel-feature-icon">
                  <span className="material-symbols-outlined filled">{f.icon}</span>
                </div>
                <span className="panel-feature-text">{f.text}</span>
              </div>
            ))}
          </div>

          <div className="panel-stats">
            {[{ n: '25k+', l: 'Books' }, { n: '8.5k+', l: 'Students' }, { n: '98%', l: 'Satisfaction' }].map(s => (
              <div key={s.l} className="panel-stat">
                <div className="panel-stat-num">{s.n}</div>
                <div className="panel-stat-label">{s.l}</div>
              </div>
            ))}
          </div>
        </div>


        {/* RIGHT PANEL */}
        <div className="login-right-panel">
          {/* Role Toggle */}
          <div className="role-toggle">
            <div className="role-pill" style={{ transform: role === 'librarian' ? 'translateX(100%)' : 'translateX(0)' }} />
            <button
              className={`role-btn ${role === 'student' ? 'active' : ''}`}
              onClick={() => setRole('student')}
              type="button"
            >Student</button>
            <button
              className={`role-btn ${role === 'librarian' ? 'active' : ''}`}
              onClick={() => setRole('librarian')}
              type="button"
            >Librarian</button>
          </div>

          {/* Error */}
          {error && <div className="login-error"><span className="material-symbols-outlined">error</span>{error}</div>}

          {/* LOGIN FORM */}
          {view === 'login' && (
            <form className="auth-form fade-in" onSubmit={handleLogin}>
              <div className="form-header">
                <h2>Welcome back</h2>
                <p>Please enter your details to sign in.</p>
              </div>

              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">mail</span>
                <input className="input-field" type="email" placeholder="Email address"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>

              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">lock</span>
                <input className="input-field" type={showPwd ? 'text' : 'password'}
                  placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" className="pwd-toggle" onClick={() => setShowPwd(p => !p)}>
                  <span className="material-symbols-outlined">{showPwd ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>

              <div className="login-options">
                <label className="checkbox-label">
                  <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                  <span>Remember for 30 days</span>
                </label>
                <a href="#forgot" className="link-primary">Forgot password?</a>
              </div>

              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px' }}
                type="submit" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <div className="divider"><span>Or continue with</span></div>

              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={async () => {
                  setError('');
                  setLoading(true);
                  try {
                    const user = await loginAsGuest(role);
                    navigate(user.role === 'librarian' ? '/librarian' : '/student');
                  } catch (err) {
                    setError('Guest login failed.');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <span className="material-symbols-outlined">person_search</span>
                Continue as Guest
              </button>

              <p className="switch-link">
                Don't have an account?{' '}
                <button type="button" className="link-btn" onClick={() => { setView('signup'); setError(''); }}>
                  Sign up
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP FORM */}
          {view === 'signup' && (
            <form className="auth-form fade-in" onSubmit={handleRegister}>
              <div className="form-header">
                <h2>Create an account</h2>
                <p>Join Bibliotech to access resources.</p>
              </div>

              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">person</span>
                <input className="input-field" type="text" placeholder="Full Name"
                  value={name} onChange={e => setName(e.target.value)} required />
              </div>

              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">mail</span>
                <input className="input-field" type="email" placeholder="Institutional Email"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>

              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">badge</span>
                <input className="input-field" type="text"
                  placeholder={role === 'student' ? 'Student ID' : 'Staff ID'}
                  value={idField} onChange={e => setIdField(e.target.value)} required />
              </div>

              <div className="pwd-grid">
                <div className="input-with-icon">
                  <span className="material-symbols-outlined input-icon">lock</span>
                  <input className="input-field" type="password" placeholder="Password"
                    value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
                <div className="input-with-icon">
                  <span className="material-symbols-outlined input-icon">lock_reset</span>
                  <input className="input-field" type="password" placeholder="Confirm"
                    value={confirm} onChange={e => setConfirm(e.target.value)} required />
                </div>
              </div>

              <label className="checkbox-label">
                <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />
                <span>I agree to the <a href="#terms" className="link-primary">Terms of Service</a> and <a href="#privacy" className="link-primary">Privacy Policy</a>.</span>
              </label>

              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px' }}
                type="submit" disabled={loading}>
                {loading ? 'Creating…' : 'Create Account'}
              </button>

              <p className="switch-link">
                Already have an account?{' '}
                <button type="button" className="link-btn" onClick={() => { setView('login'); setError(''); }}>
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
