import { ApiError } from "../api-error";
import type { UploadOptions } from "../types";

/** Photos are shrunk to this size so the mock can keep them in localStorage. */
const MAX_IMAGE_SIDE = 960;
const TICK_MS = process.env.NODE_ENV === "test" ? 0 : 120;

/**
 * MOCK upload: reports progress like a real upload, then returns a URL for the file.
 * - Photos become a small data URL (the name kept after "#"), so they can be previewed later.
 * - Other files (PDFs) get a placeholder /uploads/... URL: the mock keeps their name only.
 * TODO(backend): replace with a multipart POST once the upload endpoint exists.
 */
export async function readAsStoredUrl(
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<string> {
  // Bigger files take a little longer, like on a real connection.
  const steps = Math.min(12, 4 + Math.ceil(file.size / (512 * 1024)));
  for (let step = 1; step <= steps; step++) {
    if (signal?.aborted) throw new ApiError(499, "Upload cancelled.");
    await new Promise((resolve) => setTimeout(resolve, TICK_MS));
    onProgress?.(Math.round((step / steps) * 95));
  }

  const name = encodeURIComponent(file.name);
  const url = file.type.startsWith("image/")
    ? `${await shrinkImage(file).catch(() => `/uploads/${name}`)}#${name}`
    : `/uploads/${name}`;
  onProgress?.(100);
  return url.startsWith("/uploads/") ? url.split("#")[0]! : url;
}

/** Draws the photo onto a canvas no bigger than MAX_IMAGE_SIDE and returns it as a JPEG data URL. */
async function shrinkImage(file: File): Promise<string> {
  if (typeof createImageBitmap !== "function") throw new Error("No image support");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas support");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
