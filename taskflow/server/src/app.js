import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { authRoutes } from './routes/auth.js';
import { taskRoutes } from './routes/tasks.js';
import { errorHandler, HttpError } from './middleware/errors.js';

const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
const index = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url));

export function createApp({ serveClient = true, proxyHops = env.TRUST_PROXY_HOPS } = {}) {
  const app = express();
  if (proxyHops) app.set('trust proxy', proxyHops);
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    strictTransportSecurity: env.SESSION_COOKIE_SECURE ?? process.env.NODE_ENV === 'production',
  }));
  app.use('/api', (request, response, next) => {
    response.set('Cache-Control', 'no-store');
    // No CORS is configured. A cross-origin form cannot set this custom header.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.get('X-TaskFlow-Request') !== '1') {
      return next(new HttpError(403, 'Missing required request header.'));
    }
    return next();
  });
  app.use('/api', express.json({ limit: '24kb' }), cookieParser());
  app.get('/api/health', (_request, response) => {
    const connected = mongoose.connection.readyState === 1;
    return response.status(connected ? 200 : 503).json({ database: connected ? 'connected' : 'unavailable' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api', (_request, _response, next) => next(new HttpError(404, 'Endpoint not found.')));
  if (serveClient && existsSync(index)) {
    app.use(express.static(dist, { index: false }));
    app.get('/{*path}', (_request, response) => response.sendFile(index));
  }
  if (!serveClient) app.use((_request, _response, next) => next(new HttpError(404, 'Endpoint not found.')));
  app.use(errorHandler);
  return app;
}
