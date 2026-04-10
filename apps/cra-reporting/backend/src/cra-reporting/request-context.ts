import type { Request } from 'express';

export function normalizeCompanyCode(value: unknown) {
  return String(value || '').trim().toUpperCase();
}

export function readRequestedCompanyCode(request: Request) {
  const headerValue = request.headers['x-target-company-code'];
  const queryValue =
    request.query?.targetCompanyCode || request.query?.companyCode;

  return normalizeCompanyCode(
    Array.isArray(headerValue) ? headerValue[0] : headerValue || queryValue,
  );
}
