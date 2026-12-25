import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { User } from './models/user.js';
import { createDemo } from './services/demo.js';

const email = process.env.DEMO_EMAIL?.trim().toLowerCase();
const password = process.env.DEMO_PASSWORD;

if (!email || !password || password.length < 8 || Buffer.byteLength(password) > 72) {
  console.error('Set DEMO_EMAIL and a DEMO_PASSWORD of at least 8 characters and at most 72 UTF-8 bytes.');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    await User.init();
    if (await User.exists({ email })) {
      console.log('The account already exists. Its tasks were kept.');
    } else {
      await createDemo({ email, password });
      console.log('Sample tasks created. Sign in with the demo credentials you supplied.');
    }
  } finally {
    await mongoose.disconnect();
  }
}
