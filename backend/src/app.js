import Fastify from 'fastify';
import cors from '@fastify/cors';
import { HttpError } from './errors.js';
import claimDetailRoutes from './routes/claim-detail.js';
import customerRoutes from './routes/customer.js';
// Officer team: add `import officerRoutes from './routes/officer.js';` and register it below.

// Builds the app without starting it, so tests can pass in a fake database.
export function buildApp({ db, logger = false, frontendOrigin = 'http://localhost:3000' }) {
  const app = Fastify({ logger });

  app.register(cors, { origin: frontendOrigin });

  // One place that turns errors into clear JSON responses.
  app.setErrorHandler((err, request, reply) => {
    if (err.validation) return reply.code(400).send({ error: err.message });
    if (err instanceof HttpError) return reply.code(err.statusCode).send({ error: err.message });
    request.log.error(err);
    return reply.code(500).send({ error: 'Something went wrong' });
  });

  app.get('/health', async () => ({ ok: true }));
  app.register(claimDetailRoutes, { db });
  app.register(customerRoutes, { db });

  return app;
}
