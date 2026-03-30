import { NestFactory } from '@nestjs/core';
import type { Response } from 'express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { OpenAPIObject } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { assertTenantDbPasswordEncryptionKeyConfigured } from './prisma/tenant-db-password.crypto';

type DocsLang = 'en' | 'zh-TW';

function resolveDocsLang(value: unknown): DocsLang {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'en' || normalized === 'en-us') return 'en';
  if (normalized === 'zh' || normalized === 'zh-tw' || normalized === 'zh_tw') return 'zh-TW';
  return 'zh-TW';
}

const TENANT_SWAGGER_ZH_TW: Record<string, string> = {
  System: '系統',
  'Central Admin': '中央管理',
  'Control Plane': '控制平面',
  'Tenant Settings': '租戶設定',
  'Tenant Users': '租戶使用者',
  'Get welcome message for tenant-management backend.': '取得租戶管理後端歡迎訊息。',
  'Root endpoint response returned.': '已回傳根路徑訊息。',
  'Check tenant-management backend health status.': '檢查租戶管理後端健康狀態。',
  'Backend health status returned.': '已回傳後端健康狀態。',
  'Tenant company code. The service resolves the latest tenant_id-based route before connecting to the tenant database.':
    '租戶公司代碼。服務會先解析最新的 tenant_id 路由，再連到正確租戶資料庫。',
  'Get basic settings for the current tenant.': '取得目前租戶的基本設定。',
  'Tenant settings returned.': '已回傳租戶設定。',
  'List tenant departments.': '列出租戶部門。',
  'Tenant department list returned.': '已回傳租戶部門清單。',
  'List tenant roles.': '列出租戶角色。',
  'Tenant role list returned.': '已回傳租戶角色清單。',
  'Create a tenant department.': '建立租戶部門。',
  'Tenant department created.': '已建立租戶部門。',
  'Create a tenant role.': '建立租戶角色。',
  'Tenant role created.': '已建立租戶角色。',
  'List tenant users.': '列出租戶使用者。',
  'Tenant user list returned.': '已回傳租戶使用者清單。',
  'List tenant user approval requests.': '列出租戶使用者審批申請。',
  'Optional request status filter.': '可選的申請狀態篩選。',
  'Tenant user approval requests returned.': '已回傳租戶使用者審批申請。',
  'Submit tenant user creation requests for approval.': '提交租戶使用者建立申請以供審批。',
  'Tenant user approval request batch accepted.': '已接受租戶使用者審批批次。',
  'Self-approve a tenant user request.': '自動核准租戶使用者申請。',
  'Tenant user request ID.': '租戶使用者申請 ID。',
  'Tenant user request self-approved.': '已自動核准租戶使用者申請。',
  'Get a tenant user by ID.': '依 ID 取得租戶使用者。',
  'Tenant user returned.': '已回傳租戶使用者。',
  'Provision a tenant user directly.': '直接建立租戶使用者。',
  'Tenant user created.': '已建立租戶使用者。',
  'Activate a tenant user.': '啟用租戶使用者。',
  'Tenant user activated.': '已啟用租戶使用者。',
  'Deactivate a tenant user.': '停用租戶使用者。',
  'Tenant user deactivated.': '已停用租戶使用者。',
  'Suspend a tenant user.': '暫停租戶使用者。',
  'Tenant user suspended.': '已暫停租戶使用者。',
  'Update a tenant user.': '更新租戶使用者。',
  'Tenant user updated.': '已更新租戶使用者。',
  'Delete a tenant user.': '刪除租戶使用者。',
  'Tenant user deleted.': '已刪除租戶使用者。',
  'List tenant_db_endpoint records.': '列出租戶資料庫端點。',
  'tenant_db_endpoint list returned.': '已回傳 tenant_db_endpoint 清單。',
  'Get one tenant_db_endpoint by tenantId.': '依 tenantId 取得單一 tenant_db_endpoint。',
  'Tenant registry primary key used by tenant_db_endpoint.': 'tenant_db_endpoint 使用的 tenant_registry 主鍵。',
  'tenant_db_endpoint record returned.': '已回傳 tenant_db_endpoint 記錄。',
  'Update one tenant_db_endpoint by tenantId.': '依 tenantId 更新單一 tenant_db_endpoint。',
  'tenant_db_endpoint record updated.': '已更新 tenant_db_endpoint 記錄。',
  'Set one tenant_db_endpoint to active.': '將單一 tenant_db_endpoint 設為 active。',
  'tenant_db_endpoint status updated to active.': '已將 tenant_db_endpoint 狀態設為 active。',
  'Set one tenant_db_endpoint to draining.': '將單一 tenant_db_endpoint 設為 draining。',
  'tenant_db_endpoint status updated to draining.': '已將 tenant_db_endpoint 狀態設為 draining。',
  'Test one tenant_db_endpoint connection by tenantId.': '依 tenantId 測試單一 tenant_db_endpoint 連線。',
  'Database connection test result returned.': '已回傳資料庫連線測試結果。',
  'Query tenant_db_change_log records.': '查詢 tenant_db_change_log 記錄。',
  'tenant_db_change_log records returned.': '已回傳 tenant_db_change_log 記錄。',
  'List tenants visible to central_admin.': '列出 central_admin 可見的租戶。',
  'Tenant summary list returned.': '已回傳租戶摘要清單。',
  'Get one tenant summary by tenantId.': '依 tenantId 取得單一租戶摘要。',
  'Tenant registry primary key. Compatibility input still accepts companyCode.':
    'tenant_registry 主鍵。相容模式仍接受 companyCode。',
  'Tenant summary returned.': '已回傳租戶摘要。',
  'Update tenant_db_endpoint settings from the central admin console.': '由中央管理主控台更新 tenant_db_endpoint 設定。',
  'Tenant endpoint configuration updated.': '已更新租戶端點設定。',
  'Test one tenant_db_endpoint connection from the central admin console.':
    '由中央管理主控台測試單一 tenant_db_endpoint 連線。',
  'Tenant endpoint connection test result returned.': '已回傳租戶端點連線測試結果。',
  'List tenant users for one tenantId.': '依 tenantId 列出租戶使用者。',
  'Tenant users returned.': '已回傳租戶使用者。',
  'Missing or invalid JWT.': '缺少或無效的 JWT。',
  'Requires central_admin or system_admin role.': '需要 central_admin 或 system_admin 角色。',
  'Requires central_admin role.': '需要 central_admin 角色。',
  'Requires tenant_admin role.': '需要 tenant_admin 角色。',
  'Bearer token forwarded to login-service-backend central APIs.': '轉送到 login-service-backend 中央 API 的 Bearer token。',
  'Bearer token for central_admin access.': 'central_admin 存取使用的 Bearer token。',
  'Paste the JWT access token here.': '請在此貼上 JWT 存取權杖。',
  'Optional endpoint status filter.': '可選的端點狀態篩選。',
  'Tenant user ID.': '租戶使用者 ID。',
  'Database host name or IP.': '資料庫主機名稱或 IP。',
  'Database port.': '資料庫連接埠。',
  'Database name.': '資料庫名稱。',
  'Database login user.': '資料庫登入使用者。',
  'Credential reference, typically backed by environment variables.': '憑證參照，通常對應環境變數。',
  'Encrypted password override used for endpoint rotation.': '端點輪替時使用的加密密碼覆寫值。',
  'Encrypted password override.': '加密密碼覆寫值。',
  'Credential reference used for the tenant endpoint.': '租戶端點使用的憑證參照。',
  'Endpoint lifecycle status.': '端點生命週期狀態。',
  'SSL mode for the database connection.': '資料庫連線的 SSL 模式。',
  'Minimum TLS version.': 'TLS 最低版本。',
  'Whether to verify the database server certificate.': '是否驗證資料庫伺服器憑證。',
  'Optional TLS server name indication.': '可選的 TLS 伺服器名稱指示。',
  'Reference to the CA certificate PEM.': 'CA 憑證 PEM 的參照。',
  'Connection timeout in milliseconds.': '連線逾時毫秒數。',
  'Minimum pool size.': '連線池最小數量。',
  'Maximum pool size.': '連線池最大數量。',
  'Tenant registry primary key used by tenant_db_endpoint and tenant_db_change_log.':
    'tenant_db_endpoint 與 tenant_db_change_log 使用的 tenant_registry 主鍵。',
  'Company code mapped to the latest tenant_id-based routing structure.': '對應最新 tenant_id 路由結構的公司代碼。',
  'Inclusive start timestamp.': '包含在內的起始時間。',
  'Inclusive end timestamp.': '包含在內的結束時間。',
  'Page number, starting from 1.': '頁碼，從 1 開始。',
  'Number of records returned per page.': '每頁回傳筆數。',
  'Department display name.': '部門顯示名稱。',
  'Optional parent department ID.': '可選的上層部門 ID。',
  'Role name.': '角色名稱。',
  'Role category.': '角色類型。',
  'Full name of the tenant user.': '租戶使用者全名。',
  'Primary email address.': '主要電子郵件。',
  'Phone number.': '電話號碼。',
  'Default department ID.': '預設部門 ID。',
  'Default role ID.': '預設角色 ID。',
  'Default role name.': '預設角色名稱。',
  'Additional permission codes.': '額外權限代碼。',
  'Free-form remarks.': '自由備註。',
  'Submission source.': '提交來源。',
  'Requester central user ID.': '申請人中央使用者 ID。',
  'Requester email.': '申請人電子郵件。',
  'Batch title.': '批次標題。',
  'Batch notes.': '批次備註。',
  'Users included in this batch.': '此批次包含的使用者。',
  'Reviewer central user ID.': '審核者中央使用者 ID。',
  'Reviewer email.': '審核者電子郵件。',
  'Approval note.': '核准備註。',
  'Activation remark.': '啟用備註。',
  'Status change remark.': '狀態變更備註。',
  'Updated full name.': '更新後全名。',
  'Updated phone number.': '更新後電話號碼。',
  'Updated user status.': '更新後使用者狀態。',
  'Assigned department IDs.': '指派的部門 ID 清單。',
  'Assigned role IDs.': '指派的角色 ID 清單。',
};

