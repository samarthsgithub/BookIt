import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';

if (env.cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Stores an image and returns its public URL.
 * Production uses Cloudinary. Without Cloudinary keys (local dev / docker) files are written to
 * ./uploads and served by Express at /uploads, which the frontend proxies.
 */
export async function uploadImage(file: Express.Multer.File, folder: string): Promise<string> {
  if (env.cloudinaryEnabled) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `eventhub/${folder}`, resource_type: 'image' },
        (error, result) => (error || !result ? reject(error) : resolve(result.secure_url)),
      );
      stream.end(file.buffer);
    });
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const filename = `${folder}-${randomUUID()}.${EXTENSIONS[file.mimetype] ?? 'bin'}`;
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, filename), file.buffer);
  return `${env.FRONTEND_URL}/uploads/${filename}`;
}
