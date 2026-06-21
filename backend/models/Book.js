const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  isbn: { type: String, default: '', trim: true },
  category: { type: String, required: true },
  publisher: { type: String, default: '' },
  year: { type: String, default: '' },
  description: { type: String, default: '' },
  coverUrl: { type: String, default: '' },
  status: {
    type: String,
    enum: ['available', 'issued', 'reserved'],
    default: 'available'
  },
  stock: { type: Number, default: 1 },
  availableCopies: { type: Number, default: 1 },
  addedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Book', bookSchema);