function translateTenantSwaggerText(value: string, lang: DocsLang): string {
  if (lang === 'en') return value;
  return TENANT_SWAGGER_ZH_TW[value] ?? value;
}

function translateSwaggerNode(node: unknown, lang: DocsLang): unknown {
  if (typeof node === 'string') {
    return translateTenantSwaggerText(node, lang);
  }
  if (Array.isArray(node)) {
    return node.map((item) => translateSwaggerNode(item, lang));
  }
  if (node && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node as Record<string, unknown>).map(([key, value]) => [key, translateSwaggerNode(value, lang)]),
    );
  }
  return node;
}

function buildTenantSwaggerDocument(document: OpenAPIObject, lang: DocsLang): OpenAPIObject {
  if (lang === 'en') {
    return document;
  }

  const cloned = JSON.parse(JSON.stringify(document)) as OpenAPIObject;
  const translated = translateSwaggerNode(cloned, lang) as OpenAPIObject;
  if (translated.info) {
    translated.info.title = '租戶管理後端 API';
    translated.info.description = '租戶管理、控制平面與中央管理後端 API 文件。';
  }
  return translated;
}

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
    .setTitle('Tenant Management Backend API')
    .setDescription('Tenant management, control-plane, and central admin backend API documentation.')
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

  const swaggerDocumentEn = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
  });

  const swaggerDocumentZh = buildTenantSwaggerDocument(swaggerDocumentEn, 'zh-TW');

  const docsBasePath = '/api/docs';
  const docsPathEn = 'api/docs/en';
  const docsPathZh = 'api/docs/zh-TW';
  const docsJsonBasePath = '/api/docs-json';
  const docsJsonPathEn = '/api/docs-json/en';
  const docsJsonPathZh = '/api/docs-json/zh-TW';

  SwaggerModule.setup(docsPathEn, app, swaggerDocumentEn, {
    jsonDocumentUrl: docsJsonPathEn,
    customSiteTitle: 'Tenant Management Backend API Docs',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  SwaggerModule.setup(docsPathZh, app, swaggerDocumentZh, {
    jsonDocumentUrl: docsJsonPathZh,
    customSiteTitle: '租戶管理後端 API 文件',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const httpAdapter = app.getHttpAdapter().getInstance();
  httpAdapter.get(docsBasePath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res.redirect(lang === 'en' ? '/api/docs/en' : '/api/docs/zh-TW');
  });

  httpAdapter.get(docsJsonBasePath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res.redirect(lang === 'en' ? docsJsonPathEn : docsJsonPathZh);
  });

  const port = Number(process.env.PORT ?? 31001);
  await app.listen(port, '0.0.0.0');

  console.log(`✅ Tenant Management backend listening on http://0.0.0.0:${port}`);
  console.log(`✅ Tenant docs available at http://0.0.0.0:${port}/api/docs/en`);
  console.log(`✅ Tenant docs available at http://0.0.0.0:${port}/api/docs/zh-TW`);
  console.log(`✅ Tenant OpenAPI JSON available at http://0.0.0.0:${port}/api/docs-json/en`);
  console.log(`✅ Tenant OpenAPI JSON available at http://0.0.0.0:${port}/api/docs-json/zh-TW`);
}

bootstrap();
