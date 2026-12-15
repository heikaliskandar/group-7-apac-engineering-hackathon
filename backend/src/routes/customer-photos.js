// POST /claims/:id/photos – the customer adds photos to their own claim
// (when reporting it, or later when an officer asks for more information).
import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { requireUser } from '../auth.js';
import { HttpError } from '../errors.js';
import { detectImageType } from '../images.js';
import { STATUS } from '../status.js';
import { loadClaimDetail } from './claim-detail.js';

const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

export default async function customerPhotoRoutes(app, { db, uploadsDir }) {
  app.post(
    '/claims/:id/photos',
    { schema: { params: idParams }, preHandler: requireUser(db, 'CUSTOMER') },
    async (request, reply) => {
      const { id } = request.params;

      const { rows } = await db.query('SELECT customer_id, status FROM claims WHERE id = $1', [id]);
      if (rows.length === 0 || rows[0].customer_id !== request.user.id) {
        throw new HttpError(404, `Claim ${id} not found`);
      }
      if (rows[0].status === STATUS.APPROVED || rows[0].status === STATUS.REJECTED) {
        throw new HttpError(409, `Claim ${id} is ${rows[0].status}; photos can no longer be added`);
      }
      if (!request.isMultipart()) {
        throw new HttpError(400, 'Send photos as multipart/form-data in a field called "photos"');
      }

      // Save each file under a random name (never the user's file name).
      const savedFiles = [];
      try {
        for await (const part of request.files()) {
          const buffer = await part.toBuffer(); // throws 413 if a file is over 5 MB
          const type = detectImageType(buffer);
          if (!type) throw new HttpError(400, `"${part.filename}" is not a JPG, PNG or WebP image`);

          const fileName = `${randomUUID()}.${type}`;
          await writeFile(path.join(uploadsDir, fileName), buffer);
          savedFiles.push(fileName);
        }
        if (savedFiles.length === 0) throw new HttpError(400, 'No photos were sent');

        await db.query(
          'INSERT INTO claim_photos (claim_id, url) SELECT $1, unnest($2::text[])',
          [id, savedFiles.map((f) => `/uploads/${f}`)],
        );
      } catch (err) {
        // Something failed: don't leave half an upload on disk.
        await Promise.all(savedFiles.map((f) => unlink(path.join(uploadsDir, f)).catch(() => {})));
        throw err;
      }

      return reply.code(201).send(await loadClaimDetail(db, id));
    },
  );
}
