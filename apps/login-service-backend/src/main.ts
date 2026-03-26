import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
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

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PMS Backend API')
    .setDescription('Internal API documentation for authentication, tenant, and central services.')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the JWT access token here.',
      },
      'JWT',
    )
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
  });
  const swaggerPath = 'api/docs';
  const swaggerJsonPath = 'api/docs-json';

  SwaggerModule.setup(swaggerPath, app, swaggerDocument, {
    jsonDocumentUrl: swaggerJsonPath,
    customSiteTitle: 'PMS Backend API Docs',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const port = Number(process.env.PORT ?? 5002);
  await app.listen(port);

  console.log(`✅ PMS backend listening on http://localhost:${port}`);
  console.log(`✅ API docs available at http://localhost:${port}/${swaggerPath}`);
  console.log(`✅ OpenAPI JSON available at http://localhost:${port}/${swaggerJsonPath}`);
  console.log(`✅ CORS origins: ${corsOrigins.join(', ')}`);
}

bootstrap();
