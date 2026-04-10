import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestFactory } from '@nestjs/core';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import type { Response } from 'express';
import { AppModule } from './app.module';
import { ServiceMarketplacePreflightService } from './central/core/service-marketplace/services/service-marketplace-preflight.service';
import { assertTenantDbPasswordEncryptionKeyConfigured } from './shared/utils/tenant-db-password.crypto';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';



function resolveCorsOrigins(): string[] {
  const configured = String(process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const defaults = [
    'http://localhost:4999',
    'http://localhost:4000',
    'http://localhost:49999',
    'http://localhost:3999',
    'http://localhost:3100',
    'http://localhost:3000',
    'http://localhost:3001',
  ];
  return Array.from(new Set([...configured, ...defaults]));
}

function createCorsOriginChecker(): (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => void {
  return (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      callback(null, true);
      return;
    }

    // Allow localhost and 127.0.0.1 with any port
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
      return;
    }

    // Allow common local network IPs
    if (/^https?:\/\/(192\.168\.|10\.|172\.)(.*)$/.test(origin)) {
      callback(null, true);
      return;
    }

    // Check against configured origins
    const allowedOrigins = resolveCorsOrigins();
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    // Deny by default
    callback(null, false);
  };
}

function resolveDocsFilePath(fileName: string): string {
  const candidates = [
    join(process.cwd(), 'docs', fileName),
    join(__dirname, '..', 'docs', fileName),
    join(__dirname, '..', '..', 'docs', fileName),
  ];

  const match = candidates.find((candidate) => existsSync(candidate));
  if (!match) {
    throw new Error(`Unable to resolve docs asset: ${fileName}`);
  }

  return match;
}

type DocsLang = 'en' | 'zh-TW';
type DocsTarget = 'login' | 'tenant' | 'system-monitor' | 'mq';
type SwaggerDocument = ReturnType<typeof SwaggerModule.createDocument>;

const DEFAULT_DOCS_LANG: DocsLang = 'zh-TW';
const DEFAULT_DOCS_TARGET: DocsTarget = 'login';

const LOGIN_SWAGGER_ZH_TW: Record<string, string> = {
  Auth: '身份驗證',
  'Login History': '登入紀錄',
  'Central Tenant DB Endpoint': '中央租戶資料庫端點',
  'Central Database Connection': '中央資料庫連線',
  'Tenant Registry': '租戶註冊',
  Reports: '報表',
  'Tenant Personal': '租戶個人資料',
  'Tenant Projects': '租戶專案',
  'Authenticate user with company code, email, and password': '使用公司代碼、電郵與密碼進行登入驗證',
  'Change password for authenticated user': '變更目前已驗證使用者的密碼',
  'Consume password setup token': '使用密碼設定權杖',
  'Request password reset link': '要求寄送密碼重設連結',
  'Request reset for an existing account': '為現有帳戶要求重設',
  'Resend MFA code': '重新發送 MFA 驗證碼',
  'Resend email MFA token': '重新發送電郵 MFA 權杖',
  'Resend one-time password setup link': '重新發送一次性密碼設定連結',
  'Resend setup link by existing token': '以既有權杖重新發送設定連結',
  'Revoke all sessions for current user': '撤銷目前使用者的所有工作階段',
  'Revoke current session': '撤銷目前工作階段',
  'Rotate current password': '更換目前密碼',
  'Set initial password or reset password using one-time token': '使用一次性權杖設定初始密碼或重設密碼',
  'Tenant admin login request': '租戶管理員登入請求',
  'Validate current JWT session': '驗證目前 JWT 工作階段',
  'Verify email MFA token and issue session token': '驗證電郵 MFA 權杖並簽發工作階段權杖',
  'Verify one-time code': '驗證一次性代碼',
  'Query central login history': '查詢中央登入紀錄',
  'Get a tenant DB endpoint by tenantId': '依 tenantId 取得租戶資料庫端點',
  'List tenant DB endpoints': '列出租戶資料庫端點',
  'Query tenant DB endpoint change logs': '查詢租戶資料庫端點變更紀錄',
  'Rotate endpoint host and credential ref': '輪替端點主機與憑證參照',
  'Set tenant DB endpoint status to active': '將租戶資料庫端點狀態設為啟用',
  'Set tenant DB endpoint status to draining': '將租戶資料庫端點狀態設為排空中',
  'Test DB connection against current (or override) credentials': '使用目前或覆寫憑證測試資料庫連線',
  'Test using a rotated credential ref': '使用輪替後的憑證參照進行測試',
  'Update tenant DB endpoint config (version increments automatically)': '更新租戶資料庫端點設定（版本會自動遞增）',
  'Standard PostgreSQL connection test': '標準 PostgreSQL 連線測試',
  'Test connectivity to a tenant database': '測試租戶資料庫連線',
  'Test connectivity to a tenant database with explicit database type': '使用明確資料庫類型測試租戶資料庫連線',
  'Approve or reject a tenant user creation request': '核准或拒絕租戶使用者建立申請',
  'Get one tenant onboarding approval request': '取得單一租戶開通審批申請',
  'List tenant licenses': '列出租戶授權',
  'List tenant onboarding approval requests': '列出租戶開通審批申請',
  'List tenant registry records': '列出租戶註冊紀錄',
  'List tenant user approval requests': '列出租戶使用者審批申請',
  'Provision a tenant user immediately without approval queue': '略過審批佇列立即建立租戶使用者',
  'Self-approve tenant onboarding request and provision tenant admin account': '自動核准租戶開通申請並建立租戶管理員帳戶',
  'Submit a tenant onboarding request': '提交租戶開通申請',
  'Submit tenant user creation requests for approval': '提交租戶使用者建立申請以供審批',
  'Update editable tenant registry fields by tenantId': '依 tenantId 更新可編輯的租戶註冊欄位',
  'Validate tenant database connectivity before onboarding': '在開通前驗證租戶資料庫連線',
  'Generate test suite PDF report': '產生測試套件 PDF 報表',
  'Get tenant personal profile for current user': '取得目前使用者的租戶個人資料',
  'Update editable tenant personal profile fields': '更新可編輯的租戶個人資料欄位',
  'Close project': '關閉專案',
  'Create a project': '建立專案',
  'Create active project': '建立啟用中的專案',
  'Get one project by id': '依 ID 取得單一專案',
  'List active projects': '列出啟用中的專案',
  'Soft delete a project by id': '依 ID 軟刪除專案',
  'Update a project by id': '依 ID 更新專案',
  'Internal API documentation for authentication, tenant, and central services.\n\n- [MQ AsyncAPI docs](/api/asyncapi)\n- [MQ AsyncAPI YAML](/api/asyncapi.yaml)':
    '認證、租戶與中央服務的內部 API 文件。\n\n- [MQ AsyncAPI 文件](/api/asyncapi?lang=zh-TW)\n- [MQ AsyncAPI YAML](/api/asyncapi.yaml)',
  'Paste the JWT access token here.': '請在此貼上 JWT 存取權杖。',
  'Login result returned': '已回傳登入結果',
  'MFA verification result returned': '已回傳 MFA 驗證結果',
  'MFA resend result returned': '已回傳 MFA 重發結果',
  'Password reset request accepted': '已接受密碼重設申請',
  'Password changed successfully': '已成功變更密碼',
  'Missing or invalid JWT, or current password is wrong': 'JWT 缺失、JWT 無效，或目前密碼錯誤',
  'Password setup completed': '已完成密碼設定',
  'Password setup link resend result returned': '已回傳密碼設定連結重發結果',
  'Current session revoked': '已撤銷目前工作階段',
  'All user sessions revoked': '已撤銷所有工作階段',
  'Validated JWT payload returned': '已回傳驗證後的 JWT 內容',
  'Tenant personal profile returned': '已回傳租戶個人資料',
  'Updated tenant personal profile returned': '已回傳更新後的租戶個人資料',
  'Login history returned': '已回傳登入紀錄',
  'Tenant DB endpoint list returned': '已回傳租戶資料庫端點清單',
  'Tenant DB endpoint returned': '已回傳租戶資料庫端點',
  'Updated tenant DB endpoint returned': '已回傳更新後的租戶資料庫端點',
  'Tenant DB endpoint activated': '已啟用租戶資料庫端點',
  'Tenant DB endpoint drained': '已將租戶資料庫端點設為排空中',
  'Connection test result returned': '已回傳連線測試結果',
  'Tenant DB endpoint change logs returned': '已回傳租戶資料庫端點變更紀錄',
  'Database connection test result returned': '已回傳資料庫連線測試結果',
  'Typed database connection test result returned': '已回傳指定資料庫類型的連線測試結果',
  'Approval request list returned': '已回傳審批申請清單',
  'Approval request returned': '已回傳審批申請',
  'Database validation result returned': '已回傳資料庫驗證結果',
  'Tenant license list returned': '已回傳租戶授權清單',
  'Tenant registry list returned': '已回傳租戶註冊清單',
  'Tenant registry updated': '已更新租戶註冊資料',
  'Tenant user approval request list returned': '已回傳租戶使用者審批申請清單',
  'Tenant user approval batch accepted': '已接受租戶使用者審批批次',
  'Tenant user approval decision processed': '已處理租戶使用者審批決策',
  'Tenant user provisioned': '已建立租戶使用者',
  'Tenant onboarding request self-approved': '已自動核准租戶開通申請',
  'Tenant onboarding request accepted': '已接受租戶開通申請',
  'Active projects returned': '已回傳啟用中的專案',
  'Project returned': '已回傳專案',
  'Project created': '已建立專案',
  'Updated project returned': '已回傳更新後的專案',
  'Tenant registry primary key used by tenant_db_endpoint and tenant_db_change_log.':
    'tenant_db_endpoint 與 tenant_db_change_log 使用的 tenant_registry 主鍵。',
  'Missing or invalid JWT': '缺少或無效的 JWT',
  'Requires system_admin role': '需要 system_admin 角色',
  'Requires central_admin role': '需要 central_admin 角色',
  'Requires tenant_admin or tenant_user role': '需要 tenant_admin 或 tenant_user 角色',
  'Requires tenant_admin role': '需要 tenant_admin 角色',
  'Requires tenant_admin or central_admin role': '需要 tenant_admin 或 central_admin 角色',
  'Tenant company code used during sign-in': '登入時使用的租戶公司代碼',
  'Login email address': '登入電子郵件',
  'Plain-text password submitted by user': '使用者送出的明文密碼',
  'Account email waiting for MFA verification': '等待 MFA 驗證的帳號電子郵件',
  '6-digit one-time verification code': '6 位數一次性驗證碼',
  'Tenant company code for the target account': '目標帳號的租戶公司代碼',
  'Email that will receive the reset link': '將接收重設連結的電子郵件',
  'Authenticated user email': '已驗證使用者電子郵件',
  'Tenant company code for the authenticated user': '已驗證使用者的租戶公司代碼',
  'Current password before rotation': '變更前的目前密碼',
  'New password that satisfies policy rules': '符合密碼政策的新密碼',
  'One-time password setup or reset token': '一次性密碼設定或重設權杖',
  'Existing password setup token used to re-issue the email': '用來重新寄送郵件的既有密碼設定權杖',
  'Optional credential override for test only': '僅供測試使用的可選憑證覆寫值',
  'Optional credential ref override for test only': '僅供測試使用的可選憑證參照覆寫值',
};

