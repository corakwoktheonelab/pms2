import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { assertTenantDbPasswordEncryptionKeyConfigured } from './prisma/tenant-db-password.crypto';

async function bootstrap() {
  assertTenantDbPasswordEncryptionKeyConfigured();
  const app = await NestFactory.create(AppModule);

  // Enable CORS for tenant frontend + OS shell iframe embedding
  app.enableCors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-company-code'],
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('租戶管理服務 API')
    .setDescription(
      '提供租戶設定、租戶使用者、控制平面與中央管理 API。中央資料表 tenant_db_endpoint 最新結構以 tenant_id 為主鍵，tenant_code 僅保留相容用途。',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'JWT',
    )
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument, {
    jsonDocumentUrl: 'api/docs-json',
  });

  const port = Number(process.env.PORT ?? 31001);
  await app.listen(port, '0.0.0.0');

  console.log(`✅ Tenant Management backend listening on http://0.0.0.0:${port}`);
  console.log(`✅ API docs available at http://0.0.0.0:${port}/api/docs`);
  console.log(`✅ OpenAPI JSON available at http://0.0.0.0:${port}/api/docs-json`);
}

bootstrap();
