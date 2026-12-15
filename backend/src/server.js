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
const app = buildApp({ db, logger: true, frontendOrigin: process.env.FRONTEND_ORIGIN, summarize });
if (!process.env.ANTHROPIC_API_KEY) app.log.warn('ANTHROPIC_API_KEY not set: AI summaries use the rule-based fallback');
await app.listen({ port: Number(process.env.PORT) || 8000, host: '0.0.0.0' });
