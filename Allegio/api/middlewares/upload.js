import crypto from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { LIMITS } from "../constants.js";
import { createError } from "../services/errors.js";

export const UPLOAD_DIR = path.join(import.meta.dirname, "..", "uploads");

// Decide the type from the file's first bytes: names and declared types can lie.
function typeOf(buffer) {
  const hex = buffer.toString("hex", 0, 12);
  if (hex.startsWith("ffd8ff")) return "jpg";
  if (hex.startsWith("89504e470d0a1a0a")) return "png";
  if (/^52494646.{8}57454250$/.test(hex)) return "webp"; // RIFF....WEBP
}

export const receivePhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: LIMITS.maxPhotos },
}).array("photos");

/** Checks all files before writing any, then returns their public paths. */
export async function savePhotos(files) {
  const typed = files.map((file) => ({ file, type: typeOf(file.buffer) }));
  if (typed.some(({ type }) => !type)) throw createError(400, "Photos must be JPEG, PNG or WebP images.");
  return Promise.all(
    typed.map(async ({ file, type }) => {
      const name = `${crypto.randomUUID()}.${type}`;
      await writeFile(path.join(UPLOAD_DIR, name), file.buffer);
      return `/uploads/${name}`;
    })
  );
}

export async function removePhoto(photo) {
  if (!photo.startsWith("/uploads/")) return; // sample photos belong to the client
  await unlink(path.join(UPLOAD_DIR, path.basename(photo))).catch((err) => {
    if (err.code !== "ENOENT") console.error("Could not delete photo", photo, err);
  });
}
