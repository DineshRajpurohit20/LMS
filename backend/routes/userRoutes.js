const express = require('express');
const nodemailer = require('nodemailer');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { protect, librarianOnly } = require('../middleware/authMiddleware');

// Check if real email credentials are configured (not placeholders)
const isEmailConfigured = () => {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS } = process.env;
  return (
    EMAIL_HOST &&
    EMAIL_USER &&
    EMAIL_PASS &&
    EMAIL_USER !== 'your_gmail@gmail.com' &&
    EMAIL_PASS !== 'your_16_char_app_password'
  );
};

const createEmailTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 8000,  // fail fast if SMTP unreachable
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
};

// GET /api/users — librarian only, list all students
router.get('/', protect, librarianOnly, async (req, res) => {
  try {
    const { search } = req.query;
    const query = { role: 'student' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
      ];
    }
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id — librarian only, single user
router.get('/:id', protect, librarianOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/:id/reminder — send reminder email to student
router.post('/:id/reminder', protect, librarianOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('name email studentId');
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.email) return res.status(400).json({ message: 'Student email not available' });

    // If email is not configured, return a clear error immediately (don't hang)
    if (!isEmailConfigured()) {
      console.warn('⚠️  Email not configured. Add EMAIL_USER, EMAIL_PASS to .env to send real emails.');
      return res.status(503).json({
        message: 'Email service not configured. Please set EMAIL_USER and EMAIL_PASS in the server .env file.',
        notConfigured: true,
      });
    }

    // Fetch the student's active and overdue books
    const activeTransactions = await Transaction.find({
      borrower: user._id,
      status: { $in: ['issued', 'overdue'] },
    }).populate('book', 'title author');

    const { subject = 'Library Return Reminder', message } = req.body;
    const now = new Date();

    // Build book rows for the HTML email
    const bookRows = activeTransactions.map((tx) => {
      const due = new Date(tx.dueDate);
      const isOverdue = tx.status === 'overdue' || due < now;
      const daysOverdue = isOverdue ? Math.ceil((now - due) / 86400000) : null;
      const daysLeft   = !isOverdue ? Math.ceil((due - now) / 86400000) : null;
      const dueDateStr = due.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const statusCell = isOverdue
        ? `<span style="color:#dc2626;font-weight:600;">⚠ Overdue by ${daysOverdue} day(s)</span>`
        : `<span style="color:#16a34a;font-weight:600;">Due in ${daysLeft} day(s)</span>`;
      return `
        <tr style="border-bottom:1px solid #e5e7eb;">
          <td style="padding:10px 12px;">
            <strong>${tx.book?.title || 'Unknown'}</strong><br>
            <span style="color:#6b7280;font-size:13px;">${tx.book?.author || ''}</span>
          </td>
          <td style="padding:10px 12px;color:#374151;">${dueDateStr}</td>
          <td style="padding:10px 12px;">${statusCell}</td>
        </tr>`;
    }).join('');

    const hasBooks = activeTransactions.length > 0;
    const bookTableHtml = hasBooks ? `
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:10px 12px;text-align:left;color:#374151;">Book</th>
            <th style="padding:10px 12px;text-align:left;color:#374151;">Due Date</th>
            <th style="padding:10px 12px;text-align:left;color:#374151;">Status</th>
          </tr>
        </thead>
        <tbody>${bookRows}</tbody>
      </table>` : '';

    const customMessage = message
      ? `<p style="color:#374151;">${message.replace(/\n/g, '<br>')}</p>`
      : `<p style="color:#374151;">This is a friendly reminder to return your library books on time to avoid accruing fines. Please visit the library desk at your earliest convenience.</p>`;

    const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:28px 32px;">
            <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">📚 Bibliotech Library</h1>
            <p style="margin:4px 0 0;color:#bfdbfe;font-size:14px;">Library Return Reminder</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <p style="color:#374151;font-size:16px;margin-top:0;">Dear <strong>${user.name}</strong>,</p>
            ${customMessage}
            ${hasBooks
              ? `<p style="color:#374151;font-weight:600;margin-bottom:4px;">Your currently borrowed books:</p>${bookTableHtml}`
              : '<p style="color:#6b7280;font-style:italic;">No active borrowings found in the system.</p>'
            }
            <p style="color:#374151;margin-top:20px;">If you have already returned the books, please disregard this message. For any queries, contact the library desk.</p>
            <p style="color:#374151;margin-bottom:0;">Thank you,<br><strong>Your Library Team</strong></p>
          </td>
        </tr>
        <tr>
          <td style="background:#f3f4f6;padding:16px 32px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">This is an automated message from Bibliotech LMS. Please do not reply.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const text = message
      || `Dear ${user.name},\n\nThis is a reminder to return your library books on time.\n\n${
          activeTransactions.map(tx => `- ${tx.book?.title} (Due: ${new Date(tx.dueDate).toLocaleDateString()})`).join('\n') || 'No active borrowings found.'
        }\n\nThank you,\nYour Library Team`;

    const transporter = createEmailTransporter();
    const info = await transporter.sendMail({
      from: `"Bibliotech Library" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to: user.email,
      subject,
      text,
      html,
    });

    console.log('✅ Reminder email sent to:', user.email, '| ID:', info.messageId);

    res.json({
      success: true,
      email: user.email,
      studentId: user.studentId,
      booksIncluded: activeTransactions.length,
    });
  } catch (err) {
    console.error('❌ Reminder send error:', err.code || err.message);

    // Give a friendly message based on the error type
    let userMessage = 'Failed to send reminder email.';
    if (err.code === 'EAUTH')      userMessage = 'Email authentication failed. Please check EMAIL_USER and EMAIL_PASS in .env (use a Gmail App Password, not your regular password).';
    else if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') userMessage = 'Could not connect to the email server. Check EMAIL_HOST and EMAIL_PORT in .env.';

    res.status(500).json({ message: userMessage, errorCode: err.code });
  }
});

module.exports = router;
