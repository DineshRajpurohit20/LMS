import React, { useState, useMemo } from 'react';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import './DashboardLayout.css';
import './HelpPage.css';

/* ── FAQ Data ────────────────────────────────────────────── */
const STUDENT_FAQS = [
  { q: 'How do I borrow a book?', a: 'Browse the catalog, find your desired book, and click "Request to Borrow". A librarian will approve your request and issue the book. You can collect it at the library desk.', category: 'Borrowing' },
  { q: 'What is the maximum number of books I can borrow?', a: 'By default, students can borrow up to 5 books at a time. This limit may vary based on your library\'s policy settings.', category: 'Borrowing' },
  { q: 'How do I check my due dates?', a: 'Go to "My Books" from the sidebar to see all your currently borrowed books along with their due dates and fine status.', category: 'Due Dates' },
  { q: 'What happens if I return a book late?', a: 'A fine of ₹0.50 per day is charged for late returns after the grace period ends. Fines accumulate until the book is returned. You can see your fine balance in My Profile.', category: 'Fines' },
  { q: 'How can I renew a book?', a: 'Visit "My Books" and click the "Renew" button on any eligible book. Renewals may be limited (typically 2 times per book) and are not available for overdue books.', category: 'Borrowing' },
  { q: 'Can I reserve a book that is currently issued?', a: 'Yes! On any book\'s detail page, click "Add to Wishlist" to be notified when it becomes available. The library will hold it for you for a set period.', category: 'Reservations' },
  { q: 'How do I pay a fine?', a: 'Fines can be paid at the library desk during working hours. You can check your outstanding balance in My Profile → Fine Balance section.', category: 'Fines' },
  { q: 'How do I change my password?', a: 'Go to Settings → Security section and use the "Change Password" form. You will need your current password to set a new one.', category: 'Account' },
  { q: 'I forgot my password. What do I do?', a: 'On the login page, click "Forgot Password?" and enter your registered email. You will receive a reset link within a few minutes.', category: 'Account' },
  { q: 'Can I see my reading history?', a: 'Yes! Visit My Profile and scroll to the "Reading History" section to see all books you have returned along with your ratings.', category: 'Account' },
];

const LIBRARIAN_FAQS = [
  { q: 'How do I issue a book to a student?', a: 'Go to "Issue & Return" from the sidebar. Search for the student by name or ID, then search for the book. Click "Issue Book" to create the transaction.', category: 'Operations' },
  { q: 'How are fines calculated automatically?', a: 'Fines are calculated based on Fine Management settings — typically per day after the grace period ends. Enable "Auto Fine Calculation" in Settings → Fine Management.', category: 'Fines' },
  { q: 'How do I add a new book to the catalog?', a: 'Go to "Books" from the sidebar and click "Add New Book". Fill in the title, author, ISBN, category, and stock details, then save.', category: 'Catalog' },
  { q: 'How can I send reminders to students?', a: 'Go to "Borrowers", find the student, and click the mail icon in the Actions column. A confirmation modal will appear where you can add a custom message.', category: 'Operations' },
  { q: 'How do I view all overdue transactions?', a: 'Go to "Issue & Return" and use the status filter to select "Overdue". All overdue books will be listed with borrower details and fine amounts.', category: 'Operations' },
  { q: 'Can I configure maximum books per student?', a: 'Yes! Go to Settings → Library Configuration and adjust the "Max Books per Student" setting using the stepper control.', category: 'Settings' },
  { q: 'How do I export transaction reports?', a: 'Go to Settings → Data & System and click "Export Reports (CSV)" to download a full export of transactions and user data.', category: 'Reports' },
  { q: 'How do I configure fine settings?', a: 'Navigate to Settings → Fine Management. You can set the fine amount per day, grace period, maximum fine limit, and toggle auto-calculation.', category: 'Fines' },
  { q: 'How do I back up the library data?', a: 'Go to Settings → Data & System and click "Backup Now". This creates a full snapshot of all library data that can be restored later.', category: 'Settings' },
  { q: 'Can I approve new student registrations manually?', a: 'Yes! In Settings → User Management, disable "Auto-Approve Accounts". New registrations will then appear in "Pending Approvals" for manual review.', category: 'Users' },
];

