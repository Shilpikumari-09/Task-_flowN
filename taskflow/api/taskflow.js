import { createApp } from '../server/src/app.js';
import { connectDatabase } from '../server/src/config/database.js';
import { env } from '../server/src/config/env.js';
import { User } from '../server/src/models/user.js';
import { Task } from '../server/src/models/task.js';

const app = createApp({ serveClient: false, proxyHops: env.TRUST_PROXY_HOPS ?? 1 });
let databaseReady;

async function initializeDatabase() {
  await connectDatabase();
  await Promise.all([User.init(), Task.init()]);
}

export default async function handler(request, response) {
  // Vercel may forward the rewritten URL instead of the original API path.
  const url = new URL(request.url, 'http://localhost');
  const path = url.searchParams.get('__taskflow_path');
  if (url.pathname === '/api/taskflow' && path !== null) {
    url.pathname = '/api/' + path;
    url.searchParams.delete('__taskflow_path');
    request.url = url.pathname + url.search;
  }

  // Share initialization across requests handled by the same function instance.
  databaseReady ??= initializeDatabase().catch(error => {
    databaseReady = undefined;
    throw error;
  });

  try {
    await databaseReady;
  } catch (error) {
    console.error('TaskFlow database unavailable:', error.name);
    response.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({
      message: 'The database is unavailable. Try again shortly.',
      ...(url.pathname === '/api/health' && { database: 'unavailable' }),
    }));
    return;
  }

  app(request, response);
}
