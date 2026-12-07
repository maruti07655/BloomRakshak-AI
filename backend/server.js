import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { initCloudinary } from './config/cloudinary.js';
import { purgeExpiredLocalImages } from './services/cloudinaryService.js';

async function bootstrap() {
  initCloudinary();
  await purgeExpiredLocalImages();
  const dbStatus = await connectDatabase();

  const server = app.listen(env.PORT, () => {
    console.log(`[BloomRakshak AI] Backend listening on http://localhost:${env.PORT}`);
    console.log(
      `[BloomRakshak AI] Database: ${dbStatus.connected ? 'connected' : dbStatus.lastError || 'not configured'}`
    );
  });

  const gracefulShutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
}

bootstrap();
