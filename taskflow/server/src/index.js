import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { User } from './models/user.js';
import { Task } from './models/task.js';

try {
  await connectDatabase();
  await Promise.all([User.init(), Task.init()]);
  const server = createApp().listen(env.PORT, '0.0.0.0', () => console.log('TaskFlow listening on port ' + env.PORT));
  server.on('error', async error => {
    console.error('Could not start TaskFlow:', error.code);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
  const shutdown = () => server.close(() => mongoose.disconnect());
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
} catch (error) {
  console.error('Could not initialize TaskFlow:', error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
}
