import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function storeFlowerImage({ buffer, mimeType }) {
  const ext = MIME_TO_EXT[mimeType] || 'jpg';
  const retentionDays = isCloudinaryConfigured() ? 90 : 30;
  const retentionExpiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000);

  if (isCloudinaryConfigured()) {
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'bloomrakshak/scans',
          resource_type: 'image',
          tags: ['bloomrakshak', 'flower-scan'],
        },
        (error, result) => {
          if (error) return reject(error);
          return resolve(result);
        }
      );
      stream.end(buffer);
    });

    return {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      storageProvider: 'cloudinary',
      mimeType,
      retentionExpiresAt,
    };
  }

  // Vercel serverless filesystems are read-only outside /tmp and ephemeral;
  // do not claim persistent storage when Cloudinary is unconfigured.
  if (env.IS_VERCEL) {
    return {
      url: '',
      publicId: '',
      storageProvider: 'ephemeral_serverless',
      mimeType,
      retentionExpiresAt: new Date(),
    };
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const filename = `br-${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(LOCAL_UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    storageProvider: 'local',
    mimeType,
    retentionExpiresAt,
  };
}

export async function deleteStoredImage(imageMeta) {
  if (!imageMeta || !imageMeta.publicId) return;
  try {
    if (imageMeta.storageProvider === 'cloudinary' && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(imageMeta.publicId, { resource_type: 'image' });
      return;
    }
    if (imageMeta.storageProvider === 'local' && !env.IS_VERCEL) {
      const safeName = path.basename(imageMeta.publicId);
      const targetPath = path.join(LOCAL_UPLOADS_DIR, safeName);
      await fs.unlink(targetPath);
    }
  } catch {
    // Cleanup errors must not block scan record deletion
  }
}

export async function purgeExpiredLocalImages() {
  if (env.IS_VERCEL) return;
  try {
    await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
    const entries = await fs.readdir(LOCAL_UPLOADS_DIR);
    const maxAgeMs = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    for (const file of entries) {
      if (file === '.gitkeep') continue;
      const filePath = path.join(LOCAL_UPLOADS_DIR, file);
      const stat = await fs.stat(filePath);
      if (now - stat.mtimeMs > maxAgeMs) {
        await fs.unlink(filePath);
      }
    }
  } catch {
    // Best-effort retention cleanup
  }
}
