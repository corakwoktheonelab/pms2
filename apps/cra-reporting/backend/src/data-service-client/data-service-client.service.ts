import { HttpException, Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import type {
  CreateCaseIntakePayload,
  CreateBomDocumentPayload,
  CompleteExternalBomUploadPayload,
  CreateProductReleasePayload,
  CreateSecurityCasePayload,
  ApproveReportArtifactPayload,
  DataServiceCaseCardResponse,
  DataServiceCaseQueueResponse,
  DataServiceBomDocument,
  DataServiceBomDocumentContent,
  DataServiceBomDocumentProductLink,
  DataServiceBomImpactedProductsResponse,
  DataServiceBomLibraryRow,
  DataServiceBomUploadSession,
  DataServiceCraTeamMember,
  DataServiceLaneDetailResponse,
  DataServiceProductRelease,
  DataServiceReportArtifact,
  DataServiceResponse,
  DataServiceSecurityCase,
  DataServiceTenant,
  GenerateLanePackagePayload,
  InitBomUploadPayload,
  LinkBomDocumentProductPayload,
  RegisterExternalBomUploadPayload,
  QualifyCasePathPayload,
  ReclassifySecurityCasePayload,
  SaveLaneDraftPayload,
  SetFixAvailabilityPayload,
  SubmitReportArtifactPayload,
} from './types';

@Injectable()
export class DataServiceClientService {
  private readonly baseUrl = String(
    process.env.DATA_SERVICE_BASE_URL ||
      process.env.DATA_SERVICE_URL ||
      'http://localhost:32005',
  ).replace(/\/$/, '');

  private readonly internalToken = String(
    process.env.DATA_SERVICE_INTERNAL_TOKEN || '',
  ).trim();

  private readonly client: AxiosInstance = axios.create({
    baseURL: this.baseUrl,
    timeout: Number(process.env.DATA_SERVICE_TIMEOUT_MS || 10000),
  });

  constructor() {
    this.client.interceptors.response.use(
      (response) => response,
      (error) => Promise.reject(this.mapAxiosError(error)),
    );
  }

  private buildHeaders(companyCode?: string) {
    return {
      ...(companyCode ? { 'x-company-code': companyCode } : {}),
      ...(this.internalToken
        ? { 'x-service-token': this.internalToken }
        : {}),
      'x-trace-id': `cra-reporting-${Date.now()}`,
    };
  }

  private mapAxiosError(error: unknown) {
    if (!axios.isAxiosError(error)) {
      return error;
    }

    const responseBody = error.response?.data as
      | { message?: string | string[] }
      | undefined;
    const message = Array.isArray(responseBody?.message)
      ? responseBody.message.join('; ')
      : typeof responseBody?.message === 'string' &&
          responseBody.message.trim()
        ? responseBody.message
        : error.message || 'CRA data-service request failed.';

    return new HttpException(message, error.response?.status || 502);
  }

  async getHealth() {
    const response = await this.client.get('/health', {
      headers: this.buildHeaders(),
    });

    return response.data as Record<string, unknown>;
  }

  async findTenantByCompanyCode(companyCode: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceTenant | null>
    >(`/internal/v1/tenants/by-company-code/${encodeURIComponent(companyCode)}`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async listProducts(companyCode: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceProductRelease[]>
    >('/internal/v1/product-releases', {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async getProduct(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceProductRelease>
    >(`/internal/v1/product-releases/${encodeURIComponent(id)}`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async createProduct(
    companyCode: string,
    payload: CreateProductReleasePayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceProductRelease>
    >('/internal/v1/product-releases', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async findCraTeamMemberByEmail(companyCode: string, email: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceCraTeamMember | null>
    >(
      `/internal/v1/cra-team/members/by-email/${encodeURIComponent(email)}`,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async listCraTeamMembers(companyCode: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceCraTeamMember[]>
    >('/internal/v1/cra-team/members', {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async listBomDocuments(companyCode: string, kind?: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomDocument[]>
    >('/internal/v1/bom-documents', {
      headers: this.buildHeaders(companyCode),
      params: kind ? { kind } : undefined,
    });

    return response.data.data;
  }

  async listBomLibrary(
    companyCode: string,
    query?: {
      kind?: 'SBOM' | 'HBOM';
      search?: string;
      productReleaseId?: string;
    },
  ) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomLibraryRow[]>
    >('/internal/v1/bom-documents/library', {
      headers: this.buildHeaders(companyCode),
      params: query,
    });

    return response.data.data;
  }

  async getBomDocument(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomDocument>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async getBomDocumentContent(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomDocumentContent>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}/content`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async createBomDocument(
    companyCode: string,
    payload: CreateBomDocumentPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >('/internal/v1/bom-documents', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async initBomUpload(companyCode: string, payload: InitBomUploadPayload) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomUploadSession>
    >('/internal/v1/bom-documents/init-upload', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async registerExternalBomUpload(
    companyCode: string,
    payload: RegisterExternalBomUploadPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >('/internal/v1/bom-documents/register-external-upload', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async completeBomUpload(companyCode: string, id: string) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}/complete-upload`, undefined, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async completeExternalBomUpload(
    companyCode: string,
    id: string,
    payload: CompleteExternalBomUploadPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >(
      `/internal/v1/bom-documents/${encodeURIComponent(id)}/complete-external-upload`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async listBomDocumentLinks(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomDocumentProductLink[]>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}/links`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async linkBomDocumentToProduct(
    companyCode: string,
    id: string,
    payload: LinkBomDocumentProductPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}/links`, payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async unlinkBomDocumentFromProduct(
    companyCode: string,
    id: string,
    productReleaseId: string,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceBomDocument>
    >(
      `/internal/v1/bom-documents/${encodeURIComponent(id)}/links/${encodeURIComponent(productReleaseId)}/unlink`,
      undefined,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async listBomImpactedProducts(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceBomImpactedProductsResponse>
    >(`/internal/v1/bom-documents/${encodeURIComponent(id)}/impacted-products`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async listSecurityCases(companyCode: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceSecurityCase[]>
    >('/internal/v1/security-cases', {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async getSecurityCase(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceSecurityCase>
    >(`/internal/v1/security-cases/${encodeURIComponent(id)}`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async createSecurityCase(
    companyCode: string,
    payload: CreateSecurityCasePayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceSecurityCase>
    >('/internal/v1/security-cases', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async listCaseQueue(
    companyCode: string,
    query?: {
      owner?: string;
      pathType?: string;
      search?: string;
      statusFilter?: string;
    },
  ) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceCaseQueueResponse>
    >('/internal/v1/cases/queue', {
      headers: this.buildHeaders(companyCode),
      params: query,
    });

    return response.data.data;
  }

  async getCaseCard(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceCaseCardResponse>
    >(`/internal/v1/cases/${encodeURIComponent(id)}/card`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async createCaseIntake(
    companyCode: string,
    payload: CreateCaseIntakePayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceCaseCardResponse>
    >('/internal/v1/cases', payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async qualifyCasePath(
    companyCode: string,
    id: string,
    payload: QualifyCasePathPayload,
  ) {
    const response = await this.client.patch<
      DataServiceResponse<DataServiceCaseCardResponse>
    >(`/internal/v1/cases/${encodeURIComponent(id)}/qualification`, payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async getLaneDetail(companyCode: string, id: string, laneType: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceLaneDetailResponse>
    >(
      `/internal/v1/cases/${encodeURIComponent(id)}/lanes/${encodeURIComponent(laneType)}`,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async saveLaneDraft(
    companyCode: string,
    id: string,
    laneType: string,
    payload: SaveLaneDraftPayload,
  ) {
    const response = await this.client.patch<
      DataServiceResponse<DataServiceLaneDetailResponse>
    >(
      `/internal/v1/cases/${encodeURIComponent(id)}/lanes/${encodeURIComponent(laneType)}/draft`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async generateLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: GenerateLanePackagePayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<Record<string, unknown>>
    >(
      `/internal/v1/cases/${encodeURIComponent(id)}/lanes/${encodeURIComponent(laneType)}/generate`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async approveLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: ApproveReportArtifactPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<Record<string, unknown>>
    >(
      `/internal/v1/cases/${encodeURIComponent(id)}/lanes/${encodeURIComponent(laneType)}/approve`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async submitLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: SubmitReportArtifactPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<Record<string, unknown>>
    >(
      `/internal/v1/cases/${encodeURIComponent(id)}/lanes/${encodeURIComponent(laneType)}/submit`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async setSecurityCaseFixAvailability(
    companyCode: string,
    id: string,
    payload: SetFixAvailabilityPayload,
  ) {
    const response = await this.client.patch<
      DataServiceResponse<DataServiceSecurityCase>
    >(
      `/internal/v1/security-cases/${encodeURIComponent(id)}/fix-availability`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async reclassifySecurityCase(
    companyCode: string,
    id: string,
    payload: ReclassifySecurityCasePayload,
  ) {
    const response = await this.client.patch<
      DataServiceResponse<DataServiceSecurityCase>
    >(
      `/internal/v1/security-cases/${encodeURIComponent(id)}/reclassify`,
      payload,
      {
        headers: this.buildHeaders(companyCode),
      },
    );

    return response.data.data;
  }

  async listReportArtifacts(companyCode: string, caseId?: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceReportArtifact[]>
    >('/internal/v1/report-artifacts', {
      headers: this.buildHeaders(companyCode),
      params: caseId ? { caseId } : undefined,
    });

    return response.data.data;
  }

  async getReportArtifact(companyCode: string, id: string) {
    const response = await this.client.get<
      DataServiceResponse<DataServiceReportArtifact>
    >(`/internal/v1/report-artifacts/${encodeURIComponent(id)}`, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async submitReportArtifact(
    companyCode: string,
    id: string,
    payload: SubmitReportArtifactPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceReportArtifact>
    >(`/internal/v1/report-artifacts/${encodeURIComponent(id)}/submit`, payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async approveReportArtifact(
    companyCode: string,
    id: string,
    payload: ApproveReportArtifactPayload,
  ) {
    const response = await this.client.post<
      DataServiceResponse<DataServiceReportArtifact>
    >(`/internal/v1/report-artifacts/${encodeURIComponent(id)}/approve`, payload, {
      headers: this.buildHeaders(companyCode),
    });

    return response.data.data;
  }

  async exportReportArtifact(
    companyCode: string,
    id: string,
    format: 'json' | 'docx',
  ) {
    const response = await this.client.get<ArrayBuffer>(
      `/internal/v1/report-artifacts/${encodeURIComponent(id)}/export`,
      {
        headers: this.buildHeaders(companyCode),
        params: { format },
        responseType: 'arraybuffer',
      },
    );

    return {
      body: Buffer.from(response.data),
      contentType: String(response.headers['content-type'] || ''),
      disposition: String(response.headers['content-disposition'] || ''),
    };
  }
}
