const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// DB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected: LMS database'))
  .catch(err => { console.error('❌ MongoDB connection error:', err); process.exit(1); });

// Routes
app.use('/api/auth',         require('./routes/authRoutes'));
app.use('/api/books',        require('./routes/bookRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/users',        require('./routes/userRoutes'));
app.use('/api/requests',     require('./routes/requestRoutes'));

// Health check
app.get('/', (req, res) => res.json({ message: 'Bibliotech LMS API running 📚' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server running on http://localhost:${PORT}`));
