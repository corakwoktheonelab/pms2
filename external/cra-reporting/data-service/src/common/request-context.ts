import type { Request } from 'express';

export function normalizeCompanyCode(value: unknown) {
  return String(value || '').trim().toUpperCase();
}

export function readCompanyCode(request: Request) {
  return normalizeCompanyCode(request.headers['x-company-code']);
}
