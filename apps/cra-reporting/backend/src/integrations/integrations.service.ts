import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import axios from 'axios';
import { DataServiceClientService } from '../data-service-client/data-service-client.service';
import { SsoFileGatewayService } from '../sso-file-gateway/sso-file-gateway.service';

@Injectable()
export class IntegrationsService {
  private readonly sbomScannerBaseUrl = String(
    process.env.SBOM_SCANNER_BASE_URL || 'http://10.14.1.20:22001',
  ).replace(/\/$/, '');

  private readonly sbomScannerTimeoutMs = Number(
    process.env.SBOM_SCANNER_TIMEOUT_MS || 20000,
  );

  private readonly sbomScannerMaxPayloadBytes = Number(
    process.env.SBOM_SCANNER_MAX_PAYLOAD_BYTES || 2 * 1024 * 1024,
  );

  constructor(
    private readonly dataServiceClient: DataServiceClientService,
    private readonly ssoFileGatewayService: SsoFileGatewayService,
  ) {}

  async syncCveEuvdMapping() {
    try {
      const response = await axios.post(
        `${this.sbomScannerBaseUrl}/cve-euvd-mapping/sync`,
        {},
        {
          timeout: this.sbomScannerTimeoutMs,
        },
      );

      return {
        success: true,
        upstreamStatus: response.status,
        data: response.data ?? null,
        service: 'cve-euvd-mapping',
        endpoint: `${this.sbomScannerBaseUrl}/cve-euvd-mapping/sync`,
      };
    } catch (error) {
      this.rethrowUpstreamError(error, 'cve-euvd-mapping sync');
    }
  }

  async scanBomDocument(
    sessionToken: string,
    companyCode: string,
    documentId: string,
  ) {
    const bomDocument = await this.dataServiceClient.getBomDocument(
      companyCode,
      documentId,
    );
    const bomContent =
      String(bomDocument.storageProvider || '').toUpperCase() ===
        'SSO_FILE_GATEWAY' && bomDocument.fileAssetId
        ? {
            documentId: bomDocument.id,
            storageKind: bomDocument.storageKind,
            documentKind: bomDocument.documentKind,
            ...(await this.ssoFileGatewayService.getAssetContent(
              sessionToken,
              companyCode,
              bomDocument.fileAssetId,
            )),
          }
        : await this.dataServiceClient.getBomDocumentContent(
            companyCode,
            documentId,
          );

    if (bomDocument.documentKind !== 'SBOM') {
      throw new BadRequestException(
        'The external /scan service currently supports SBOM documents only.',
      );
    }

    if (
      typeof bomDocument.sizeBytes === 'number' &&
      Number.isFinite(bomDocument.sizeBytes) &&
      bomDocument.sizeBytes > this.sbomScannerMaxPayloadBytes
    ) {
      throw new PayloadTooLargeException(
        `The stored SBOM exceeds the ${this.sbomScannerMaxPayloadBytes}-byte scanner limit.`,
      );
    }

    const payload =
      bomContent.rawJson || this.parseRawText(bomContent.rawText);
    if (!payload) {
      throw new BadRequestException(
        'The stored SBOM document does not contain JSON content that can be scanned.',
      );
    }

    const serializedPayload = JSON.stringify(payload);
    if (
      Buffer.byteLength(serializedPayload, 'utf8') >
      this.sbomScannerMaxPayloadBytes
    ) {
      throw new PayloadTooLargeException(
        `The normalized SBOM exceeds the ${this.sbomScannerMaxPayloadBytes}-byte scanner limit.`,
      );
    }

    try {
      const response = await axios.post(
        `${this.sbomScannerBaseUrl}/scan`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: this.sbomScannerTimeoutMs,
        },
      );

      return {
        success: true,
        upstreamStatus: response.status,
        data: response.data ?? null,
        documentId: bomDocument.id,
        service: 'sbom-scanner',
        endpoint: `${this.sbomScannerBaseUrl}/scan`,
      };
    } catch (error) {
      this.rethrowUpstreamError(error, 'sbom scan');
    }
  }

  private parseRawText(rawText: string | null) {
    if (!rawText) {
      return null;
    }

    try {
      return JSON.parse(rawText) as Record<string, unknown>;
    } catch (_) {
      return null;
    }
  }

  private rethrowUpstreamError(error: unknown, action: string): never {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') {
        throw new GatewayTimeoutException(
          `Upstream ${action} timed out after ${this.sbomScannerTimeoutMs}ms`,
        );
      }

      const upstreamStatus = error.response?.status;
      const upstreamMessage =
        typeof error.response?.data?.message === 'string'
          ? error.response.data.message
          : error.message;

      throw new BadGatewayException({
        success: false,
        message: `Upstream ${action} failed${upstreamStatus ? ` with status ${upstreamStatus}` : ''}: ${upstreamMessage}`,
        statusCode: upstreamStatus || 502,
      });
    }

    throw new BadGatewayException(`Upstream ${action} failed`);
  }
}
