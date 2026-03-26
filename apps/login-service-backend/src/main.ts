
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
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

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function resolvePublicBaseUrl(
  explicitUrl: string | undefined,
  portEnvValue: string | undefined,
  runtimePort: number,
): string {
  if (explicitUrl?.trim()) {
    return normalizeBaseUrl(explicitUrl);
  }

  const publicPort = Number(portEnvValue ?? runtimePort);
  const safePort = Number.isFinite(publicPort) && publicPort > 0 ? publicPort : runtimePort;
  return `http://localhost:${safePort}`;
}

function resolveInternalBaseUrl(
  explicitUrl: string | undefined,
  host: string,
  portEnvValue: string | undefined,
  defaultPort: number,
): string {
  if (explicitUrl?.trim()) {
    return normalizeBaseUrl(explicitUrl);
  }

  const resolvedPort = Number(portEnvValue ?? defaultPort);
  const safePort = Number.isFinite(resolvedPort) && resolvedPort > 0 ? resolvedPort : defaultPort;
  return `http://${host}:${safePort}`;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const corsOrigins = resolveCorsOrigins();
  const docsCacheKey = String(Date.now());

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 5002);
  const loginBackendBaseUrl = resolvePublicBaseUrl(
    process.env.LOGIN_BACKEND_PUBLIC_URL ?? process.env.BACKEND_PUBLIC_URL,
    process.env.LOGIN_BACKEND_PORT,
    port,
  );
  const tenantManagementBaseUrl = resolvePublicBaseUrl(
    process.env.TENANT_MGMT_BACKEND_PUBLIC_URL,
    process.env.TENANT_MGMT_BACKEND_PORT,
    31001,
  );
  const systemMonitorBaseUrl = resolvePublicBaseUrl(
    process.env.SYSTEM_MONITOR_BACKEND_PUBLIC_URL,
    process.env.SYSTEM_MONITOR_BACKEND_PORT,
    31003,
  );
  const tenantManagementInternalBaseUrl = resolveInternalBaseUrl(
    process.env.TENANT_MGMT_BACKEND_INTERNAL_URL,
    'tenant-management-backend',
    process.env.TENANT_MGMT_BACKEND_PORT,
    31001,
  );
  const systemMonitorInternalBaseUrl = resolveInternalBaseUrl(
    process.env.SYSTEM_MONITOR_BACKEND_INTERNAL_URL,
    'system-monitor-backend',
    process.env.SYSTEM_MONITOR_BACKEND_PORT,
    31003,
  );

  const expressApp = app.getHttpAdapter().getInstance();
  const docsProxyTargets = {
    'tenant-management': `${tenantManagementInternalBaseUrl}/api/docs-json`,
    'system-monitor': `${systemMonitorInternalBaseUrl}/api/docs-json`,
  } as const;

  expressApp.get('/api/docs-index/:service', async (req: { params: { service?: string } }, res: any) => {
    const service = String(req.params?.service ?? '').trim();
    const targetUrl = docsProxyTargets[service as keyof typeof docsProxyTargets];

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (!targetUrl) {
      res.status(404).json({
        message: `Unknown docs target: ${service || '(empty)'}`,
      });
      return;
    }

    try {
      const response = await fetch(targetUrl);
      const bodyText = await response.text();

      if (!response.ok) {
        res.status(502).json({
          message: `Failed to fetch upstream OpenAPI document from ${targetUrl}`,
          upstreamStatus: response.status,
          upstreamBody: bodyText.slice(0, 1000),
        });
        return;
      }

      res.setHeader('Cache-Control', 'no-store');
      res.type('application/json').send(bodyText);
    } catch (error) {
      res.status(502).json({
        message: `Failed to fetch upstream OpenAPI document from ${targetUrl}`,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  const swaggerIndexConfig = new DocumentBuilder()
    .setTitle('OS 後端 API 文件入口')
    .setDescription(
      '整合 login-service-backend、tenant-management-service 與 system-monitor-service 的 Swagger 文件入口。',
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
  const swaggerIndexDocument = SwaggerModule.createDocument(app, swaggerIndexConfig, {
    deepScanRoutes: true,
  });

  SwaggerModule.setup('api/docs', app, swaggerIndexDocument, {
    jsonDocumentUrl: 'api/docs-json',
    explorer: true,
    customSiteTitle: 'OS 後端 API 文件入口',
    swaggerOptions: {
      layout: 'StandaloneLayout',
      persistAuthorization: true,
      urlsPrimaryName: 'Login Service Backend',
      urls: [
        {
          url: `/api/docs-json?v=${docsCacheKey}`,
          name: 'Login Service Backend',
        },
        {
          url: `/api/docs-index/tenant-management?v=${docsCacheKey}`,
          name: 'Tenant Management Backend',
        },
        {
          url: `/api/docs-index/system-monitor?v=${docsCacheKey}`,
          name: 'System Monitor Backend',
        },
      ],
    },
  });

  await app.listen(port);

  console.log(`✅ PMS backend listening on http://localhost:${port}`);
  console.log(`✅ API docs available at ${loginBackendBaseUrl}/api/docs`);
  console.log(`✅ OpenAPI JSON available at ${loginBackendBaseUrl}/api/docs-json`);
  console.log(`✅ Tenant Management OpenAPI proxy: ${loginBackendBaseUrl}/api/docs-index/tenant-management`);
  console.log(`✅ System Monitor OpenAPI proxy: ${loginBackendBaseUrl}/api/docs-index/system-monitor`);
  console.log(`✅ Tenant Management backend docs target: ${tenantManagementBaseUrl}/api/docs`);
  console.log(`✅ System Monitor backend docs target: ${systemMonitorBaseUrl}/api/docs`);
  console.log(`✅ CORS origins: ${corsOrigins.join(', ')}`);
}

bootstrap();
