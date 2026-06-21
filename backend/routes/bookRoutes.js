const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const Transaction = require('../models/Transaction');
const { protect, librarianOnly } = require('../middleware/authMiddleware');

// GET /api/books — public, with search & filter
router.get('/', async (req, res) => {
  try {
    const { search, category, available } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } }
      ];
    }
    if (category && category !== 'all') query.category = category;
    if (available === 'true') query.status = 'available';

    const books = await Book.find(query).sort({ addedAt: -1 });
    res.json(books);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/books/:id — with borrow history
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });
    const history = await Transaction.find({ book: req.params.id })
      .populate('borrower', 'name studentId staffId')
      .sort({ issueDate: -1 })
      .limit(10);
    res.json({ book, history });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/books — librarian only
router.post('/', protect, librarianOnly, async (req, res) => {
  try {
    const book = await Book.create(req.body);
    res.status(201).json(book);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/books/:id — librarian only
router.put('/:id', protect, librarianOnly, async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!book) return res.status(404).json({ message: 'Book not found' });
    res.json(book);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/books/:id — librarian only
router.delete('/:id', protect, librarianOnly, async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });
    res.json({ message: 'Book deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
