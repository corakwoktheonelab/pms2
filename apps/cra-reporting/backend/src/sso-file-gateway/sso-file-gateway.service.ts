import { HttpException, Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import type { InitBomUploadDto } from '../bff-data/dto/init-bom-upload.dto';

type SharedAssetResponse = {
  assetId: string;
  serviceKey: string;
  companyCode: string;
  ownerUserId: string | null;
  ownerEmail: string | null;
  authMode: string;
  resourceType: string;
  documentKind: string | null;
  status: string;
  bucketName: string;
  objectKey: string;
  fileName: string;
  contentType: string | null;
  declaredSizeBytes: number | null;
  actualSizeBytes: number | null;
  checksumSha256: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

type SharedUploadInitResponse = {
  uploadSessionId: string;
  assetId: string;
  bucketName: string;
  objectKey: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
  expiresInSeconds: number;
  serviceKey: string;
  companyCode: string;
};

@Injectable()
export class SsoFileGatewayService {
  private readonly baseUrl = String(
    process.env.SSO_BACKEND_BASE_URL || 'http://localhost:39999',
  ).replace(/\/$/, '');

  private readonly serviceKey = String(
    process.env.SERVICE_KEY || 'cra-reporting',
  )
    .trim()
    .toLowerCase();

  private readonly client: AxiosInstance = axios.create({
    baseURL: this.baseUrl,
    timeout: Number(process.env.SSO_FILE_GATEWAY_TIMEOUT_MS || 10000),
  });

  constructor() {
    this.client.interceptors.response.use(
      (response) => response,
      (error) => Promise.reject(this.mapAxiosError(error)),
    );
  }

  async initBomUpload(
    sessionToken: string,
    companyCode: string,
    payload: InitBomUploadDto,
  ) {
    const response = await this.client.post<{ success: boolean; data: SharedUploadInitResponse }>(
      '/api/os/files/v1/uploads/init',
      {
        serviceKey: this.serviceKey,
        resourceType: 'bom-document',
        documentKind: payload.documentKind,
        fileName: payload.originalFileName,
        mimeType: payload.mimeType,
        sizeBytes: payload.sizeBytes,
        checksumSha256: payload.checksumSha256,
        companyCode,
        metadata: {
          productReleaseId: payload.productReleaseId || null,
          bomBaselineId: payload.bomBaselineId || null,
          documentFormat: payload.documentFormat || null,
          externalReference: payload.externalReference || null,
          notes: payload.notes || null,
        },
      },
      {
        headers: this.buildHeaders(sessionToken, companyCode),
      },
    );

    return response.data.data;
  }

  async completeUpload(
    sessionToken: string,
    companyCode: string,
    uploadSessionId: string,
  ) {
    const response = await this.client.post<{ success: boolean; data: SharedAssetResponse }>(
      `/api/os/files/v1/uploads/${encodeURIComponent(uploadSessionId)}/complete`,
      undefined,
      {
        headers: this.buildHeaders(sessionToken, companyCode),
      },
    );

    return response.data.data;
  }

  async getAssetContent(
    sessionToken: string,
    companyCode: string,
    assetId: string,
  ) {
    const response = await this.client.get<string>(
      `/api/os/files/v1/assets/${encodeURIComponent(assetId)}/content`,
      {
        headers: this.buildHeaders(sessionToken, companyCode),
        responseType: 'text',
        transformResponse: [(value) => value],
      },
    );

    const contentType = String(response.headers['content-type'] || '').toLowerCase();
    const rawText = typeof response.data === 'string' ? response.data : '';
    const rawJson = contentType.includes('json') ? this.tryParseJson(rawText) : null;

    return {
      contentType: contentType || null,
      rawJson,
      rawText: rawJson ? null : rawText,
    };
  }

  private buildHeaders(sessionToken: string, companyCode: string) {
    return {
      Authorization: `Bearer ${sessionToken}`,
      'x-company-code': companyCode,
      'x-service-key': this.serviceKey,
      'x-trace-id': `cra-file-gateway-${Date.now()}`,
    };
  }

  private tryParseJson(value: string) {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch (_) {
      return null;
    }
  }

  private mapAxiosError(error: unknown) {
    if (!axios.isAxiosError(error)) {
      return error;
    }

    const responseBody = error.response?.data as
      | { message?: string | string[] }
      | string
      | undefined;

    const responseMessage =
      typeof responseBody === 'string'
        ? responseBody
        : Array.isArray(responseBody?.message)
          ? responseBody.message.join('; ')
          : typeof responseBody?.message === 'string'
            ? responseBody.message
            : '';

    const message = responseMessage || error.message || 'SSO file gateway request failed.';
    return new HttpException(message, error.response?.status || 502);
  }
}
