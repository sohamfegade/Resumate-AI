import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const MAX_RESUME_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_RESUME_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new ApiError(400, 'Unsupported file extension. Please upload a PDF or DOCX resume.'));
    }

    // Some clients send application/octet-stream for .docx/.pdf; verify magic bytes after upload as well.
    if (mime && mime !== 'application/octet-stream' && !ALLOWED_MIME_TYPES.has(mime)) {
      return cb(new ApiError(400, 'Unsupported file type. Only PDF and DOCX resumes are supported.'));
    }

    return cb(null, true);
  },
});

/**
 * Verify file signature bytes match PDF (%PDF-) or DOCX (ZIP PK header).
 */
export function detectValidatedFileType(file) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new ApiError(400, 'The uploaded file is empty. Please choose a valid PDF or DOCX resume.');
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  const header = file.buffer.subarray(0, 5);

  if (ext === '.pdf') {
    const isPdfSignature = header.toString('ascii').startsWith('%PDF-');
    if (!isPdfSignature) {
      throw new ApiError(400, 'Invalid PDF file. The file header does not match a valid PDF document.');
    }
    return 'pdf';
  }

  if (ext === '.docx') {
    const isZipSignature = file.buffer.length >= 4 && file.buffer[0] === 0x50 && file.buffer[1] === 0x4b;
    if (!isZipSignature) {
      throw new ApiError(400, 'Invalid DOCX file. The file does not match a valid Word OpenXML archive.');
    }
    return 'docx';
  }

  throw new ApiError(400, 'Unsupported file format. Please upload a PDF or DOCX file.');
}

export const uploadSingleResume = upload.single('resume');