/* ── Helper components ───────────────────────────────────── */
function HelpCard({ icon, iconColor = 'var(--primary)', iconBg = 'var(--primary-container)', title, children }) {
  return (
    <div className="help-card card">
      <div className="help-card-header">
        <div className="help-card-icon" style={{ background: iconBg }}>
          <span className="material-symbols-outlined filled" style={{ color: iconColor }}>{icon}</span>
        </div>
        <h3 className="help-card-title">{title}</h3>
      </div>
      <div className="help-card-body">{children}</div>
    </div>
  );
}

function ExpandableSection({ title, icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`help-expandable ${open ? 'open' : ''}`}>
      <button className="help-expandable-header" onClick={() => setOpen(o => !o)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>{icon}</span>
          <span>{title}</span>
        </div>
        <span className="material-symbols-outlined help-expandable-arrow">expand_more</span>
      </button>
      {open && <div className="help-expandable-body">{children}</div>}
    </div>
  );
}

/* ── Main Help Page ──────────────────────────────────────── */
export default function HelpPage({ role = 'student' }) {
  const { user } = useAuth();
  const [toast, setToast] = useState(null);
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaq, setOpenFaq]     = useState(null);
  const [faqCategory, setFaqCategory] = useState('All');

  // Contact form
  const [contactName, setContactName]       = useState(user?.name || '');
  const [contactEmail, setContactEmail]     = useState(user?.email || '');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMsg, setContactMsg]         = useState('');

  // Issue form
  const [issueType, setIssueType]   = useState('bug');
  const [issueDesc, setIssueDesc]   = useState('');

  // Feedback form
  const [feedbackType, setFeedbackType] = useState('feedback');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(0);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const faqs = role === 'librarian' ? LIBRARIAN_FAQS : STUDENT_FAQS;
  const categories = ['All', ...Array.from(new Set(faqs.map(f => f.category)))];

  const filteredFaqs = useMemo(() => {
    return faqs.filter(f => {
      const matchSearch = !faqSearch || f.q.toLowerCase().includes(faqSearch.toLowerCase()) || f.a.toLowerCase().includes(faqSearch.toLowerCase());
      const matchCat = faqCategory === 'All' || f.category === faqCategory;
      return matchSearch && matchCat;
    });
  }, [faqs, faqSearch, faqCategory]);

  const guides = role === 'librarian' ? [
    { step: 1, icon: 'login', title: 'Login & Dashboard', desc: 'Log in with your librarian credentials to access the admin dashboard with statistics and quick actions.' },
    { step: 2, icon: 'menu_book', title: 'Manage Book Catalog', desc: 'Navigate to Books → Add New Book. Fill in book details, set stock, and save to make it available for borrowing.' },
    { step: 3, icon: 'swap_horiz', title: 'Issue & Return Books', desc: 'Use Issue & Return to manage transactions. Search for student and book, then issue or process returns.' },
    { step: 4, icon: 'group', title: 'Manage Borrowers', desc: 'View all registered students, their borrowing history, and send reminders from the Borrowers page.' },
    { step: 5, icon: 'analytics', title: 'Reports & Analytics', desc: 'Check Reports for library-wide statistics, category distributions, and transaction breakdowns.' },
    { step: 6, icon: 'settings', title: 'Configure Settings', desc: 'Customize fine rules, max books, notifications, appearance and system preferences from Settings.' },
  ] : [
    { step: 1, icon: 'login', title: 'Login to Your Account', desc: 'Use your registered email and password to log in. You can also continue as a guest to explore the interface.' },
    { step: 2, icon: 'search', title: 'Browse the Catalog', desc: 'Use the Catalog page to search for books by title, author, or ISBN. Filter by category and availability.' },
    { step: 3, icon: 'bookmark_add', title: 'Request a Book', desc: 'Click "Request to Borrow" on any available book. A librarian will approve and issue it to you.' },
    { step: 4, icon: 'book', title: 'Track My Books', desc: 'Visit "My Books" to see your current borrowings, due dates, and request renewals.' },
    { step: 5, icon: 'history', title: 'View Reading History', desc: 'Check your complete reading history with ratings in My Profile → Reading History.' },
    { step: 6, icon: 'payments', title: 'Pay Fines', desc: 'Check your fine balance in My Profile. Pay dues at the library desk to continue borrowing.' },
  ];

  const tutorials = [
    { title: role === 'librarian' ? 'Issuing & Returning Books' : 'How to Borrow a Book', duration: '3:42', icon: 'play_circle', thumb: '#1e40af' },
    { title: role === 'librarian' ? 'Configuring Fine Settings' : 'Managing Due Dates', duration: '2:15', icon: 'play_circle', thumb: '#7c3aed' },
    { title: role === 'librarian' ? 'Sending Reminders' : 'Using the Catalog Search', duration: '1:58', icon: 'play_circle', thumb: '#059669' },
    { title: role === 'librarian' ? 'Generating Reports' : 'Renewing Books', duration: '4:10', icon: 'play_circle', thumb: '#d97706' },
  ];

  return (
    <div className="dashboard-wrapper">
      <Sidebar role={role} />
      <div className="dashboard-main">
        <TopBar user={user} />
        <main className="dashboard-canvas custom-scrollbar">
          <div className="help-page fade-in">
            {/* ── Page Header ─────────────────────────────── */}
            <section>
              <h1 className="welcome-title">Help & Support</h1>
              <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 15 }}>
                Find answers, guides, and get in touch with our support team.
              </p>
            </section>

            {/* ── Quick Links ──────────────────────────────── */}
            <div className="help-quick-links">
              {[
                { icon: 'quiz', label: 'FAQ', color: 'var(--primary)', href: '#faq' },
                { icon: 'menu_book', label: 'User Guide', color: 'var(--secondary)', href: '#guide' },
                { icon: 'smart_display', label: 'Tutorials', color: '#7c3aed', href: '#tutorials' },
                { icon: 'contact_support', label: 'Contact Us', color: '#D97706', href: '#contact' },
                { icon: 'bug_report', label: 'Report Issue', color: 'var(--error)', href: '#issue' },
                { icon: 'rate_review', label: 'Feedback', color: '#10B981', href: '#feedback' },
              ].map(l => (
                <a key={l.label} href={l.href} className="help-quick-link card">
                  <span className="material-symbols-outlined filled" style={{ fontSize: 28, color: l.color }}>{l.icon}</span>
                  <span className="help-quick-link-label">{l.label}</span>
                </a>
              ))}
            </div>

            {/* ── FAQ ──────────────────────────────────────── */}
            <div id="faq">
              <HelpCard icon="quiz" title="Frequently Asked Questions">
                <div className="help-faq-search-row">
                  <div className="input-with-icon" style={{ flex: 1 }}>
                    <span className="material-symbols-outlined input-icon">search</span>
                    <input
                      className="input-field"
                      placeholder="Search questions..."
                      value={faqSearch}
                      onChange={e => { setFaqSearch(e.target.value); setOpenFaq(null); }}
                    />
                  </div>
                  <div className="help-faq-cats">
                    {categories.map(c => (
                      <button
                        key={c}
                        className={`help-faq-cat-btn ${faqCategory === c ? 'active' : ''}`}
                        onClick={() => setFaqCategory(c)}
                      >{c}</button>
                    ))}
                  </div>
                </div>

                {filteredFaqs.length === 0 ? (
                  <div className="help-empty">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--border)' }}>search_off</span>
                    <p>No FAQs match your search. Try a different keyword.</p>
                  </div>
                ) : (
                  <div className="help-faq-list">
                    {filteredFaqs.map((f, i) => (
                      <div key={i} className={`help-faq-item ${openFaq === i ? 'open' : ''}`}>
                        <button className="help-faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span className="help-faq-num">{String(i + 1).padStart(2, '0')}</span>
                            <span>{f.q}</span>
                          </div>
                          <div style={{ display: 'flex', align: 'center', gap: 8, flexShrink: 0 }}>
                            <span className="help-faq-cat-tag">{f.category}</span>
                            <span className="material-symbols-outlined help-faq-arrow">expand_more</span>
                          </div>
                        </button>
                        {openFaq === i && (
                          <div className="help-faq-answer">
                            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 18, flexShrink: 0, marginTop: 2 }}>info</span>
                            <p>{f.a}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </HelpCard>
            </div>

            {/* ── User Guide ────────────────────────────────── */}
            <div id="guide">
              <HelpCard icon="menu_book" iconColor="var(--secondary)" iconBg="var(--secondary-container)" title="User Guide — Getting Started">
                <div className="help-guide-steps">
                  {guides.map(g => (
                    <div key={g.step} className="help-guide-step">
                      <div className="help-guide-step-num">{g.step}</div>
                      <div className="help-guide-step-icon">
                        <span className="material-symbols-outlined filled" style={{ color: 'var(--primary)', fontSize: 22 }}>{g.icon}</span>
                      </div>
                      <div className="help-guide-step-info">
                        <h4 className="help-guide-step-title">{g.title}</h4>
                        <p className="help-guide-step-desc">{g.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="help-guide-download">
                  <button className="btn-secondary" onClick={() => showToast('User manual download starting...')}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
                    Download Full User Manual (PDF)
                  </button>
                </div>
              </HelpCard>
            </div>

            {/* ── Video Tutorials ───────────────────────────── */}
            <div id="tutorials">
              <HelpCard icon="smart_display" iconColor="#7c3aed" iconBg="rgba(124,58,237,0.1)" title="Video Tutorials">
                <div className="help-tutorials-grid">
                  {tutorials.map((t, i) => (
                    <button key={i} className="help-tutorial-card" onClick={() => showToast(`Opening tutorial: ${t.title}...`)}>
                      <div className="help-tutorial-thumb" style={{ background: `linear-gradient(135deg,${t.thumb},${t.thumb}aa)` }}>
                        <span className="material-symbols-outlined filled" style={{ fontSize: 48, color: 'rgba(255,255,255,0.9)' }}>play_circle</span>
                        <span className="help-tutorial-duration">{t.duration}</span>
                      </div>
                      <div className="help-tutorial-info">
                        <span className="help-tutorial-title">{t.title}</span>
                        <span className="help-tutorial-sub">Watch tutorial</span>
                      </div>
                    </button>
                  ))}
                </div>
              </HelpCard>
            </div>

            {/* ── Two-col: Contact + Live Chat ──────────────── */}
            <div id="contact" className="help-two-col">
              <HelpCard icon="contact_support" iconColor="#D97706" iconBg="rgba(245,158,11,0.1)" title="Contact Support">
                <form className="help-form" onSubmit={e => { e.preventDefault(); if (!contactSubject || !contactMsg) { showToast('Please fill all required fields', 'error'); return; } setContactSubject(''); setContactMsg(''); showToast('Message sent! We\'ll respond within 24 hours.'); }}>
                  <div className="help-form-row">
                    <div className="help-form-group">
                      <label>Your Name</label>
                      <input className="input-field" value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Full name" required />
                    </div>
                    <div className="help-form-group">
                      <label>Email Address</label>
                      <input className="input-field" type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="your@email.com" required />
                    </div>
                  </div>
                  <div className="help-form-group">
                    <label>Subject *</label>
                    <input className="input-field" value={contactSubject} onChange={e => setContactSubject(e.target.value)} placeholder="Brief description of your issue" required />
                  </div>
                  <div className="help-form-group">
                    <label>Message *</label>
                    <textarea className="input-field" rows={5} value={contactMsg} onChange={e => setContactMsg(e.target.value)} placeholder="Describe your issue or question in detail..." required style={{ resize: 'vertical' }} />
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                    Send Message
                  </button>
                </form>
              </HelpCard>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Live Chat */}
                <HelpCard icon="chat" iconColor="var(--secondary)" iconBg="var(--secondary-container)" title="Live Chat">
                  <div className="help-chat-placeholder">
                    <div className="help-chat-status">
                      <span className="help-chat-dot" />
                      <span style={{ fontSize: 13, color: 'var(--secondary)', fontWeight: 600 }}>Support agents online</span>
                    </div>
                    <p className="help-chat-info">
                      Average response time: <strong>Under 5 minutes</strong><br />
                      Available: Mon–Fri, 9 AM – 6 PM IST
                    </p>
                    <button className="btn-success" style={{ width: '100%', justifyContent: 'center' }} onClick={() => showToast('Opening live chat...')}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chat</span>
                      Start Live Chat
                    </button>
                  </div>
                </HelpCard>

                {/* Support Hours */}
                <HelpCard icon="schedule" iconColor="var(--primary)" iconBg="var(--primary-container)" title="Support Hours">
                  <div className="help-hours-list">
                    {[
                      { day: 'Monday – Friday', hours: '9:00 AM – 6:00 PM IST' },
                      { day: 'Saturday', hours: '10:00 AM – 2:00 PM IST' },
                      { day: 'Sunday', hours: 'Closed' },
                      { day: 'Emergency', hours: 'admin@bibliotech.com' },
                    ].map(h => (
                      <div key={h.day} className="help-hours-row">
                        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{h.day}</span>
                        <span style={{ fontSize: 13, color: h.hours === 'Closed' ? 'var(--error)' : 'var(--primary)', fontWeight: 600 }}>{h.hours}</span>
                      </div>
                    ))}
                  </div>
                </HelpCard>
              </div>
            </div>

            {/* ── Report Issue ──────────────────────────────── */}
            <div id="issue">
              <HelpCard icon="bug_report" iconColor="var(--error)" iconBg="var(--error-light)" title="Report an Issue">
                <form className="help-form" onSubmit={e => { e.preventDefault(); if (!issueDesc) { showToast('Please describe the issue', 'error'); return; } setIssueDesc(''); showToast('Issue reported! Ticket #BLT-' + Math.floor(1000 + Math.random() * 9000) + ' created.'); }}>
                  <div className="help-form-group">
                    <label>Issue Type</label>
                    <select className="input-field" value={issueType} onChange={e => setIssueType(e.target.value)} style={{ cursor: 'pointer' }}>
                      <option value="bug">🐞 Bug / Error</option>
                      <option value="ui">🎨 UI / Display Problem</option>
                      <option value="performance">⚡ Performance Issue</option>
                      <option value="data">📊 Data / Record Mismatch</option>
                      <option value="access">🔐 Access / Permission Issue</option>
                      <option value="other">💬 Other</option>
                    </select>
                  </div>
                  <div className="help-form-group">
                    <label>Describe the Issue *</label>
                    <textarea className="input-field" rows={4} value={issueDesc} onChange={e => setIssueDesc(e.target.value)} placeholder="What happened? What did you expect to happen? Steps to reproduce..." required style={{ resize: 'vertical' }} />
                  </div>
                  <div className="help-form-row">
                    <div className="help-form-group">
                      <label>Severity</label>
                      <select className="input-field" style={{ cursor: 'pointer' }}>
                        <option value="low">🟢 Low — Minor inconvenience</option>
                        <option value="medium">🟡 Medium — Affects workflow</option>
                        <option value="high">🔴 High — Cannot use feature</option>
                        <option value="critical">🚨 Critical — System down</option>
                      </select>
                    </div>
                    <div className="help-form-group">
                      <label>Your Email (for updates)</label>
                      <input className="input-field" type="email" defaultValue={user?.email} placeholder="you@example.com" />
                    </div>
                  </div>
                  <button type="submit" className="btn-danger" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>bug_report</span>
                    Submit Issue Report
                  </button>
                </form>
              </HelpCard>
            </div>

            {/* ── Feedback & Feature Request ────────────────── */}
            <div id="feedback">
              <HelpCard icon="rate_review" iconColor="var(--secondary)" iconBg="var(--secondary-container)" title="Feedback & Feature Requests">
                <div className="help-form">
                  <div className="help-form-row">
                    <div className="help-form-group">
                      <label>Type</label>
                      <select className="input-field" value={feedbackType} onChange={e => setFeedbackType(e.target.value)} style={{ cursor: 'pointer' }}>
                        <option value="feedback">💬 General Feedback</option>
                        <option value="feature">✨ Feature Request</option>
                        <option value="improvement">🔧 Improvement Suggestion</option>
                        <option value="compliment">🌟 Compliment</option>
                      </select>
                    </div>
                    <div className="help-form-group">
                      <label>Rate Your Experience</label>
                      <div className="help-star-rating">
                        {[1, 2, 3, 4, 5].map(s => (
                          <button key={s} type="button" onClick={() => setFeedbackRating(s)} className="help-star-btn">
                            <span className="material-symbols-outlined filled" style={{ fontSize: 28, color: s <= feedbackRating ? '#F59E0B' : 'var(--border)', transition: 'color 0.15s' }}>star</span>
                          </button>
                        ))}
                        {feedbackRating > 0 && <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 8 }}>{['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'][feedbackRating]}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="help-form-group">
                    <label>{feedbackType === 'feature' ? 'Describe the feature you\'d like' : feedbackType === 'improvement' ? 'What could be improved?' : 'Share your thoughts'} *</label>
                    <textarea className="input-field" rows={4} value={feedbackText} onChange={e => setFeedbackText(e.target.value)} placeholder={feedbackType === 'feature' ? 'Describe the feature, why it would be useful, and how it should work...' : 'Tell us what you think...'} style={{ resize: 'vertical' }} />
                  </div>
                  <button className="btn-success" style={{ width: '100%', justifyContent: 'center' }} onClick={() => { if (!feedbackText) { showToast('Please write your feedback first', 'error'); return; } setFeedbackText(''); setFeedbackRating(0); showToast('Thank you for your feedback!'); }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                    Submit {feedbackType === 'feature' ? 'Feature Request' : 'Feedback'}
                  </button>
                </div>
              </HelpCard>
            </div>

            {/* ── Legal & Info ──────────────────────────────── */}
            <div className="help-legal-grid">
              <ExpandableSection title="Privacy Policy" icon="privacy_tip">
                <div className="help-legal-text">
                  <h4>Data Collection</h4>
                  <p>Bibliotech LMS collects personal information (name, email, student/staff ID) solely for library management purposes. We do not sell or share your data with third parties.</p>
                  <h4>Data Storage</h4>
                  <p>Your data is stored securely on local servers. Passwords are encrypted using bcrypt. Session tokens expire automatically after 30 days of inactivity.</p>
                  <h4>Cookies</h4>
                  <p>We use local storage to save your preferences (theme, font size, notifications). No tracking cookies are used.</p>
                  <h4>Your Rights</h4>
                  <p>You may request deletion of your account and associated data by contacting the librarian. All data will be removed within 30 days of the request.</p>
                  <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>Last updated: January 1, 2026</p>
                </div>
              </ExpandableSection>

              <ExpandableSection title="Terms & Conditions" icon="gavel">
                <div className="help-legal-text">
                  <h4>Acceptable Use</h4>
                  <p>Students are responsible for borrowed books and must return them in the same condition. Damage to books may result in replacement charges in addition to fines.</p>
                  <h4>Borrowing Rules</h4>
                  <p>Books must be returned by the due date. Late returns attract a fine per day. A maximum of 5 books may be borrowed at one time (configurable by librarian).</p>
                  <h4>Account Responsibility</h4>
                  <p>You are responsible for all activity under your account. Do not share login credentials. Report any unauthorized access immediately.</p>
                  <h4>Termination</h4>
                  <p>The library reserves the right to suspend accounts that violate usage policies or have unpaid fines exceeding the maximum limit.</p>
                  <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>Last updated: January 1, 2026</p>
                </div>
              </ExpandableSection>
            </div>

            {/* ── App Info ──────────────────────────────────── */}
            <HelpCard icon="info" iconColor="var(--text-muted)" iconBg="var(--surface-3)" title="Application Information">
              <div className="help-app-info-grid">
                {[
                  { label: 'Application', value: 'Bibliotech LMS', icon: 'local_library' },
                  { label: 'Version', value: 'v2.0.0 (Stable)', icon: 'tag' },
                  { label: 'Frontend', value: 'React 18 + CSS3', icon: 'web' },
                  { label: 'Backend', value: 'Node.js + Express 5', icon: 'dns' },
                  { label: 'Database', value: 'MongoDB 7.0', icon: 'storage' },
                  { label: 'Last Updated', value: 'June 19, 2026', icon: 'update' },
                  { label: 'Developer', value: 'Bibliotech Dev Team', icon: 'code' },
                  { label: 'License', value: 'MIT Open Source', icon: 'gavel' },
                ].map(r => (
                  <div key={r.label} className="help-app-info-row">
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--text-muted)' }}>{r.icon}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{r.label}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginLeft: 'auto' }}>{r.value}</span>
                  </div>
                ))}
              </div>
              <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('Checking for updates...')}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>system_update</span>
                  Check for Updates
                </button>
                <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => showToast('Opening changelog...')}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>description</span>
                  View Changelog
                </button>
              </div>
            </HelpCard>
          </div>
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
