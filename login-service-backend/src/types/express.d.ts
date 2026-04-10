// src/types/express.d.ts
import 'express';

declare module 'express' {
  interface Request {
    user?: {
      id?: string;
      centralUserId?: string;
      tenantCode?: string;
      companyCode?: string;
      personalId?: string;
      permissions?: string[];
      jti?: string;
      tenantInfo?: any;
    };
    tenantConnection?: {
      dbName: string;
      host: string;
      username: string;
      password: string;
      port?: number;
    };
  }
}
