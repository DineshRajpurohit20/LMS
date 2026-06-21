import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './LandingPage.css';

const FEATURES = [
  { icon: 'search', title: 'Smart Search', desc: 'Find any book instantly with AI-powered search across titles, authors, ISBN, and categories.' },
  { icon: 'autorenew', title: 'Auto Renewals', desc: 'Smart circulation with automated renewals, due-date reminders, and seamless digital returns.' },
  { icon: 'menu_book', title: 'Digital Catalog', desc: 'A unified view of physical books and digital resources with real-time availability tracking.' },
  { icon: 'analytics', title: 'Rich Analytics', desc: 'Deep insights into borrowing trends, popular titles, and student reading patterns.' },
  { icon: 'notifications_active', title: 'Smart Reminders', desc: 'Automated notifications for due dates, reservations, and new arrivals via email and SMS.' },
  { icon: 'verified_user', title: 'Secure Access', desc: 'Role-based authentication for students, librarians, and admins with audit trails.' },
];

const CATEGORIES = [
  { icon: 'science', label: 'Science', count: '2,340 books', color: '#2563EB', bg: '#dbeafe' },
  { icon: 'history_edu', label: 'History', count: '1,820 books', color: '#7C3AED', bg: '#ede9fe' },
  { icon: 'computer', label: 'Technology', count: '3,150 books', color: '#0891B2', bg: '#e0f2fe' },
  { icon: 'auto_stories', label: 'Fiction', count: '4,210 books', color: '#D97706', bg: '#fef3c7' },
  { icon: 'palette', label: 'Arts', count: '980 books', color: '#DB2777', bg: '#fce7f3' },
  { icon: 'psychology', label: 'Philosophy', count: '760 books', color: '#059669', bg: '#d1fae5' },
  { icon: 'calculate', label: 'Mathematics', count: '1,540 books', color: '#DC2626', bg: '#fee2e2' },
  { icon: 'language', label: 'Literature', count: '2,890 books', color: '#9333EA', bg: '#f3e8ff' },
];

