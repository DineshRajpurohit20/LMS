const express = require('express');
const router = express.Router();
const BorrowRequest = require('../models/BorrowRequest');
const Transaction   = require('../models/Transaction');
const Book          = require('../models/Book');
const { protect, librarianOnly } = require('../middleware/authMiddleware');

// ── STUDENT: POST /api/requests — create a borrow request ─────────────────
router.post('/', protect, async (req, res) => {
  try {
    const { bookId, note } = req.body;
    if (!bookId) return res.status(400).json({ message: 'bookId is required' });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: 'Book not found' });
    if (book.availableCopies < 1)
      return res.status(400).json({ message: 'No copies available for this book' });

    // Block duplicate pending requests
    const existing = await BorrowRequest.findOne({
      book: bookId,
      student: req.user._id,
      status: 'pending'
    });
    if (existing)
      return res.status(400).json({ message: 'You already have a pending request for this book' });

    const request = await BorrowRequest.create({
      book:    bookId,
      student: req.user._id,
      note:    note || ''
    });

    const populated = await BorrowRequest.findById(request._id)
      .populate('book',    'title author isbn category availableCopies')
      .populate('student', 'name email studentId');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── STUDENT: GET /api/requests/my — own requests ──────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const requests = await BorrowRequest.find({ student: req.user._id })
      .populate('book', 'title author isbn category')
      .sort({ requestedAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── LIBRARIAN: GET /api/requests — all requests ───────────────────────────
router.get('/', protect, librarianOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;

    const requests = await BorrowRequest.find(query)
      .populate('book',        'title author isbn category availableCopies')
      .populate('student',     'name email studentId')
      .populate('processedBy', 'name')
      .sort({ requestedAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── LIBRARIAN: PUT /api/requests/:id/approve ─────────────────────────────
router.put('/:id/approve', protect, librarianOnly, async (req, res) => {
  try {
    const { dueDate } = req.body;
    const request = await BorrowRequest.findById(req.params.id)
      .populate('book')
      .populate('student', 'name email studentId');

    if (!request)        return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending')
      return res.status(400).json({ message: `Request is already ${request.status}` });

    const book = request.book;
    if (book.availableCopies < 1)
      return res.status(400).json({ message: 'No copies available — cannot approve' });

    // Create transaction (issue the book)
    const due = dueDate ? new Date(dueDate) : (() => {
      const d = new Date(); d.setDate(d.getDate() + 14); return d;
    })();

    const transaction = await Transaction.create({
      book:        book._id,
      borrower:    request.student._id,
      dueDate:     due,
      processedBy: req.user._id
    });

    // Decrement available copies
    book.availableCopies -= 1;
    book.status = book.availableCopies === 0 ? 'issued' : 'available';
    await book.save();

    // Mark request approved
    request.status      = 'approved';
    request.processedBy = req.user._id;
    request.processedAt = new Date();
    await request.save();

    const populated = await BorrowRequest.findById(request._id)
      .populate('book',    'title author isbn category')
      .populate('student', 'name email studentId')
      .populate('processedBy', 'name');

    res.json({ request: populated, transaction });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── LIBRARIAN: PUT /api/requests/:id/reject ──────────────────────────────
router.put('/:id/reject', protect, librarianOnly, async (req, res) => {
  try {
    const { rejectedNote } = req.body;
    const request = await BorrowRequest.findById(req.params.id);

    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending')
      return res.status(400).json({ message: `Request is already ${request.status}` });

    request.status       = 'rejected';
    request.rejectedNote = rejectedNote || '';
    request.processedBy  = req.user._id;
    request.processedAt  = new Date();
    await request.save();

    const populated = await BorrowRequest.findById(request._id)
      .populate('book',    'title author isbn category')
      .populate('student', 'name email studentId')
      .populate('processedBy', 'name');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
