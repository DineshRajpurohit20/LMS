import axios from 'axios';

const DEV_MODE = process.env.REACT_APP_DEVELOPMENT === 'true';
const BASE_URL = process.env.REACT_APP_API_URL || '/api';

// ─── Rich mock data ───────────────────────────────────────────────────────────
const mockBooks = [
  { _id: 'b1', title: 'Principles of Design', author: 'E. Harrison', category: 'Design', stock: 8, availableCopies: 6, isbn: '978-0-321-12521-7', status: 'available', description: 'A definitive guide to visual design principles used across all creative disciplines.', publisher: 'Oxford Press', year: '2018' },
  { _id: 'b2', title: 'Cognitive Algorithms', author: 'Dr. A. Turing', category: 'Technology', stock: 5, availableCopies: 0, isbn: '978-0-262-03384-8', status: 'issued', description: 'Exploring the intersection of cognitive science and computational theory.', publisher: 'MIT Press', year: '2020' },
  { _id: 'b3', title: 'Modern Cosmology', author: 'S. Hawking', category: 'Science', stock: 7, availableCopies: 4, isbn: '978-0-553-38016-3', status: 'available', description: 'An accessible yet thorough exploration of cosmological phenomena.', publisher: 'Bantam Books', year: '1998' },
  { _id: 'b4', title: 'Clean Code', author: 'Robert C. Martin', category: 'Computing', stock: 10, availableCopies: 7, isbn: '978-0-132-35088-4', status: 'available', description: 'A handbook of agile software craftsmanship.', publisher: 'Prentice Hall', year: '2009' },
  { _id: 'b5', title: 'Introduction to Algorithms', author: 'Cormen et al.', category: 'Computing', stock: 6, availableCopies: 3, isbn: '978-0-262-04630-5', status: 'available', description: 'The standard textbook for algorithms courses worldwide.', publisher: 'MIT Press', year: '2022' },
  { _id: 'b6', title: 'Sapiens', author: 'Yuval Noah Harari', category: 'History', stock: 12, availableCopies: 9, isbn: '978-0-062-31611-0', status: 'available', description: 'A brief history of humankind from the Stone Age to the twenty-first century.', publisher: 'HarperCollins', year: '2015' },
  { _id: 'b7', title: 'The Design of Everyday Things', author: 'Don Norman', category: 'Design', stock: 8, availableCopies: 5, isbn: '978-0-465-05065-9', status: 'available', description: 'The ultimate guide to human-centered design.', publisher: 'Basic Books', year: '2013' },
  { _id: 'b8', title: 'Deep Learning', author: 'Goodfellow et al.', category: 'Technology', stock: 4, availableCopies: 1, isbn: '978-0-262-03561-3', status: 'available', description: 'The definitive textbook for deep learning techniques.', publisher: 'MIT Press', year: '2016' },
  { _id: 'b9', title: 'The Republic', author: 'Plato', category: 'Arts', stock: 15, availableCopies: 12, isbn: '978-0-192-83341-2', status: 'available', description: 'Plato\'s masterwork on justice, order, and character.', publisher: 'Oxford Classics', year: '2008' },
  { _id: 'b10', title: 'Advanced Chemistry', author: 'M. Curie', category: 'Science', stock: 6, availableCopies: 4, isbn: '978-0-198-55236-1', status: 'available', description: 'Comprehensive coverage of advanced chemical concepts.', publisher: 'Oxford Press', year: '2017' },
  { _id: 'b11', title: 'Atomic Habits', author: 'James Clear', category: 'Non-Fiction', stock: 20, availableCopies: 15, isbn: '978-0-735-21129-2', status: 'available', description: 'An Easy & Proven Way to Build Good Habits & Break Bad Ones.', publisher: 'Avery', year: '2018' },
  { _id: 'b12', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', stock: 10, availableCopies: 8, isbn: '978-0-743-27356-5', status: 'available', description: 'A story of decadence and excess in the Jazz Age.', publisher: 'Scribner', year: '2004' },
];

const mockUsers = [
  { _id: 'u1', name: 'Sarah Johnson', email: 'sarah@bibliotech.com', role: 'student', studentId: 'STU-001', joinedAt: '2024-09-01', borrowCount: 5 },
  { _id: 'u2', name: 'Alan Smith', email: 'alan@bibliotech.com', role: 'student', studentId: 'STU-002', joinedAt: '2024-09-05', borrowCount: 2 },
  { _id: 'u3', name: 'Maria Khan', email: 'maria@bibliotech.com', role: 'student', studentId: 'STU-003', joinedAt: '2024-09-10', borrowCount: 8 },
  { _id: 'u4', name: 'Bob Johnson', email: 'bob@bibliotech.com', role: 'student', studentId: 'STU-004', joinedAt: '2024-09-15', borrowCount: 1 },
  { _id: 'u5', name: 'Aisha Patel', email: 'aisha@bibliotech.com', role: 'student', studentId: 'STU-005', joinedAt: '2024-09-20', borrowCount: 4 },
  { _id: 'u6', name: 'James Wilson', email: 'james@bibliotech.com', role: 'student', studentId: 'STU-006', joinedAt: '2024-10-01', borrowCount: 3 },
  { _id: 'u7', name: 'Priya Sharma', email: 'priya@bibliotech.com', role: 'student', studentId: 'STU-007', joinedAt: '2024-10-08', borrowCount: 6 },
];

const mockMyTransactions = [
  { _id: 'mt1', book: mockBooks[0], status: 'issued', issueDate: '2026-06-01', dueDate: '2026-06-25' },
  { _id: 'mt2', book: mockBooks[4], status: 'issued', issueDate: '2026-05-28', dueDate: '2026-06-11' },
  { _id: 'mt3', book: mockBooks[5], status: 'returned', issueDate: '2026-05-01', dueDate: '2026-05-15', returnDate: '2026-05-14' },
  { _id: 'mt4', book: mockBooks[2], status: 'returned', issueDate: '2026-04-10', dueDate: '2026-04-24', returnDate: '2026-04-22' },
  { _id: 'mt5', book: mockBooks[6], status: 'overdue', issueDate: '2026-05-20', dueDate: '2026-06-03' },
];

// ─── Persistent mock store (survives page refresh) ────────────────────────────
const MOCK_TXN_KEY = 'lms_mock_transactions';

function loadMockTransactions() {
  try {
    const saved = localStorage.getItem(MOCK_TXN_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  // Seed initial data on first load
  const seed = [
    { _id: 't1', book: mockBooks[0], borrower: mockUsers[0], status: 'issued',   issueDate: '2026-06-01', dueDate: '2026-06-25' },
    { _id: 't2', book: mockBooks[4], borrower: mockUsers[1], status: 'returned', issueDate: '2026-05-28', dueDate: '2026-06-11', returnDate: '2026-06-08' },
    { _id: 't3', book: mockBooks[2], borrower: mockUsers[2], status: 'overdue',  issueDate: '2026-05-01', dueDate: '2026-06-01' },
    { _id: 't4', book: mockBooks[6], borrower: mockUsers[3], status: 'issued',   issueDate: '2026-06-05', dueDate: '2026-06-19' },
    { _id: 't5', book: mockBooks[5], borrower: mockUsers[4], status: 'returned', issueDate: '2026-04-10', dueDate: '2026-04-24', returnDate: '2026-04-22' },
    { _id: 't6', book: mockBooks[3], borrower: mockUsers[0], status: 'issued',   issueDate: '2026-06-08', dueDate: '2026-06-22' },
    { _id: 't7', book: mockBooks[7], borrower: mockUsers[6], status: 'overdue',  issueDate: '2026-05-15', dueDate: '2026-05-29' },
  ];
  localStorage.setItem(MOCK_TXN_KEY, JSON.stringify(seed));
  return seed;
}

function saveMockTransactions(txns) {
  localStorage.setItem(MOCK_TXN_KEY, JSON.stringify(txns));
}

// Get a live reference every time (reads from localStorage)
function getMockTransactions() {
  return loadMockTransactions();
}

// ─── Axios instance ────────────────────────────────────────────────────────────
const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-handle 401: clear stale token and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));
const mockResponse = (data) => delay().then(() => ({ data }));

// ─── Auth ──────────────────────────────────────────────────────────────────────
export const loginUser    = (data) => DEV_MODE ? mockResponse({ user: { ...data, role: 'student', name: 'Guest User' }, token: 'dev-token' }) : api.post('/auth/login', data);
export const registerUser = (data) => DEV_MODE ? mockResponse({ user: { ...data, role: data.role || 'student', name: data.name }, token: 'dev-token' }) : api.post('/auth/register', data);

// ─── Books ─────────────────────────────────────────────────────────────────────
export const getBooks  = (params) => DEV_MODE
  ? mockResponse(mockBooks.filter(b => {
      if (params?.category && params.category !== 'all' && b.category !== params.category) return false;
      if (params?.available === 'true' && b.availableCopies < 1) return false;
      if (params?.search) {
        const q = params.search.toLowerCase();
        return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.includes(q);
      }
      return true;
    }))
  : api.get('/books', { params });

export const getBook    = (id)       => DEV_MODE ? mockResponse(mockBooks.find(b => b._id === id) || null) : api.get(`/books/${id}`);
export const createBook = (data)     => DEV_MODE ? mockResponse({ ...data, _id: `mock-${Date.now()}` }) : api.post('/books', data);
export const updateBook = (id, data) => DEV_MODE ? mockResponse({ _id: id, ...data }) : api.put(`/books/${id}`, data);
export const deleteBook = (id)       => DEV_MODE ? mockResponse({ deleted: true, id }) : api.delete(`/books/${id}`);

// ─── Transactions ──────────────────────────────────────────────────────────────
export const getTransactions = (params) => DEV_MODE
  ? mockResponse(getMockTransactions().filter(t => {
      if (params?.status && params.status !== 'all' && t.status !== params.status) return false;
      if (params?.search) {
        const q = params.search.toLowerCase();
        return (
          t.book?.title?.toLowerCase().includes(q) ||
          t.borrower?.name?.toLowerCase().includes(q) ||
          t.borrower?.studentId?.toLowerCase().includes(q)
        );
      }
      return true;
    }).slice(0, params?.limit || 50))
  : api.get('/transactions', { params });

export const getMyTransactions = () => DEV_MODE
  ? mockResponse(mockMyTransactions)
  : api.get('/transactions/my');

export const issueBook = (data) => {
  if (DEV_MODE) {
    const book = mockBooks.find(b => b._id === data.bookId) || null;
    const borrower = mockUsers.find(u => u._id === data.userId) || null;
    const newTxn = {
      _id: `tx-${Date.now()}`,
      book,
      borrower,
      status: 'issued',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: data.dueDate,
    };
    const txns = getMockTransactions();
    txns.unshift(newTxn);
    saveMockTransactions(txns);
    return mockResponse(newTxn);
  }
  return api.post('/transactions/issue', data);
};

export const returnBook = (id) => {
  if (DEV_MODE) {
    const txns = getMockTransactions();
    const idx = txns.findIndex(t => t._id === id);
    if (idx !== -1) {
      txns[idx] = { ...txns[idx], status: 'returned', returnDate: new Date().toISOString() };
      saveMockTransactions(txns);
      return mockResponse(txns[idx]);
    }
    return mockResponse({ _id: id, status: 'returned' });
  }
  return api.put(`/transactions/${id}/return`);
};

export const getDashboardStats = () => {
  if (DEV_MODE) {
    const txns = getMockTransactions();
    const today = new Date().toDateString();

    // Read the same fine settings the user configured in Settings page
    const getUserFineConfig = () => {
      try {
        const u = JSON.parse(localStorage.getItem('lms_user') || '{}');
        const userId = u._id || u.email || 'guest';
        const settings = JSON.parse(localStorage.getItem(`lms_settings_${userId}`) || '{}');
        return {
          finePerDay: 'fine_perDay' in settings ? settings.fine_perDay : 2,
          fineGrace:  'fine_grace'  in settings ? settings.fine_grace  : 1,
          fineMax:    'fine_max'    in settings ? settings.fine_max    : 200,
        };
      } catch {
        return { finePerDay: 2, fineGrace: 1, fineMax: 200 };
      }
    };

    const cfg = getUserFineConfig();
    const calcFine = (t) => {
      if (!t.dueDate) return 0;
      const ref = t.returnDate ? new Date(t.returnDate) : new Date();
      const overdueDays = Math.ceil((ref - new Date(t.dueDate)) / 86400000);
      const chargeable = Math.max(0, overdueDays - cfg.fineGrace);
      return Math.min(cfg.fineMax, chargeable * cfg.finePerDay);
    };

    // "Fines Collected" = only returned transactions (fine was actually paid)
    const collectedFines = txns
      .filter(t => t.status === 'returned' && t.returnDate)
      .reduce((sum, t) => sum + calcFine(t), 0);

    return mockResponse({
      totalBooks:         mockBooks.length,
      totalBorrowers:     mockUsers.length,
      activeBorrowings:   txns.filter(t => t.status === 'issued').length,
      overdueBooks:       txns.filter(t => t.status === 'overdue').length,
      booksIssuedToday:   txns.filter(t => t.status === 'issued'   && new Date(t.issueDate).toDateString() === today).length,
      booksReturnedToday: txns.filter(t => t.status === 'returned' && t.returnDate && new Date(t.returnDate).toDateString() === today).length,
      collectedFines,
    });
  }
  return api.get('/transactions/stats');
};

// ─── Users (librarian only) ────────────────────────────────────────────────────
export const getUsers = (params) => DEV_MODE
  ? mockResponse(mockUsers.filter(u => !params?.search || u.name.toLowerCase().includes(params.search.toLowerCase()) || u.email.toLowerCase().includes(params.search.toLowerCase())))
  : api.get('/users', { params });

export const sendReminder = (userId, data) => DEV_MODE
  ? mockResponse({ success: true, userId, ...data })
  : api.post(`/users/${userId}/reminder`, data);

// ─── Borrow Requests ───────────────────────────────────────────────────────────
export const createRequest   = (data)         => DEV_MODE ? mockResponse({ _id: `req-${Date.now()}`, ...data, status: 'pending', requestedAt: new Date() }) : api.post('/requests', data);
export const getMyRequests   = ()             => DEV_MODE ? mockResponse([]) : api.get('/requests/my');
export const getRequests     = (params)       => DEV_MODE ? mockResponse([]) : api.get('/requests', { params });
export const approveRequest  = (id, data)     => DEV_MODE ? mockResponse({ _id: id, status: 'approved' }) : api.put(`/requests/${id}/approve`, data);
export const rejectRequest   = (id, data)     => DEV_MODE ? mockResponse({ _id: id, status: 'rejected' }) : api.put(`/requests/${id}/reject`, data);

export default api;