const BOOKS = [
  { title: 'Atomic Habits', author: 'James Clear', category: 'Self Help', color: '#2563EB', available: true },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', color: '#D97706', available: true },
  { title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', color: '#059669', available: false },
  { title: 'Sapiens', author: 'Yuval N. Harari', category: 'History', color: '#7C3AED', available: true },
  { title: 'Deep Learning', author: 'Goodfellow et al.', category: 'Technology', color: '#0891B2', available: true },
  { title: 'The Republic', author: 'Plato', category: 'Philosophy', color: '#9333EA', available: true },
];

const STATS = [
  { value: '25,000+', label: 'Digital Volumes', icon: 'library_books' },
  { value: '8,500+', label: 'Active Students', icon: 'groups' },
  { value: '1,200+', label: 'Verified Authors', icon: 'edit_note' },
  { value: '98%', label: 'Satisfaction Rate', icon: 'star' },
];

const TESTIMONIALS = [
  { name: 'Sarah Johnson', role: 'CS Student, Year 3', text: 'Bibliotech completely changed how I access research materials. The search is lightning fast and the due-date reminders save me from fines every semester.', avatar: 'SJ', color: '#2563EB' },
  { name: 'Dr. Ravi Kumar', role: 'Professor, Physics Dept.', text: 'Managing course reserves used to take hours. Now I can update reading lists for all 400 students in minutes. Outstanding system.', avatar: 'RK', color: '#059669' },
  { name: 'Maria Chen', role: 'Head Librarian', text: 'The analytics dashboard gives us insights we never had before. We now know exactly which books to stock more of and which to retire.', avatar: 'MC', color: '#7C3AED' },
];

const FAQS = [
  { q: 'How do I borrow a book?', a: 'Search the catalog, click on any available book, and click "Request to Borrow". A librarian will process your request within 30 minutes during working hours.' },
  { q: 'How many books can I borrow at once?', a: 'Students can borrow up to 5 books simultaneously. Each book can be borrowed for 14 days with up to 2 renewals.' },
  { q: 'What happens if I return a book late?', a: 'A fine of ₹2 per day per book is charged for overdue returns. Fines can be paid online through your student portal.' },
  { q: 'Can I reserve a book that is currently issued?', a: 'Yes! Simply click "Add to Wishlist" on any book. You\'ll receive an automatic notification when it becomes available.' },
  { q: 'Is there a mobile app available?', a: 'Bibliotech is fully responsive and works perfectly on all mobile devices. A dedicated app is coming soon!' },
];

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="lp-root">
      {/* ── NAVBAR ───────────────────────────────────────────── */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" className="lp-logo">
            <span className="material-symbols-outlined filled lp-logo-icon">local_library</span>
            <span className="lp-logo-text">Bibliotech</span>
          </Link>

          <nav className={`lp-nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <a href="#features">Features</a>
            <a href="#categories">Categories</a>
            <a href="#books">Catalog</a>
            <a href="#testimonials">Reviews</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="lp-nav-actions">
            <Link to="/login" className="btn-ghost lp-signin-btn">Sign In</Link>
            <Link to="/login" className="btn-primary lp-getstarted-btn">
              Get Started
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
            </Link>
            <button className="lp-hamburger" onClick={() => setMobileMenuOpen(o => !o)}>
              <span className="material-symbols-outlined">{mobileMenuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="lp-hero">
        <div className="lp-hero-bg">
          <div className="lp-hero-orb lp-orb-1" />
          <div className="lp-hero-orb lp-orb-2" />
          <div className="lp-hero-orb lp-orb-3" />
        </div>
        <div className="lp-hero-inner">
          <div className="lp-hero-text">
            <div className="lp-hero-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
              Trusted by 500+ Institutions
            </div>
            <h1 className="lp-hero-title">
              Smart Library<br />
              <span className="lp-gradient-text">Management System</span>
            </h1>
            <p className="lp-hero-sub">
              Empower your institution with a modern digital library — seamless book discovery, 
              smart borrowing, automated reminders, and powerful analytics in one beautiful platform.
            </p>
            <div className="lp-hero-cta">
              <Link to="/login" className="btn-primary lp-cta-primary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>rocket_launch</span>
                Get Started Free
              </Link>
              <a href="#books" className="btn-secondary lp-cta-secondary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
                Browse Catalog
              </a>
            </div>
            <div className="lp-hero-trust">
              <div className="lp-avatar-stack">
                {['SJ','RK','MC','AB'].map((i, idx) => (
                  <div key={i} className="lp-trust-avatar" style={{ background: ['#2563EB','#059669','#7C3AED','#D97706'][idx] }}>
                    {i}
                  </div>
                ))}
              </div>
              <span>Join <strong>8,500+</strong> students already using Bibliotech</span>
            </div>
          </div>

          <div className="lp-hero-visual">
            <div className="lp-dashboard-preview">
              {/* Fake dashboard preview */}
              <div className="lp-preview-header">
                <div className="lp-preview-dots">
                  <span style={{ background: '#FF6058' }} />
                  <span style={{ background: '#FFBD2E' }} />
                  <span style={{ background: '#28CA42' }} />
                </div>
                <div className="lp-preview-bar" />
              </div>
              <div className="lp-preview-body">
                <div className="lp-preview-stats">
                  {[{ n:'2,540', l:'Books', c:'#2563EB' }, { n:'342', l:'Borrowed', c:'#D97706' }, { n:'18', l:'Overdue', c:'#EF4444' }].map(s => (
                    <div key={s.l} className="lp-preview-stat">
                      <div className="lp-preview-stat-num" style={{ color: s.c }}>{s.n}</div>
                      <div className="lp-preview-stat-label">{s.l}</div>
                    </div>
                  ))}
                </div>
                <div className="lp-preview-chart">
                  <svg width="100%" height="70" viewBox="0 0 200 70" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0 55 L25 45 L50 50 L75 30 L100 35 L125 20 L150 25 L175 10 L200 15"
                      fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
                    <path d="M0 55 L25 45 L50 50 L75 30 L100 35 L125 20 L150 25 L175 10 L200 15 L200 70 L0 70 Z"
                      fill="url(#heroGrad)" />
                  </svg>
                </div>
                <div className="lp-preview-books">
                  {['Atomic Habits','Clean Code','Sapiens','The Republic'].map((b, i) => (
                    <div key={b} className="lp-preview-book-row">
                      <div className="lp-preview-book-dot" style={{ background: ['#2563EB','#059669','#7C3AED','#D97706'][i] }} />
                      <span>{b}</span>
                      <span className="lp-preview-badge" style={{ color: i === 0 ? '#EF4444' : '#10B981', background: i === 0 ? '#fee2e2' : '#d1fae5' }}>
                        {i === 0 ? 'Overdue' : 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ───────────────────────────────────────── */}
      <section className="lp-stats-strip">
        <div className="lp-stats-inner">
          {STATS.map((s, i) => (
            <React.Fragment key={s.label}>
              {i > 0 && <div className="lp-stats-divider" />}
              <div className="lp-stat-item">
                <div className="lp-stat-icon">
                  <span className="material-symbols-outlined filled">{s.icon}</span>
                </div>
                <div>
                  <div className="lp-stat-value">{s.value}</div>
                  <div className="lp-stat-label">{s.label}</div>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────── */}
      <section id="features" className="lp-section lp-features-section">
        <div className="lp-section-inner">
          <div className="lp-section-header">
            <div className="lp-section-badge">Why Bibliotech?</div>
            <h2 className="lp-section-title">Everything your library needs</h2>
            <p className="lp-section-sub">A complete platform built for modern academic institutions — from small colleges to large universities.</p>
          </div>
          <div className="lp-features-grid">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="lp-feature-card" style={{ '--delay': `${i * 0.08}s` }}>
                <div className="lp-feature-icon">
                  <span className="material-symbols-outlined filled">{f.icon}</span>
                </div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ────────────────────────────────────────── */}
      <section id="categories" className="lp-section lp-categories-section">
        <div className="lp-section-inner">
          <div className="lp-section-header">
            <div className="lp-section-badge">Browse by Genre</div>
            <h2 className="lp-section-title">Popular Categories</h2>
            <p className="lp-section-sub">Explore our extensive collection across all academic disciplines and genres.</p>
          </div>
          <div className="lp-categories-grid">
            {CATEGORIES.map(cat => (
              <div key={cat.label} className="lp-category-card" style={{ '--cat-color': cat.color, '--cat-bg': cat.bg }}>
                <div className="lp-category-icon">
                  <span className="material-symbols-outlined filled">{cat.icon}</span>
                </div>
                <div className="lp-category-label">{cat.label}</div>
                <div className="lp-category-count">{cat.count}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOOK CAROUSEL ─────────────────────────────────────── */}
      <section id="books" className="lp-section lp-books-section">
        <div className="lp-section-inner">
          <div className="lp-books-header">
            <div>
              <div className="lp-section-badge">Latest Additions</div>
              <h2 className="lp-section-title" style={{ marginTop: 8 }}>New Arrivals</h2>
            </div>
            <Link to="/login" className="btn-secondary" style={{ alignSelf: 'flex-end' }}>
              View All Books
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
            </Link>
          </div>
          <div className="lp-books-carousel hide-scrollbar">
            {BOOKS.map(book => (
              <div key={book.title} className="lp-book-card">
                <div className="lp-book-cover" style={{ background: `linear-gradient(135deg, ${book.color}22, ${book.color}44)` }}>
                  <span className="material-symbols-outlined filled" style={{ fontSize: 52, color: book.color }}>menu_book</span>
                  <div className="lp-book-overlay">
                    <Link to="/login" className="lp-book-borrow-btn">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>library_add</span>
                      Borrow
                    </Link>
                  </div>
                </div>
                <div className="lp-book-info">
                  <span className="lp-book-category" style={{ color: book.color }}>{book.category}</span>
                  <h4 className="lp-book-title">{book.title}</h4>
                  <p className="lp-book-author">{book.author}</p>
                  <div className="lp-book-footer">
                    <span className={`badge ${book.available ? 'available' : 'overdue'}`}>
                      {book.available ? 'Available' : 'Issued'}
                    </span>
                    <button className="btn-icon primary" title="Add to wishlist">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>favorite_border</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────── */}
      <section id="testimonials" className="lp-section lp-testimonials-section">
        <div className="lp-section-inner">
          <div className="lp-section-header">
            <div className="lp-section-badge">Testimonials</div>
            <h2 className="lp-section-title">Loved by educators & students</h2>
            <p className="lp-section-sub">Hear what our community has to say about Bibliotech.</p>
          </div>
          <div className="lp-testimonials-grid">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="lp-testimonial-card">
                <div className="lp-testimonial-stars">
                  {[1,2,3,4,5].map(s => <span key={s} className="material-symbols-outlined filled" style={{ fontSize: 18, color: '#F59E0B' }}>star</span>)}
                </div>
                <p className="lp-testimonial-text">"{t.text}"</p>
                <div className="lp-testimonial-author">
                  <div className="lp-testimonial-avatar" style={{ background: t.color }}>{t.avatar}</div>
                  <div>
                    <div className="lp-testimonial-name">{t.name}</div>
                    <div className="lp-testimonial-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────── */}
      <section id="faq" className="lp-section lp-faq-section">
        <div className="lp-section-inner lp-faq-inner">
          <div className="lp-section-header">
            <div className="lp-section-badge">FAQ</div>
            <h2 className="lp-section-title">Frequently Asked Questions</h2>
          </div>
          <div className="lp-faq-list">
            {FAQS.map((faq, i) => (
              <div key={i} className={`lp-faq-item ${activeFaq === i ? 'open' : ''}`}>
                <button className="lp-faq-question" onClick={() => setActiveFaq(activeFaq === i ? null : i)}>
                  <span>{faq.q}</span>
                  <span className="material-symbols-outlined lp-faq-icon">{activeFaq === i ? 'remove' : 'add'}</span>
                </button>
                <div className="lp-faq-answer">
                  <p>{faq.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ────────────────────────────────────────── */}
      <section className="lp-cta-section">
        <div className="lp-cta-inner">
          <div className="lp-cta-orb lp-cta-orb-1" />
          <div className="lp-cta-orb lp-cta-orb-2" />
          <div className="lp-cta-content">
            <span className="material-symbols-outlined filled" style={{ fontSize: 48, color: '#93c5fd' }}>local_library</span>
            <h2 className="lp-cta-title">Ready to modernize your library?</h2>
            <p className="lp-cta-sub">Join thousands of institutions using Bibliotech to manage their library with ease.</p>
            <div className="lp-cta-btns">
              <Link to="/login" className="lp-cta-btn-white">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>rocket_launch</span>
                Get Started Free
              </Link>
              <a href="#features" className="lp-cta-btn-outline">Learn More</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <Link to="/" className="lp-logo">
              <span className="material-symbols-outlined filled lp-logo-icon">local_library</span>
              <span className="lp-logo-text" style={{ color: 'white' }}>Bibliotech</span>
            </Link>
            <p>Empowering education through digital organization and seamless access to knowledge.</p>
            <div className="lp-footer-socials">
              {['language','mail','phone'].map(ic => (
                <button key={ic} className="lp-social-btn">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{ic}</span>
                </button>
              ))}
            </div>
          </div>
          {[
            { title: 'Product', links: ['Features', 'Pricing', 'Catalog', 'API'] },
            { title: 'Institution', links: ['For Students', 'For Librarians', 'Case Studies', 'Blog'] },
            { title: 'Legal', links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Contact'] },
          ].map(col => (
            <div key={col.title} className="lp-footer-col">
              <h4 className="lp-footer-col-title">{col.title}</h4>
              <ul>
                {col.links.map(l => (
                  <li key={l}><a href="#footer">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="lp-footer-bottom">
          <p>© 2025 Bibliotech LMS. All rights reserved.</p>
          <p>Made with ❤️ for academic excellence</p>
        </div>
      </footer>
    </div>
  );
}
