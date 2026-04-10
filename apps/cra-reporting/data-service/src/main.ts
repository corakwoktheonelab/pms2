import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

const PLACEHOLDER_SECRETS = new Set(['replace_with_internal_service_token']);

function parseAllowedOrigins(value: string | undefined) {
  return new Set(
    String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

async function bootstrap() {
  validateRequiredSecrets();
  const app = await NestFactory.create(AppModule);

  const allowedOrigins = parseAllowedOrigins(
    process.env.DATA_SERVICE_CORS_ALLOWED_ORIGINS,
  );

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      callback(null, allowedOrigins.has(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-company-code',
      'x-service-token',
      'x-trace-id',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 32005);
  await app.listen(port, '0.0.0.0');

  console.log(`CRA Reporting data service listening on http://0.0.0.0:${port}`);
}

void bootstrap();

function validateRequiredSecrets() {
  const value = String(process.env.DATA_SERVICE_INTERNAL_TOKEN || '').trim();
  if (!value) {
    throw new Error('DATA_SERVICE_INTERNAL_TOKEN must be configured before startup');
  }

  if (PLACEHOLDER_SECRETS.has(value)) {
    throw new Error(
      'DATA_SERVICE_INTERNAL_TOKEN must not use the repository placeholder value',
    );
  }
}
