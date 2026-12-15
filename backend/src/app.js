import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import { HttpError } from './errors.js';
import { MAX_PHOTO_BYTES, MAX_PHOTOS_PER_UPLOAD } from './images.js';
import authRoutes from './routes/auth.js';
import claimDetailRoutes from './routes/claim-detail.js';
import customerRoutes from './routes/customer.js';
import customerClaimChangeRoutes from './routes/customer-claim-changes.js';
import customerPhotoRoutes from './routes/customer-photos.js';
import customerTrackingRoutes from './routes/customer-tracking.js';
import customerNotificationRoutes from './routes/customer-notifications.js';
// Officer team: add `import officerRoutes from './routes/officer.js';` and register it below.

const DEFAULT_UPLOADS_DIR = path.resolve(import.meta.dirname, '..', 'uploads');

// Builds the app without starting it, so tests can pass in a fake database.
export function buildApp({
  db,
  logger = false,
  frontendOrigin = 'http://localhost:3000',
  uploadsDir = DEFAULT_UPLOADS_DIR,
  summarize = null, // AI summary function (see ai-summary.js); tests leave it off
  allowUsernameHeader = false, // developer shortcut: X-Username header instead of signing in
  sessionHours = 8,
}) {
  const app = Fastify({ logger });
  mkdirSync(uploadsDir, { recursive: true });

  app.decorate('allowUsernameHeader', allowUsernameHeader);

  app.register(cors, { origin: frontendOrigin, methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'] });
  app.register(multipart, { limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS_PER_UPLOAD } });
  // Uploaded photos are served at /uploads/<file>
  app.register(fastifyStatic, { root: uploadsDir, prefix: '/uploads/' });

  // One place that turns errors into clear JSON responses.
  app.setErrorHandler((err, request, reply) => {
    if (err.validation) return reply.code(400).send({ error: err.message });
    if (err instanceof HttpError) return reply.code(err.statusCode).send({ error: err.message });
    // Errors from Fastify plugins that already carry a 4xx code (e.g. 413 file too large)
    if (err.statusCode >= 400 && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.message });
    request.log.error(err);
    return reply.code(500).send({ error: 'Something went wrong' });
  });

  app.get('/health', async () => ({ ok: true }));
  app.register(authRoutes, { db, sessionHours });
  app.register(claimDetailRoutes, { db });
  app.register(customerRoutes, { db, summarize });
  app.register(customerClaimChangeRoutes, { db, summarize });
  app.register(customerPhotoRoutes, { db, uploadsDir });
  app.register(customerTrackingRoutes, { db });
  app.register(customerNotificationRoutes, { db });

  return app;
}
