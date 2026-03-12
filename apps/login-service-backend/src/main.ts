import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

function resolveCorsOrigins(): string[] {
  const configured = String(process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const defaults = [
    'http://localhost:49999',
    'http://localhost:3100',
    'http://localhost:3000',
    'http://localhost:3001',
  ];
  return Array.from(new Set([...configured, ...defaults]));
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const corsOrigins = resolveCorsOrigins();

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 5002);
  await app.listen(port);

  console.log(`✅ PMS backend listening on http://localhost:${port}`);
  console.log(`✅ CORS origins: ${corsOrigins.join(', ')}`);
}

bootstrap();