function resolveDocsLang(value: unknown): DocsLang {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'en' || normalized === 'en-us') return 'en';
  if (normalized === 'zh' || normalized === 'zh-tw' || normalized === 'zh_tw') return 'zh-TW';
  return DEFAULT_DOCS_LANG;
}

function resolveDocsTarget(value: unknown): DocsTarget {
  const normalized = String(value ?? '').trim();
  if (normalized === 'tenant' || normalized === 'system-monitor' || normalized === 'mq' || normalized === 'login') {
    return normalized;
  }
  return DEFAULT_DOCS_TARGET;
}

function withQuery(path: string, params: Record<string, string>): string {
  const search = new URLSearchParams(params).toString();
  return search ? `${path}?${search}` : path;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function resolveTenantMgmtBaseUrls(port: number): string[] {
  const configured = trimTrailingSlash(String(process.env.TENANT_MGMT_BASE_URL ?? '').trim());
  return Array.from(
    new Set(
      [configured, `http://tenant-management-backend:${port}`, `http://localhost:${port}`].filter(Boolean),
    ),
  );
}

async function fetchTenantMgmtResource(baseUrls: string[], path: string): Promise<globalThis.Response> {
  let lastError: unknown;

  for (const baseUrl of baseUrls) {
    const targetUrl = `${baseUrl}${path}`;
    try {
      const response = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        return response;
      }
      lastError = new Error(`Tenant management docs responded with ${response.status} for ${targetUrl}`);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Unable to reach tenant management docs');
}

function translateLoginSwaggerText(value: string, lang: DocsLang): string {
  if (lang === 'en') return value;
  return LOGIN_SWAGGER_ZH_TW[value] ?? value;
}

function translateSwaggerNode(node: unknown, lang: DocsLang): unknown {
  if (typeof node === 'string') {
    return translateLoginSwaggerText(node, lang);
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

function buildLoginSwaggerDocument(document: SwaggerDocument, lang: DocsLang): SwaggerDocument {
  const cloned = JSON.parse(JSON.stringify(document)) as SwaggerDocument;
  if (lang === 'en') {
    return cloned;
  }

  const mutable = translateSwaggerNode(cloned, lang) as Record<string, any>;
  if (mutable.info) {
    mutable.info.title = 'PMS 後端 API';
    mutable.info.description = '認證、租戶與中央服務的內部 API 文件。';
  }
  return mutable as SwaggerDocument;
}

const LOGIN_ASYNCAPI_ZH_TW: Record<string, string> = {
  'Login Service Backend MQ API': '登入服務後端 MQ API',
  'AsyncAPI contract for the current login audit and outbox publishing workflow.':
    '目前登入稽核與 outbox 發佈流程的 AsyncAPI 契約。',
  'The login-service-backend persists successful login audit events into:':
    'login-service-backend 會將成功登入的稽核事件持久化到：',
  'MqOutboxPublisherService later claims pending rows and publishes them to RabbitMQ.':
    'MqOutboxPublisherService 之後會認領待處理資料列，再發佈到 RabbitMQ。',
  'Failed login audit messages currently use the direct RabbitMQ publish path without the outbox table.':
    '登入失敗稽核訊息目前仍走直接 RabbitMQ 發佈路徑，尚未使用 outbox 資料表。',
  'RabbitMQ broker used by login-service-backend.': 'login-service-backend 使用的 RabbitMQ broker。',
  'Login and authentication events.': '登入與驗證事件。',
  'Security and audit trail events.': '安全與稽核追蹤事件。',
  'Successful login audit event.': '成功登入稽核事件。',
  'Workflow:': '流程：',
  'AuthService writes the message contract to mq.mq_message_log and mq.mq_outbox.':
    'AuthService 先把訊息契約寫入 mq.mq_message_log 與 mq.mq_outbox。',
  'MqOutboxPublisherService claims the pending row.': 'MqOutboxPublisherService 認領待處理資料列。',
  'RabbitMQService publishes the wrapped JSON payload to the topic exchange.':
    'RabbitMQService 將包裝後的 JSON payload 發佈到 topic exchange。',
  'System monitor or another audit consumer reads the message from q.audit.login.':
    'system-monitor 或其他稽核 consumer 會從 q.audit.login 讀取訊息。',
  'Publish a successful login audit event through the outbox workflow.':
    '透過 outbox 工作流程發佈成功登入稽核事件。',
  'Failed login audit event.': '登入失敗稽核事件。',
  'This is the current direct publish path used inside AuthService when login lookup or password\n      validation fails. It does not currently use mq.mq_outbox.':
    '這是 AuthService 在登入查詢或密碼驗證失敗時使用的直接發佈路徑，目前尚未使用 mq.mq_outbox。',
  'Publish a failed login audit event directly to RabbitMQ.': '直接將登入失敗稽核事件發佈到 RabbitMQ。',
  'Successful login RabbitMQ envelope': '成功登入 RabbitMQ 封包',
  'Wrapped by RabbitMQService.publishToExchange before leaving login-service-backend.':
    '在離開 login-service-backend 前，由 RabbitMQService.publishToExchange 包裝。',
  'Successful login audit event': '成功登入稽核事件',
  'Failed login RabbitMQ envelope': '登入失敗 RabbitMQ 封包',
  'Wrapped by RabbitMQService.publish when login validation fails.':
    '登入驗證失敗時，由 RabbitMQService.publish 包裝。',
  'Failed login audit event': '登入失敗稽核事件',
};

function translateAsyncApiYaml(yaml: string, lang: DocsLang): string {
  if (lang === 'en') {
    return yaml;
  }

  return Object.entries(LOGIN_ASYNCAPI_ZH_TW).reduce(
    (output, [source, target]) => output.split(source).join(target),
    yaml,
  );
}

function getHubText(lang: DocsLang) {
  if (lang === 'en') {
    return {
      pageTitle: 'Backend Docs Hub',
      heading: 'Backend Docs Hub',
      description:
        'Switch between login-service-backend, tenant-management-service/backend, system-monitor-service/backend, and the RabbitMQ AsyncAPI contract from one place.',
      languageLabel: 'Language',
      targetLabel: 'Document target',
      openInNewTab: 'Open In New Tab',
      quickLogin: 'Login Swagger',
      quickTenant: 'Tenant Management Swagger',
      quickSystem: 'System Monitor Docs',
      quickMq: 'MQ AsyncAPI',
      targets: {
        login: 'login-service-backend',
        tenant: 'tenant-management-service/backend',
        'system-monitor': 'system-monitor-service/backend',
        mq: 'MQ AsyncAPI docs',
      } as Record<DocsTarget, string>,
      statusPrefix: 'Current target',
      languageOptions: {
        en: 'English',
        'zh-TW': '繁體中文',
      } as Record<DocsLang, string>,
    };
  }

  return {
    pageTitle: '後端文件中心',
    heading: '後端文件中心',
    description:
      '可在同一個頁面切換 login-service-backend、tenant-management-service/backend、system-monitor-service/backend，以及 RabbitMQ AsyncAPI 文件。',
    languageLabel: '語言',
    targetLabel: '文件目標',
    openInNewTab: '於新分頁開啟',
    quickLogin: '登入服務 Swagger',
    quickTenant: '租戶管理 Swagger',
    quickSystem: '系統監控文件',
    quickMq: 'MQ AsyncAPI 文件',
    targets: {
      login: 'login-service-backend',
      tenant: 'tenant-management-service/backend',
      'system-monitor': 'system-monitor-service/backend',
      mq: 'MQ AsyncAPI 文件',
    } as Record<DocsTarget, string>,
    statusPrefix: '目前目標',
    languageOptions: {
      en: 'English',
      'zh-TW': '繁體中文',
    } as Record<DocsLang, string>,
  };
}

function getAsyncApiText(lang: DocsLang) {
  if (lang === 'en') {
    return {
      pageTitle: 'Login Service MQ API',
      heading: 'Login Service MQ API',
      description:
        'This view complements Swagger. HTTP routes remain in OpenAPI, while RabbitMQ contracts are described in AsyncAPI for the login audit and outbox publishing flow.',
      openApiPill: 'OpenAPI',
      openApiTitle: 'Swagger HTTP Docs',
      openApiDescription: 'Inspect the REST endpoints served by the same Nest application.',
      asyncApiPill: 'AsyncAPI',
      asyncApiTitle: 'Raw YAML Contract',
      asyncApiDescription: 'Download or diff the AsyncAPI source that defines the MQ events.',
      channelLabel: 'Channel',
      successProducer: 'Producer: login-service-backend',
      successExchange: 'Exchange: lims.topic topic exchange',
      successQueue: 'Queue: q.audit.login',
      successPersistence: 'Persistence: mq.mq_message_log and mq.mq_outbox',
      failureProducer: 'Producer: login-service-backend',
      failureExchange: 'Exchange: lims.topic topic exchange',
      failurePublishPath: 'Publish path: direct RabbitMQ publish from auth flow',
      failureBaseline: 'Use this as the current failure audit contract baseline',
      yamlTitle: 'AsyncAPI YAML',
      loading: 'Loading AsyncAPI contract...',
      loadErrorPrefix: 'Unable to load AsyncAPI spec: ',
    };
  }

  return {
    pageTitle: '登入服務 MQ API',
    heading: '登入服務 MQ API',
    description:
      '此頁面用來補充 Swagger。HTTP 路由仍然使用 OpenAPI，而登入稽核與 outbox 發佈流程的 RabbitMQ 契約則使用 AsyncAPI 表示。',
    openApiPill: 'OpenAPI',
    openApiTitle: 'Swagger HTTP 文件',
    openApiDescription: '檢視同一個 Nest 應用程式所提供的 REST 端點。',
    asyncApiPill: 'AsyncAPI',
    asyncApiTitle: '原始 YAML 契約',
    asyncApiDescription: '下載或比對定義 MQ 事件的 AsyncAPI 原始文件。',
    channelLabel: '通道',
    successProducer: '生產者：login-service-backend',
    successExchange: '交換器：lims.topic topic exchange',
    successQueue: '佇列：q.audit.login',
    successPersistence: '持久化：mq.mq_message_log 與 mq.mq_outbox',
    failureProducer: '生產者：login-service-backend',
    failureExchange: '交換器：lims.topic topic exchange',
    failurePublishPath: '發佈方式：由認證流程直接發送至 RabbitMQ',
    failureBaseline: '目前可將此視為登入失敗稽核契約基線',
    yamlTitle: 'AsyncAPI YAML',
    loading: '正在載入 AsyncAPI 契約...',
    loadErrorPrefix: '無法載入 AsyncAPI 文件：',
  };
}

function getSystemMonitorDocsText(lang: DocsLang) {
  if (lang === 'en') {
    return {
      pageTitle: 'System Monitor Backend Docs',
      heading: 'System Monitor Backend Docs',
      description:
        'system-monitor-service/backend does not publish Swagger yet, so this page acts as the selector entry and summarizes the currently exposed backend routes.',
      backTitle: 'Back To Docs Hub',
      backDescription:
        'Return to the shared selector for login, tenant management, system monitor, and MQ docs.',
      healthTitle: 'Health Endpoint',
      healthDescription: 'Open the running health check served by the Express backend.',
      frontendTitle: 'System Monitor Frontend',
      frontendDescription: 'Open the paired frontend application that consumes these monitoring endpoints.',
      publicRouteTitle: 'Public Route',
      protectedRoutesTitle: 'Protected Monitoring Routes',
    };
  }

  return {
    pageTitle: '系統監控後端文件',
    heading: '系統監控後端文件',
    description:
      'system-monitor-service/backend 目前尚未提供 Swagger，因此此頁面暫時作為選單入口，並摘要列出目前已暴露的後端路由。',
    backTitle: '返回文件中心',
    backDescription: '回到可切換登入、租戶管理、系統監控與 MQ 文件的共享選單。',
    healthTitle: '健康檢查端點',
    healthDescription: '開啟目前由 Express 後端提供的健康檢查端點。',
    frontendTitle: '系統監控前端',
    frontendDescription: '開啟會使用這些監控端點的配對前端應用程式。',
    publicRouteTitle: '公開路由',
    protectedRoutesTitle: '受保護的監控路由',
  };
}

function buildAsyncApiViewerHtml(specPath: string, swaggerPath: string, lang: DocsLang): string {
  const text = getAsyncApiText(lang);
  const asyncApiSpecPath = withQuery(specPath, { lang });
  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${text.pageTitle}</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #0f172a;
        --panel: #111827;
        --surface: #1f2937;
        --muted: #94a3b8;
        --text: #e5e7eb;
        --accent: #38bdf8;
        --border: rgba(148, 163, 184, 0.2);
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: linear-gradient(180deg, #020617 0%, #111827 100%);
        color: var(--text);
      }

      main {
        max-width: 1120px;
        margin: 0 auto;
        padding: 40px 24px 56px;
      }

      h1 {
        margin: 0 0 12px;
        font-size: 2rem;
      }

      p {
        margin: 0 0 16px;
        color: var(--muted);
        line-height: 1.6;
      }

      .actions,
      .grid {
        display: grid;
        gap: 16px;
      }

      .actions {
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        margin: 24px 0 32px;
      }

      .grid {
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        margin-bottom: 32px;
      }

      .card {
        border: 1px solid var(--border);
        background: rgba(15, 23, 42, 0.75);
        border-radius: 16px;
        padding: 20px;
        backdrop-filter: blur(12px);
      }

      .card h2,
      .card h3 {
        margin: 0 0 12px;
      }

      .card code,
      pre {
        font-family: ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, monospace;
      }

      .pill {
        display: inline-block;
        margin-bottom: 12px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 0.85rem;
        background: rgba(56, 189, 248, 0.12);
        color: var(--accent);
      }

      ul {
        margin: 0;
        padding-left: 20px;
        color: var(--muted);
      }

      li + li {
        margin-top: 8px;
      }

      a {
        color: var(--accent);
        text-decoration: none;
      }

      a:hover {
        text-decoration: underline;
      }

      pre {
        margin: 0;
        padding: 20px;
        border-radius: 16px;
        overflow: auto;
        white-space: pre-wrap;
        word-break: break-word;
        background: #020617;
        border: 1px solid var(--border);
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>${text.heading}</h1>
      <p>
        ${text.description}
      </p>

      <section class="actions">
        <a class="card" href="${swaggerPath}">
          <span class="pill">${text.openApiPill}</span>
          <h2>${text.openApiTitle}</h2>
          <p>${text.openApiDescription}</p>
        </a>
        <a class="card" href="${specPath}">
          <span class="pill">${text.asyncApiPill}</span>
          <h2>${text.asyncApiTitle}</h2>
          <p>${text.asyncApiDescription}</p>
        </a>
      </section>

      <section class="grid">
        <article class="card">
          <span class="pill">${text.channelLabel}</span>
          <h3><code>auth.login.success</code></h3>
          <ul>
            <li>${text.successProducer}</li>
            <li>${text.successExchange}</li>
            <li>${text.successQueue}</li>
            <li>${text.successPersistence}</li>
          </ul>
        </article>
        <article class="card">
          <span class="pill">${text.channelLabel}</span>
          <h3><code>auth.login.failed</code></h3>
          <ul>
            <li>${text.failureProducer}</li>
            <li>${text.failureExchange}</li>
            <li>${text.failurePublishPath}</li>
            <li>${text.failureBaseline}</li>
          </ul>
        </article>
      </section>

      <section>
        <h2>${text.yamlTitle}</h2>
        <pre id="asyncapi-spec">${text.loading}</pre>
      </section>
    </main>

    <script>
      fetch(${JSON.stringify(asyncApiSpecPath)})
        .then((response) => {
          if (!response.ok) {
            throw new Error(${JSON.stringify(text.loadErrorPrefix)} + response.status);
          }
          return response.text();
        })
        .then((text) => {
          document.getElementById('asyncapi-spec').textContent = text;
        })
        .catch((error) => {
          document.getElementById('asyncapi-spec').textContent = String(error);
        });
    </script>
  </body>
</html>`;
}

function buildDocsHubHtml(options: {
  loginDocsBasePath: string;
  systemMonitorDocsPath: string;
  asyncApiPath: string;
  lang: DocsLang;
  target: DocsTarget;
}): string {
  const { loginDocsBasePath, systemMonitorDocsPath, asyncApiPath, lang, target } = options;
  const text = getHubText(lang);
  const loginDocsPath = `${loginDocsBasePath}/${lang}`;
  const selectorPath = lang === 'en' ? '/api/docs/en' : '/api/docs/zh-TW';
  const tenantDocsPath = withQuery(selectorPath, { 'urls.primaryName': getSelectorDocName('tenant', lang) });

  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${text.pageTitle}</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #0f172a;
        --panel: rgba(15, 23, 42, 0.86);
        --surface: rgba(15, 23, 42, 0.72);
        --border: rgba(148, 163, 184, 0.24);
        --text: #e5e7eb;
        --muted: #94a3b8;
        --accent: #38bdf8;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background:
          radial-gradient(circle at top, rgba(56, 189, 248, 0.16), transparent 32%),
          linear-gradient(180deg, #020617 0%, #111827 100%);
        color: var(--text);
      }

      main {
        max-width: 1280px;
        margin: 0 auto;
        padding: 32px 20px 40px;
      }

      h1 {
        margin: 0 0 10px;
        font-size: 2rem;
      }

      p {
        margin: 0;
        color: var(--muted);
        line-height: 1.6;
      }

      .toolbar {
        display: grid;
        gap: 16px;
        margin: 24px 0;
        padding: 20px;
        border: 1px solid var(--border);
        border-radius: 18px;
        background: var(--panel);
        backdrop-filter: blur(12px);
      }

      .toolbar-row {
        display: grid;
        gap: 12px;
        grid-template-columns: minmax(220px, 360px) 1fr auto;
        align-items: center;
      }

      label {
        font-size: 0.95rem;
        color: var(--muted);
      }

      select,
      button,
      a.quick-link {
        min-height: 44px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: rgba(15, 23, 42, 0.95);
        color: var(--text);
        font-size: 0.95rem;
      }

      select {
        width: 100%;
        padding: 0 12px;
      }

      button,
      a.quick-link {
        padding: 0 16px;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }

      button {
        background: rgba(56, 189, 248, 0.16);
        color: #bae6fd;
      }

      .quick-links {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }

      .quick-link {
        background: rgba(15, 23, 42, 0.72);
      }

      .viewer {
        border: 1px solid var(--border);
        border-radius: 18px;
        overflow: hidden;
        background: var(--surface);
      }

      iframe {
        display: block;
        width: 100%;
        min-height: calc(100vh - 280px);
        border: 0;
        background: white;
      }

      .status {
        font-size: 0.9rem;
        color: var(--muted);
      }

      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }

      @media (max-width: 960px) {
        .toolbar-row {
          grid-template-columns: 1fr;
        }

        iframe {
          min-height: 72vh;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <h1>${text.heading}</h1>
      <p>
        ${text.description}
      </p>

      <section class="toolbar">
        <div class="toolbar-row">
          <label for="doc-language">${text.languageLabel}</label>
          <select id="doc-language">
            <option value="zh-TW"${lang === 'zh-TW' ? ' selected' : ''}>${text.languageOptions['zh-TW']}</option>
            <option value="en"${lang === 'en' ? ' selected' : ''}>${text.languageOptions.en}</option>
          </select>
          <div></div>
        </div>

        <div class="toolbar-row">
          <label for="doc-target">${text.targetLabel}</label>
          <select id="doc-target">
            <option value="login"${target === 'login' ? ' selected' : ''}>${text.targets.login}</option>
            <option value="tenant"${target === 'tenant' ? ' selected' : ''}>${text.targets.tenant}</option>
            <option value="system-monitor"${target === 'system-monitor' ? ' selected' : ''}>${text.targets['system-monitor']}</option>
            <option value="mq"${target === 'mq' ? ' selected' : ''}>${text.targets.mq}</option>
          </select>
          <button id="open-new-tab" type="button">${text.openInNewTab}</button>
        </div>

        <div class="quick-links">
          <a class="quick-link" href="${loginDocsPath}">${text.quickLogin}</a>
          <a class="quick-link" id="tenant-link" href="#">${text.quickTenant}</a>
          <a class="quick-link" href="${withQuery(systemMonitorDocsPath, { lang })}">${text.quickSystem}</a>
          <a class="quick-link" href="${withQuery(asyncApiPath, { lang })}">${text.quickMq}</a>
        </div>

        <div class="status" id="status"></div>
      </section>

      <section class="viewer">
        <iframe id="docs-frame" title="Backend docs viewer"></iframe>
      </section>
    </main>

    <script>
      const docsLang = ${JSON.stringify(lang)};
      const initialTarget = ${JSON.stringify(target)};
      const languageSelect = document.getElementById('doc-language');
      const select = document.getElementById('doc-target');
      const frame = document.getElementById('docs-frame');
      const openNewTabButton = document.getElementById('open-new-tab');
      const tenantLink = document.getElementById('tenant-link');
      const status = document.getElementById('status');

      function buildUrl(port, path, params) {
        const url = new URL(window.location.href);
        url.port = port;
        url.pathname = path;
        const search = new URLSearchParams(params || {});
        url.search = search.toString();
        url.hash = '';
        return url.toString();
      }

      const targets = {
        login: {
          label: ${JSON.stringify(text.targets.login)},
          url: buildUrl(window.location.port, ${JSON.stringify(`/api/docs/login-service/${lang}`)}, {}),
        },
        tenant: {
          label: ${JSON.stringify(text.targets.tenant)},
          url: new URL(${JSON.stringify(tenantDocsPath)}, window.location.origin).toString(),
        },
        'system-monitor': {
          label: ${JSON.stringify(text.targets['system-monitor'])},
          url: buildUrl(window.location.port, ${JSON.stringify(systemMonitorDocsPath)}, { lang: docsLang }),
        },
        mq: {
          label: ${JSON.stringify(text.targets.mq)},
          url: buildUrl(window.location.port, ${JSON.stringify(asyncApiPath)}, { lang: docsLang }),
        },
      };

      tenantLink.href = targets.tenant.url;

      function syncState(targetValue) {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', docsLang);
        url.searchParams.set('target', targetValue);
        window.history.replaceState({}, '', url);
      }

      function updateViewer() {
        const target = targets[select.value] || targets.login;
        frame.src = target.url;
        status.textContent = ${JSON.stringify(text.statusPrefix)} + ': ' + target.label + ' -> ' + target.url;
        syncState(select.value);
      }

      languageSelect.addEventListener('change', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', languageSelect.value);
        url.searchParams.set('target', select.value);
        window.location.href = url.toString();
      });

      select.addEventListener('change', updateViewer);
      openNewTabButton.addEventListener('click', () => {
        const target = targets[select.value] || targets.login;
        window.open(target.url, '_blank', 'noopener,noreferrer');
      });

      select.value = initialTarget;
      updateViewer();
    </script>
  </body>
</html>`;
}

function buildSystemMonitorDocsHtml(options: {
  docsHubPath: string;
  backendPort: number;
  frontendPort: number;
  lang: DocsLang;
}): string {
  const { docsHubPath, backendPort, frontendPort, lang } = options;
  const text = getSystemMonitorDocsText(lang);

  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${text.pageTitle}</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #0f172a;
        --panel: rgba(15, 23, 42, 0.82);
        --border: rgba(148, 163, 184, 0.24);
        --text: #e5e7eb;
        --muted: #94a3b8;
        --accent: #38bdf8;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: linear-gradient(180deg, #020617 0%, #111827 100%);
        color: var(--text);
      }

      main {
        max-width: 1100px;
        margin: 0 auto;
        padding: 36px 24px 48px;
      }

      h1 {
        margin: 0 0 10px;
        font-size: 2rem;
      }

      p,
      li {
        color: var(--muted);
        line-height: 1.6;
      }

      .actions,
      .grid {
        display: grid;
        gap: 16px;
      }

      .actions {
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        margin: 24px 0 32px;
      }

      .grid {
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      }

      .card {
        padding: 20px;
        border-radius: 16px;
        border: 1px solid var(--border);
        background: var(--panel);
        backdrop-filter: blur(12px);
      }

      a {
        color: var(--accent);
        text-decoration: none;
      }

      a:hover {
        text-decoration: underline;
      }

      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }

      ul {
        margin: 0;
        padding-left: 20px;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>${text.heading}</h1>
      <p>
        ${text.description}
      </p>

      <section class="actions">
        <a class="card" href="${withQuery(docsHubPath, { lang, target: 'system-monitor' })}">
          <h2>${text.backTitle}</h2>
          <p>${text.backDescription}</p>
        </a>
        <a class="card" id="health-link" href="#">
          <h2>${text.healthTitle}</h2>
          <p>${text.healthDescription}</p>
        </a>
        <a class="card" id="frontend-link" href="#">
          <h2>${text.frontendTitle}</h2>
          <p>${text.frontendDescription}</p>
        </a>
      </section>

      <section class="grid">
        <article class="card">
          <h3>${text.publicRouteTitle}</h3>
          <ul>
            <li><code>GET /health</code></li>
          </ul>
        </article>
        <article class="card">
          <h3>${text.protectedRoutesTitle}</h3>
          <ul>
            <li><code>GET /api/monitor/routing</code></li>
            <li><code>GET /api/monitor/vm-storage-targets</code></li>
            <li><code>POST /api/monitor/routing/sync</code></li>
            <li><code>DELETE /api/monitor/routing/:profile/nodes/:nodeId</code></li>
            <li><code>DELETE /api/monitor/routing/:profile/edges/:edgeId</code></li>
            <li><code>GET /api/monitor/topology</code></li>
            <li><code>GET /api/monitor/vm-storage</code></li>
            <li><code>GET /api/monitor/alerts</code></li>
            <li><code>GET /api/monitor/login-logs</code></li>
            <li><code>GET /api/monitor/activity-logs</code></li>
          </ul>
        </article>
      </section>
    </main>

    <script>
      function buildUrl(port, path) {
        const url = new URL(window.location.href);
        url.port = port;
        url.pathname = path;
        url.search = '';
        url.hash = '';
        return url.toString();
      }

      document.getElementById('health-link').href = buildUrl(${JSON.stringify(String(backendPort))}, '/health');
      document.getElementById('frontend-link').href = buildUrl(${JSON.stringify(String(frontendPort))}, '/');
    </script>
  </body>
</html>`;
}

function getSelectorDocName(target: DocsTarget, lang: DocsLang): string {
  const mqLabel = lang === 'en' ? 'MQ AsyncAPI docs' : 'MQ AsyncAPI 文件';
  const mapping: Record<DocsTarget, string> = {
    login: 'login-service-backend',
    tenant: 'tenant-management-service/backend',
    'system-monitor': 'system-monitor-service/backend',
    mq: mqLabel,
  };

  return mapping[target];
}

function buildSystemMonitorOpenApiDocument(
  lang: DocsLang,
  backendPort: number,
  frontendPort: number,
): Record<string, any> {
  const isEn = lang === 'en';
  const monitorTag = isEn ? 'System Monitor' : '系統監控';

  return {
    openapi: '3.0.0',
    info: {
      title: isEn ? 'System Monitor Backend API' : '系統監控後端 API',
      version: '1.0.0',
      description: isEn
        ? [
            'OpenAPI summary for `system-monitor-service/backend`.',
            '',
            `- Backend health: [http://localhost:${backendPort}/health](http://localhost:${backendPort}/health)`,
            `- Paired frontend: [http://localhost:${frontendPort}](http://localhost:${frontendPort})`,
            '',
            'These routes are served by the Express backend and currently require JWT authorization for monitor endpoints.',
          ].join('\n')
        : [
            '`system-monitor-service/backend` 的 OpenAPI 摘要文件。',
            '',
            `- 後端健康檢查：[http://localhost:${backendPort}/health](http://localhost:${backendPort}/health)`,
            `- 配對前端：[http://localhost:${frontendPort}](http://localhost:${frontendPort})`,
            '',
            '這些路由由 Express 後端提供，監控端點目前需要 JWT 授權。',
          ].join('\n'),
    },
    servers: [
      {
        url: `http://localhost:${backendPort}`,
        description: isEn ? 'System monitor backend' : '系統監控後端',
      },
    ],
    components: {
      securitySchemes: {
        JWT: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: isEn ? 'Paste the JWT access token here.' : '請在此貼上 JWT 存取權杖。',
        },
      },
    },
    tags: [
      {
        name: monitorTag,
        description: isEn ? 'Monitoring and routing endpoints' : '監控與路由端點',
      },
    ],
    paths: {
      '/health': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'Health check' : '健康檢查',
          responses: {
            200: {
              description: isEn ? 'Backend is healthy' : '後端健康狀態正常',
            },
          },
        },
      },
      '/api/monitor/routing': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'List routing configuration' : '列出路由設定',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Routing configuration loaded' : '已載入路由設定' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/vm-storage-targets': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'List VM storage targets' : '列出 VM 儲存目標',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'VM storage targets loaded' : '已載入 VM 儲存目標' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/routing/sync': {
        post: {
          tags: [monitorTag],
          summary: isEn ? 'Synchronize routing profile' : '同步路由設定檔',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Routing sync completed' : '路由同步完成' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/routing/{profile}/nodes/{nodeId}': {
        delete: {
          tags: [monitorTag],
          summary: isEn ? 'Delete routing node' : '刪除路由節點',
          security: [{ JWT: [] }],
          parameters: [
            {
              name: 'profile',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
            {
              name: 'nodeId',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
          ],
          responses: {
            200: { description: isEn ? 'Routing node deleted' : '路由節點已刪除' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/routing/{profile}/edges/{edgeId}': {
        delete: {
          tags: [monitorTag],
          summary: isEn ? 'Delete routing edge' : '刪除路由邊',
          security: [{ JWT: [] }],
          parameters: [
            {
              name: 'profile',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
            {
              name: 'edgeId',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
          ],
          responses: {
            200: { description: isEn ? 'Routing edge deleted' : '路由邊已刪除' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/topology': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'Get system topology' : '取得系統拓撲',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Topology loaded' : '已載入系統拓撲' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/vm-storage': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'Get VM storage overview' : '取得 VM 儲存總覽',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'VM storage overview loaded' : '已載入 VM 儲存總覽' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/alerts': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'List monitor alerts' : '列出監控警示',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Alerts loaded' : '已載入警示' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/login-logs': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'List login logs' : '列出登入紀錄',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Login logs loaded' : '已載入登入紀錄' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
      '/api/monitor/activity-logs': {
        get: {
          tags: [monitorTag],
          summary: isEn ? 'List activity logs' : '列出活動紀錄',
          security: [{ JWT: [] }],
          responses: {
            200: { description: isEn ? 'Activity logs loaded' : '已載入活動紀錄' },
            401: { description: isEn ? 'Unauthorized' : '未授權' },
          },
        },
      },
    },
  };
}

function buildMqDocsOpenApiDocument(lang: DocsLang, backendPort: number): Record<string, any> {
  const isEn = lang === 'en';
  const mqTag = isEn ? 'MQ AsyncAPI' : 'MQ AsyncAPI';

  return {
    openapi: '3.0.0',
    info: {
      title: isEn ? 'Login Service MQ API Docs' : '登入服務 MQ API 文件',
      version: '1.0.0',
      description: isEn
        ? [
            'OpenAPI index for the login-service MQ contract pages.',
            '',
            `- AsyncAPI viewer: [http://localhost:${backendPort}/api/asyncapi?lang=en](http://localhost:${backendPort}/api/asyncapi?lang=en)`,
            `- AsyncAPI YAML: [http://localhost:${backendPort}/api/asyncapi.yaml](http://localhost:${backendPort}/api/asyncapi.yaml)`,
            '',
            'Use this Swagger definition to keep the selector available while the underlying message contract continues to be modeled in AsyncAPI.',
          ].join('\n')
        : [
            '登入服務 MQ 契約頁面的 OpenAPI 索引。',
            '',
            `- AsyncAPI 檢視頁：[http://localhost:${backendPort}/api/asyncapi?lang=zh-TW](http://localhost:${backendPort}/api/asyncapi?lang=zh-TW)`,
            `- AsyncAPI YAML：[http://localhost:${backendPort}/api/asyncapi.yaml](http://localhost:${backendPort}/api/asyncapi.yaml)`,
            '',
            '此 Swagger 定義用來保留原生選單切換，而實際訊息契約仍然由 AsyncAPI 表示。',
          ].join('\n'),
    },
    servers: [
      {
        url: `http://localhost:${backendPort}`,
        description: isEn ? 'Login service backend' : '登入服務後端',
      },
    ],
    tags: [
      {
        name: mqTag,
        description: isEn ? 'HTTP entrypoints for MQ documentation' : 'MQ 文件的 HTTP 入口',
      },
    ],
    paths: {
      '/api/asyncapi': {
        get: {
          tags: [mqTag],
          summary: isEn ? 'Open AsyncAPI viewer' : '開啟 AsyncAPI 檢視頁',
          parameters: [
            {
              name: 'lang',
              in: 'query',
              required: false,
              schema: {
                type: 'string',
                enum: ['en', 'zh-TW'],
              },
              description: isEn ? 'Viewer language' : '檢視頁語言',
            },
          ],
          responses: {
            200: {
              description: isEn ? 'AsyncAPI HTML viewer' : 'AsyncAPI HTML 檢視頁',
              content: {
                'text/html': {
                  schema: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
      },
      '/api/asyncapi.yaml': {
        get: {
          tags: [mqTag],
          summary: isEn ? 'Download AsyncAPI YAML' : '下載 AsyncAPI YAML',
          responses: {
            200: {
              description: isEn ? 'Raw AsyncAPI YAML document' : '原始 AsyncAPI YAML 文件',
              content: {
                'application/yaml': {
                  schema: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

async function bootstrap() {
  assertTenantDbPasswordEncryptionKeyConfigured();
  const app = await NestFactory.create(AppModule);
  const corsOrigins = resolveCorsOrigins();
  const corsOriginChecker = createCorsOriginChecker();
  const docsCacheKey = String(Date.now());

  app.enableCors({
    origin: corsOriginChecker,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // ── Global Exception Filter ──
  app.useGlobalFilters(new GlobalExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PMS Backend API')
    .setDescription('Internal API documentation for authentication, tenant, and central services.')
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'JWT',
    )
    .build();

  const swaggerDocumentEn = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
  });
  const swaggerDocumentZh = buildLoginSwaggerDocument(swaggerDocumentEn, 'zh-TW');
  const docsHubPath = '/api/docs';
  const docsSelectorPathEn = 'api/docs/en';
  const docsSelectorPathZh = 'api/docs/zh-TW';
  const loginSwaggerBasePath = '/api/docs/login-service';
  const loginSwaggerPathEn = 'api/docs/login-service/en';
  const loginSwaggerPathZh = 'api/docs/login-service/zh-TW';
  const swaggerJsonPathEn = '/api/docs-json/en';
  const swaggerJsonPathZh = '/api/docs-json/zh-TW';
  const tenantSwaggerJsonPathEn = '/api/docs-json/tenant/en';
  const tenantSwaggerJsonPathZh = '/api/docs-json/tenant/zh-TW';
  const systemMonitorSwaggerJsonPathEn = '/api/docs-json/system-monitor/en';
  const systemMonitorSwaggerJsonPathZh = '/api/docs-json/system-monitor/zh-TW';
  const mqSwaggerJsonPathEn = '/api/docs-json/mq/en';
  const mqSwaggerJsonPathZh = '/api/docs-json/mq/zh-TW';
  const swaggerJsonBasePath = '/api/docs-json';
  const asyncApiPath = '/api/asyncapi';
  const asyncApiYamlPath = '/api/asyncapi.yaml';
  const systemMonitorDocsPath = '/api/docs/system-monitor';
  const tenantMgmtBackendPort = Number(process.env.TENANT_MGMT_BACKEND_PORT ?? 31001);
  const tenantMgmtBaseUrls = resolveTenantMgmtBaseUrls(tenantMgmtBackendPort);
  const systemMonitorBackendPort = Number(process.env.SYSTEM_MONITOR_BACKEND_PORT ?? 31003);
  const systemMonitorFrontendPort = Number(process.env.SYSTEM_MONITOR_FRONTEND_PORT ?? 41003);
  const port = Number(process.env.PORT ?? 5002);

  function resolvePublicBaseUrl(
  explicit: string | undefined,
  envPort: string | undefined,
  fallbackPort: number,
): string {
  if (explicit) return explicit.replace(/\/+$/, '');
  const port = envPort ?? fallbackPort;
  return `http://localhost:${port}`;
}

function resolveInternalBaseUrl(
  explicit: string | undefined,
  serviceName: string,
  envPort: string | undefined,
  fallbackPort: number,
): string {
  if (explicit) return explicit.replace(/\/+$/, '');
  const port = envPort ?? fallbackPort;
  return `http://${serviceName}:${port}`;
}

  SwaggerModule.setup(loginSwaggerPathEn, app, swaggerDocumentEn, {
    jsonDocumentUrl: swaggerJsonPathEn,
    customSiteTitle: 'Login Service Backend API Docs',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  SwaggerModule.setup(loginSwaggerPathZh, app, swaggerDocumentZh, {
    jsonDocumentUrl: swaggerJsonPathZh,
    customSiteTitle: '登入服務後端 API 文件',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  SwaggerModule.setup('/api/docs/en', app, swaggerDocumentEn, {
  swaggerOptions: {
    urls: [
      { url: '/api/docs-json/en', name: 'login-service-backend' },
      { url: '/api/docs-json/tenant/en', name: 'tenant-management-service/backend' },
      { url: '/api/docs-json/system-monitor/en', name: 'system-monitor-service/backend' },
      { url: '/api/docs-json/mq/en', name: 'MQ AsyncAPI docs' },
    ],
  },
});



  const docsSelectorUrlsEn = [
    { url: swaggerJsonPathEn, name: getSelectorDocName('login', 'en') },
    {
      url: tenantSwaggerJsonPathEn,
      name: getSelectorDocName('tenant', 'en'),
    },
    {
      url: systemMonitorSwaggerJsonPathEn,
      name: getSelectorDocName('system-monitor', 'en'),
    },
    {
      url: mqSwaggerJsonPathEn,
      name: getSelectorDocName('mq', 'en'),
    },
  ];

  const docsSelectorUrlsZh = [
    { url: swaggerJsonPathZh, name: getSelectorDocName('login', 'zh-TW') },
    {
      url: tenantSwaggerJsonPathZh,
      name: getSelectorDocName('tenant', 'zh-TW'),
    },
    {
      url: systemMonitorSwaggerJsonPathZh,
      name: getSelectorDocName('system-monitor', 'zh-TW'),
    },
    {
      url: mqSwaggerJsonPathZh,
      name: getSelectorDocName('mq', 'zh-TW'),
    },
  ];

  SwaggerModule.setup(docsSelectorPathEn, app, swaggerDocumentEn, {
    jsonDocumentUrl: swaggerJsonPathEn,
    customSiteTitle: 'Backend Docs Hub',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      queryConfigEnabled: true,
      urls: docsSelectorUrlsEn,
      'urls.primaryName': getSelectorDocName(DEFAULT_DOCS_TARGET, 'en'),
    },
  });

  SwaggerModule.setup(docsSelectorPathZh, app, swaggerDocumentZh, {
    jsonDocumentUrl: swaggerJsonPathZh,
    customSiteTitle: '後端文件中心',
    explorer: true,
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      queryConfigEnabled: true,
      urls: docsSelectorUrlsZh,
      'urls.primaryName': getSelectorDocName(DEFAULT_DOCS_TARGET, 'zh-TW'),
    },
  });

  const httpAdapter = app.getHttpAdapter().getInstance();
  httpAdapter.get(docsHubPath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    const target = resolveDocsTarget(req.query?.target);
    const selectorPath = lang === 'en' ? '/api/docs/en' : '/api/docs/zh-TW';
    const primaryName = getSelectorDocName(target, lang);
    res.redirect(withQuery(selectorPath, { 'urls.primaryName': primaryName }));
  });

  httpAdapter.get(loginSwaggerBasePath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res.redirect(`${loginSwaggerBasePath}/${lang}`);
  });

  httpAdapter.get(swaggerJsonBasePath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res.redirect(`${swaggerJsonBasePath}/${lang}`);
  });

  httpAdapter.get(tenantSwaggerJsonPathEn, async (_req: unknown, res: Response) => {
    try {
      const upstream = await fetchTenantMgmtResource(tenantMgmtBaseUrls, '/api/docs-json/en');
      res.type(upstream.headers.get('content-type') ?? 'application/json').send(await upstream.text());
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      res.status(502).json({
        error: 'Failed to fetch tenant docs',
        detail: message,
      });
    }
  });

  httpAdapter.get(tenantSwaggerJsonPathZh, async (_req: unknown, res: Response) => {
    try {
      const upstream = await fetchTenantMgmtResource(tenantMgmtBaseUrls, '/api/docs-json/zh-TW');
      res.type(upstream.headers.get('content-type') ?? 'application/json').send(await upstream.text());
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      res.status(502).json({
        error: 'Failed to fetch tenant docs',
        detail: message,
      });
    }
  });

  httpAdapter.get(systemMonitorSwaggerJsonPathEn, (_req: unknown, res: Response) => {
    res.json(buildSystemMonitorOpenApiDocument('en', systemMonitorBackendPort, systemMonitorFrontendPort));
  });

  httpAdapter.get(systemMonitorSwaggerJsonPathZh, (_req: unknown, res: Response) => {
    res.json(buildSystemMonitorOpenApiDocument('zh-TW', systemMonitorBackendPort, systemMonitorFrontendPort));
  });

  httpAdapter.get(mqSwaggerJsonPathEn, (_req: unknown, res: Response) => {
    res.json(buildMqDocsOpenApiDocument('en', port));
  });

  httpAdapter.get(mqSwaggerJsonPathZh, (_req: unknown, res: Response) => {
    res.json(buildMqDocsOpenApiDocument('zh-TW', port));
  });

  httpAdapter.get(systemMonitorDocsPath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res.redirect(withQuery(docsHubPath, { lang, target: 'system-monitor' }));
  });

  httpAdapter.get(asyncApiYamlPath, (req: { query?: Record<string, unknown> }, res: Response) => {
    try {
      const lang = resolveDocsLang(req.query?.lang);
      const yaml = readFileSync(resolveDocsFilePath('asyncapi.yaml'), 'utf8');
      res.type('application/yaml').send(translateAsyncApiYaml(yaml, lang));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      res.status(500).type('text/plain').send(`Unable to load AsyncAPI document: ${message}`);
    }
  });

  httpAdapter.get(asyncApiPath, (req: { query?: Record<string, unknown> }, res: Response) => {
    const lang = resolveDocsLang(req.query?.lang);
    res
      .type('text/html')
      .send(buildAsyncApiViewerHtml(asyncApiYamlPath, `${loginSwaggerBasePath}/${lang}`, lang));
  });

  httpAdapter.get('/health', (_req: unknown, res: Response) => {
    res.json({ status: 'ok' });
  });

  const marketplacePreflightService = app.get(ServiceMarketplacePreflightService);
  const marketplacePreflight = await marketplacePreflightService.assertStartupReady();

  await app.listen(port);

  console.log(`✅ PMS backend listening on http://localhost:${port}`);
  console.log(`✅ Docs hub available at http://localhost:${port}${docsHubPath}`);
  console.log(`✅ Native selector docs available at http://localhost:${port}/api/docs/en`);
  console.log(`✅ Native selector docs available at http://localhost:${port}/api/docs/zh-TW`);
  console.log(`✅ Login Swagger docs available at http://localhost:${port}/${loginSwaggerPathEn}`);
  console.log(`✅ Login Swagger docs available at http://localhost:${port}/${loginSwaggerPathZh}`);
  console.log(`✅ OpenAPI JSON available at http://localhost:${port}${swaggerJsonPathEn}`);
  console.log(`✅ OpenAPI JSON available at http://localhost:${port}${swaggerJsonPathZh}`);
  console.log(`✅ System monitor OpenAPI JSON available at http://localhost:${port}${systemMonitorSwaggerJsonPathEn}`);
  console.log(`✅ System monitor OpenAPI JSON available at http://localhost:${port}${systemMonitorSwaggerJsonPathZh}`);
  console.log(`✅ MQ OpenAPI JSON available at http://localhost:${port}${mqSwaggerJsonPathEn}`);
  console.log(`✅ MQ OpenAPI JSON available at http://localhost:${port}${mqSwaggerJsonPathZh}`);
  console.log(`✅ AsyncAPI docs available at http://localhost:${port}${asyncApiPath}`);
  console.log(`✅ AsyncAPI YAML available at http://localhost:${port}${asyncApiYamlPath}`);
  console.log(`✅ CORS origins: ${corsOrigins.join(', ')}`);
  console.log(`   Marketplace preflight: ${marketplacePreflight.status} (${marketplacePreflight.summary})`);
}

bootstrap();
