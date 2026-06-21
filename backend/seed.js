/**
 * Bibliotech LMS — Seed Script
 * Run: node seed.js
 * Creates demo accounts for testing.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const USERS = [
  {
    name: 'Admin Librarian',
    email: 'admin@bibliotech.com',
    password: 'Admin@123',
    role: 'librarian',
    staffId: 'LIB-001'
  },
  {
    name: 'Sarah Johnson',
    email: 'sarah@bibliotech.com',
    password: 'Student@123',
    role: 'student',
    studentId: 'STU-001'
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const col = mongoose.connection.collection('users');

    for (const u of USERS) {
      const exists = await col.findOne({ email: u.email });
      if (exists) {
        console.log(`⚠️  Already exists: ${u.email}`);
        continue;
      }
      const hashed = await bcrypt.hash(u.password, 12);
      await col.insertOne({
        name: u.name,
        email: u.email.toLowerCase(),
        password: hashed,
        role: u.role,
        studentId: u.studentId || '',
        staffId: u.staffId || '',
        createdAt: new Date()
      });
      console.log(`✅ Created [${u.role}]: ${u.email}  →  password: ${u.password}`);
    }

    console.log('\n🎉 Seeding complete!\n');
    console.log('─────────────────────────────────────');
    console.log('📚 LIBRARIAN  →  admin@bibliotech.com  / Admin@123');
    console.log('🎓 STUDENT    →  sarah@bibliotech.com  / Student@123');
    console.log('─────────────────────────────────────\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();

