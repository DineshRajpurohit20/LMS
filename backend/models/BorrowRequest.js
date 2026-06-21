const mongoose = require('mongoose');

const borrowRequestSchema = new mongoose.Schema({
  book:      { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  student:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  note:         { type: String, default: '' },           // student note
  rejectedNote: { type: String, default: '' },           // librarian rejection reason
  processedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  processedAt:  { type: Date, default: null },
  requestedAt:  { type: Date, default: Date.now }
});

// Prevent duplicate pending requests for same book+student
borrowRequestSchema.index({ book: 1, student: 1, status: 1 });

module.exports = mongoose.model('BorrowRequest', borrowRequestSchema);
