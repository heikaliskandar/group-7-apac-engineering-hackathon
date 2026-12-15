import { buildApp } from './app.js';
import { createPool } from './db.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env');
  process.exit(1);
}

const db = createPool(databaseUrl);
const app = buildApp({ db, logger: true, frontendOrigin: process.env.FRONTEND_ORIGIN });
await app.listen({ port: Number(process.env.PORT) || 8000, host: '0.0.0.0' });
