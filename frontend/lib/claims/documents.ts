import { z } from "zod";

/**
 * Rules for photos attached to a claim. They match the backend (backend/src/images.js):
 * JPG, PNG or WebP only, at most 5 MB each and 5 per upload.
 */

export const ACCEPTED_FILE_TYPES: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

export const MAX_FILE_MB = 5;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const MAX_FILES = 5;

/** For the file input's accept attribute. */
export const ACCEPT_ATTRIBUTE = Object.keys(ACCEPTED_FILE_TYPES).join(",");

/** Shown before the person picks anything, so there are no surprises. */
export const FILE_RULES_TEXT = `Photos (JPG, PNG or WebP) · up to ${MAX_FILE_MB} MB each · up to ${MAX_FILES} files`;

/** A file that has finished uploading. Only its URL is saved on the claim. */
export const uploadedFileSchema = z.object({
  url: z.string(),
  name: z.string(),
  size: z.number(),
  type: z.string(),
});
export type UploadedFile = z.infer<typeof uploadedFileSchema>;

/**
 * Why a file can't be added, as a sentence that says what to do, or null if it is fine.
 * `alreadyChosen` counts files already added or uploading.
 */
export function fileProblem(file: File, alreadyChosen: number): string | null {
  if (!(file.type in ACCEPTED_FILE_TYPES)) {
    return `${file.name} can't be added. Please choose a photo (JPG, PNG or WebP).`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `${file.name} is larger than ${MAX_FILE_MB} MB. Please choose a smaller file.`;
  }
  if (alreadyChosen >= MAX_FILES) {
    return `${file.name} wasn't added: you can add up to ${MAX_FILES} files.`;
  }
  return null;
}

export type FileKind = "image" | "pdf" | "other";

/** What a saved file URL points at, and a name to show for it. */
export function describeFileUrl(url: string, index = 0): { name: string; kind: FileKind } {
  if (url.startsWith("data:")) {
    // Mock uploads keep the file name after "#" (ignored when the browser loads the data).
    const name = decodeURIComponent(url.split("#")[1] ?? "") || `Photo ${index + 1}`;
    return { name, kind: url.startsWith("data:image/") ? "image" : "other" };
  }
  const path = url.split(/[?#]/)[0] ?? url;
  const name = decodeURIComponent(path.split("/").pop() || `File ${index + 1}`);
  if (/\.(jpe?g|png|webp|gif|avif)$/i.test(name)) return { name, kind: "image" };
  if (/\.pdf$/i.test(name)) return { name, kind: "pdf" };
  return { name, kind: "other" };
}
