import { NestFactory } from '@nestjs/core';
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

  const port = Number(process.env.PORT ?? 31001);
  await app.listen(port, '0.0.0.0');

  console.log(`✅ Tenant Management backend listening on http://0.0.0.0:${port}`);
}

bootstrap();
