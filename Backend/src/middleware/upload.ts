import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

const ALLOWED_EXTENSIONS = new Set(['.csv', '.png', '.jpg', '.jpeg', '.webp', '.pdf']);

function resolveUploadDir(): string {
  const configured = getEnv().UPLOAD_DIR || 'uploads';
  const dir = path.resolve(process.cwd(), configured);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, resolveUploadDir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

export const secureUpload = multer({
  storage,
  limits: {
    fileSize: Math.max(1, getEnv().UPLOAD_MAX_FILE_SIZE_MB) * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new AppError(400, 'Unsupported file type. Allowed: CSV, PNG, JPG, WEBP, PDF', 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

export const memoryCsvUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(1, getEnv().UPLOAD_MAX_FILE_SIZE_MB) * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.csv') {
      return cb(new AppError(400, 'Only .csv files are accepted for bulk upload', 'INVALID_CSV_FILE'));
    }
    cb(null, true);
  },
});
