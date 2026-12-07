import app from '../app.js';
import { ensureDatabaseConnected } from '../config/db.js';
import { initCloudinary } from '../config/cloudinary.js';

let cloudinaryReady = false;

export default async function handler(req, res) {
  if (!cloudinaryReady) {
    initCloudinary();
    cloudinaryReady = true;
  }
  await ensureDatabaseConnected();
  return app(req, res);
}
