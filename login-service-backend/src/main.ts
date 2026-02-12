/* maint.ts */
/*
 * This is the main entry point for the NestJS application. It bootstraps the app and sets up global configurations.
 * The app listens on port 5001 and has CORS enabled to allow requests from the frontend.
 */


import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for frontend
  const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: ['http://localhost:3002','http://10.14.1.24:3002'], // Frontend URL (changed to 3002)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = Number(process.env.PORT ?? 5002);
  await app.listen(port);

  console.log(`🚀 PMS backend listening on http://localhost:${port}`);
}

bootstrap();
