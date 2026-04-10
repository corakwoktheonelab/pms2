/* main.ts */

import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ServiceMarketplacePreflightService } from './central/core/service-marketplace/services/service-marketplace-preflight.service';
import { assertTenantDbPasswordEncryptionKeyConfigured } from './shared/utils/tenant-db-password.crypto';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';

async function bootstrap() {
  assertTenantDbPasswordEncryptionKeyConfigured();
  const app = await NestFactory.create(AppModule);

  // Enable CORS — origins driven by CORS_ORIGINS env var (comma-separated)
  const defaultOrigins = [
    'http://localhost:3000',
    'http://localhost:40000',
    'http://localhost:41002',
    'http://localhost:41003',
    'http://localhost:41004',
    'http://localhost:49999',
  ].join(',');
  const corsOrigins = (process.env.CORS_ORIGINS || defaultOrigins)
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      try {
        const parsed = new URL(origin);
        const sameLabHosts = new Set(['localhost', '127.0.0.1', '10.14.1.22', '10.14.1.24']);
        if (sameLabHosts.has(parsed.hostname)) {
          callback(null, true);
          return;
        }
      } catch (_) {}
      callback(new Error(`CORS origin not allowed: ${origin}`), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-tenant-code',
      'x-company-code',
      'x-service-key',
      'x-trace-id',
    ],
    credentials: true,
  });

  // ── Global Exception Filter ──
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ── Swagger API 文件設定 ──
  const swaggerConfig = new DocumentBuilder()
    .setTitle('PMS 後端服務 API')
    .setDescription(
      '此文件提供 PMS 後端服務的所有 API 端點說明，包含認證、MFA 驗證、登入歷程、專案管理及報表產出等功能。',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: '請輸入 JWT 權杖' },
      'JWT',
    )
    .addTag('認證', '登入、MFA 驗證等認證相關端點')
    .addTag('登入歷程', '登入歷史紀錄查詢')
    .addTag('專案管理', 'LIMS 專案 CRUD 操作')
    .addTag('報表', '報表產出與下載')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api-docs', app, document);

  const marketplacePreflightService = app.get(ServiceMarketplacePreflightService);
  const marketplacePreflight = await marketplacePreflightService.assertStartupReady();

  const port = Number(process.env.PORT ?? 39999);
  await app.listen(port);

  console.log(`✅ PMS backend listening on http://localhost:${port}`);
  console.log(`📄 Swagger 文件：http://localhost:${port}/api-docs`);
  console.log(`   CORS origins: ${corsOrigins.join(', ')}`);
  console.log(
    `   Marketplace preflight: ${marketplacePreflight.status} (${marketplacePreflight.summary})`,
  );
}
bootstrap();
