import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

const PLACEHOLDER_SECRETS = new Set([
  'replace_with_strong_secret',
  'replace_with_internal_service_token',
]);
const HOSTNAME_PLACEHOLDER = '{hostname}';

function parseAllowedOrigins(value: string | undefined) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildDefaultAllowedOrigins(
  frontendPort: number,
  osPort: number,
  loginPort: number,
) {
  return [
    `http://localhost:${frontendPort}`,
    `http://127.0.0.1:${frontendPort}`,
    `http://host.docker.internal:${frontendPort}`,
    `http://${HOSTNAME_PLACEHOLDER}:${frontendPort}`,
    `http://localhost:${osPort}`,
    `http://127.0.0.1:${osPort}`,
    `http://host.docker.internal:${osPort}`,
    `http://${HOSTNAME_PLACEHOLDER}:${osPort}`,
    `http://localhost:${loginPort}`,
    `http://127.0.0.1:${loginPort}`,
    `http://host.docker.internal:${loginPort}`,
    `http://${HOSTNAME_PLACEHOLDER}:${loginPort}`,
  ];
}

function normalizeOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch (_) {
    return null;
  }
}

function isOriginAllowed(origin: string, allowedOrigins: string[]) {
  const normalizedOrigin = normalizeOrigin(origin);
  if (!normalizedOrigin) {
    return false;
  }

  return allowedOrigins.some((pattern) => {
    if (!pattern) {
      return false;
    }

    if (pattern.includes(HOSTNAME_PLACEHOLDER)) {
      try {
        const originUrl = new URL(normalizedOrigin);
        const resolvedPattern = pattern.replaceAll(
          HOSTNAME_PLACEHOLDER,
          originUrl.hostname,
        );
        return normalizeOrigin(resolvedPattern) === normalizedOrigin;
      } catch (_) {
        return false;
      }
    }

    return normalizeOrigin(pattern) === normalizedOrigin;
  });
}

async function bootstrap() {
  validateRequiredSecrets();
  const app = await NestFactory.create(AppModule);

  const frontendPort = Number(process.env.FRONTEND_PORT ?? 41005);
  const osPort = Number(process.env.OS_FRONTEND_PORT ?? 40000);
  const loginPort = Number(process.env.LOGIN_FRONTEND_PORT ?? 49999);
  const allowedOrigins = Array.from(
    new Set([
      ...buildDefaultAllowedOrigins(frontendPort, osPort, loginPort),
      ...parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS),
    ]),
  );

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || isOriginAllowed(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }

      callback(new Error('CORS origin is not allowed'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'x-company-code',
      'x-target-company-code',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 31005);
  await app.listen(port, '0.0.0.0');

  console.log(`CRA Reporting backend listening on http://0.0.0.0:${port}`);
}

void bootstrap();

function validateRequiredSecrets() {
  assertSecretConfigured('JWT_SECRET');
  assertSecretConfigured('DATA_SERVICE_INTERNAL_TOKEN');
}

function assertSecretConfigured(name: string) {
  const value = String(process.env[name] || '').trim();
  if (!value) {
    throw new Error(`${name} must be configured before startup`);
  }

  if (PLACEHOLDER_SECRETS.has(value)) {
    throw new Error(`${name} must not use the repository placeholder value`);
  }
}
