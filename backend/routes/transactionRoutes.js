const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Book = require('../models/Book');
const User = require('../models/User');
const { protect, librarianOnly } = require('../middleware/authMiddleware');

// GET /api/transactions/stats — dashboard stats (librarian)
router.get('/stats', protect, librarianOnly, async (req, res) => {
  try {
    // Auto-update overdue statuses
    const now = new Date();
    await Transaction.updateMany(
      { status: 'issued', dueDate: { $lt: now } },
      [{ $set: {
        status: 'overdue',
        fine: { $multiply: [{ $ceil: { $divide: [{ $subtract: [now, '$dueDate'] }, 86400000] } }, 0.5] }
      }}]
    );

    const totalBooks = await Book.countDocuments();
    const totalBorrowers = await User.countDocuments({ role: 'student' });
    const activeBorrowings = await Transaction.countDocuments({ status: 'issued' });
    const overdueBooks = await Transaction.countDocuments({ status: 'overdue' });

    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const booksIssuedToday = await Transaction.countDocuments({ issueDate: { $gte: today, $lt: tomorrow } });
    const booksReturnedToday = await Transaction.countDocuments({ returnDate: { $gte: today, $lt: tomorrow } });

    const fineAgg = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$fine' } } }
    ]);
    const collectedFines = fineAgg.length ? fineAgg[0].total : 0;

    res.json({ totalBooks, totalBorrowers, activeBorrowings, overdueBooks, booksIssuedToday, booksReturnedToday, collectedFines });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/transactions — all transactions (librarian)
router.get('/', protect, librarianOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    const transactions = await Transaction.find(query)
      .populate('book', 'title author isbn')
      .populate('borrower', 'name studentId staffId email')
      .sort({ issueDate: -1 })
      .limit(50);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/transactions/my — student's own transactions
router.get('/my', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({ borrower: req.user._id })
      .populate('book', 'title author isbn coverUrl category')
      .sort({ issueDate: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/transactions/issue — issue a book (librarian)
router.post('/issue', protect, librarianOnly, async (req, res) => {
  try {
    const { bookId, borrowerId, dueDate } = req.body;
    const book = await Book.findById(bookId);
    if (!book || book.availableCopies < 1) {
      return res.status(400).json({ message: 'Book not available' });
    }
    const borrower = await User.findById(borrowerId);
    if (!borrower) return res.status(404).json({ message: 'Borrower not found' });

    const transaction = await Transaction.create({
      book: bookId,
      borrower: borrowerId,
      dueDate: new Date(dueDate),
      processedBy: req.user._id
    });

    book.availableCopies -= 1;
    book.status = book.availableCopies === 0 ? 'issued' : 'available';
    await book.save();

    const populated = await Transaction.findById(transaction._id)
      .populate('book', 'title author isbn')
      .populate('borrower', 'name studentId staffId email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/transactions/:id/return — return a book (librarian)
router.put('/:id/return', protect, librarianOnly, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate('book');
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    if (transaction.status === 'returned') {
      return res.status(400).json({ message: 'Book already returned' });
    }

    transaction.returnDate = new Date();
    transaction.status = 'returned';

    // Calculate fine if overdue
    if (new Date() > transaction.dueDate) {
      const daysOverdue = Math.ceil((new Date() - transaction.dueDate) / (1000 * 60 * 60 * 24));
      transaction.fine = daysOverdue * 0.5;
    }
    await transaction.save();

    const book = await Book.findById(transaction.book._id);
    book.availableCopies += 1;
    book.status = 'available';
    await book.save();

    res.json(transaction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
