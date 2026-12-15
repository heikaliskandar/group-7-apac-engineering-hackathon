import pg from 'pg';

export function createPool(connectionString) {
  return new pg.Pool({ connectionString });
}

// Runs fn inside one transaction: everything is saved, or nothing is.
export async function withTransaction(db, fn) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
