import { createSummarizer } from './ai-summary.js';
import { buildApp } from './app.js';
import { createPool } from './db.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env');
  process.exit(1);
}

const db = createPool(databaseUrl);
const summarize = createSummarizer();
const app = buildApp({
  db,
  logger: true,
  frontendOrigin: process.env.FRONTEND_ORIGIN,
  summarize,
  allowUsernameHeader: process.env.ALLOW_USERNAME_HEADER === 'true',
  sessionHours: Number(process.env.SESSION_HOURS) || 8,
});
if (process.env.ALLOW_USERNAME_HEADER === 'true') app.log.warn('ALLOW_USERNAME_HEADER is on: anyone can act as any user. Development only!');
if (!process.env.ANTHROPIC_API_KEY) app.log.warn('ANTHROPIC_API_KEY not set: AI summaries use the rule-based fallback');
await app.listen({ port: Number(process.env.PORT) || 8000, host: '0.0.0.0' });
