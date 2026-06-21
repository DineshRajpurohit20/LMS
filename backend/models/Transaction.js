const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issueDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnDate: { type: Date, default: null },
  status: {
    type: String,
    enum: ['issued', 'returned', 'overdue'],
    default: 'issued'
  },
  fine: { type: Number, default: 0 },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

// Auto-calculate overdue status
transactionSchema.methods.checkAndUpdateStatus = function () {
  if (this.status === 'issued' && new Date() > this.dueDate) {
    this.status = 'overdue';
    const daysOverdue = Math.ceil((new Date() - this.dueDate) / (1000 * 60 * 60 * 24));
    this.fine = daysOverdue * 0.5; // $0.50 per day
  }
};

module.exports = mongoose.model('Transaction', transactionSchema);
