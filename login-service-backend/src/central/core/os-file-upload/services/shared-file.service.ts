import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Response } from 'express';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { OsRegistryService } from '../../os-registry/services/os-registry.service';
import { S3Service } from './s3.service';

type UserClaims = Record<string, any>;

type InitUploadInput = {
  serviceKey?: string;
  resourceType?: string;
  documentKind?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  checksumSha256?: string;
  companyCode?: string;
  metadata?: Record<string, unknown>;
};

type SharedFileAssetRow = {
  id: string;
  service_key: string;
  company_code: string;
  owner_user_id: string | null;
  owner_email: string | null;
  auth_mode: string;
  resource_type: string;
  document_kind: string | null;
  status: string;
  bucket_name: string;
  object_key: string;
  original_file_name: string;
  content_type: string | null;
  declared_size_bytes: bigint | number | null;
  actual_size_bytes: bigint | number | null;
  checksum_sha256: string | null;
  metadata_json: unknown;
  created_at: Date;
  updated_at: Date;
  completed_at: Date | null;
  deleted_at: Date | null;
};

type SharedFileUploadSessionRow = {
  id: string;
  asset_id: string;
  service_key: string;
  company_code: string;
  status: string;
  expires_at: Date;
  completed_at: Date | null;
  request_payload_json: unknown;
  validation_error: string | null;
  created_at: Date;
  updated_at: Date;
};

type AccessContext = {
  userId: string;
  email: string;
  companyCode: string;
  serviceKey: string;
  authMode: 'interactive' | 'service';
  tokenType: string;
};

const AVATAR_MAX_SIZE = 2 * 1024 * 1024;
const WALLPAPER_MAX_SIZE = 10 * 1024 * 1024;
const DEFAULT_SHARED_MAX_SIZE = 10 * 1024 * 1024;
const BOM_DOCUMENT_MAX_SIZE = 25 * 1024 * 1024;

const ALLOWED_SHARED_RESOURCE_TYPES = new Set([
  'avatar',
  'wallpaper',
  'bom-document',
  'report-export',
  'generic-file',
]);

@Injectable()
export class SharedFileService {
  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly osRegistryService: OsRegistryService,
    private readonly s3: S3Service,
  ) {}

  async initUpload(userClaims: UserClaims, input: InitUploadInput) {
    const access = await this.resolveAccessContext(userClaims, input);
    const fileName = this.normalizeFileName(input.fileName);
    const resourceType = this.normalizeResourceType(input.resourceType);
    const documentKind = this.normalizeOptionalToken(input.documentKind)?.toUpperCase() || null;
    const mimeType = this.normalizeOptionalMime(input.mimeType);
    const sizeBytes = this.normalizeSizeBytes(input.sizeBytes);
    const checksumSha256 = this.normalizeChecksum(input.checksumSha256);
    const metadata = this.normalizeMetadata(input.metadata);

    if (!fileName) {
      throw new BadRequestException('fileName is required');
    }
    if (!resourceType) {
      throw new BadRequestException('resourceType is required');
    }
    if (!ALLOWED_SHARED_RESOURCE_TYPES.has(resourceType)) {
      throw new BadRequestException(`Unsupported resourceType: ${resourceType}`);
    }
    if (!sizeBytes || sizeBytes <= 0) {
      throw new BadRequestException('sizeBytes must be a positive integer');
    }

    this.assertResourceSize(resourceType, sizeBytes);

    const assetId = `sfa_${randomUUID().replace(/-/g, '')}`;
    const uploadSessionId = `sfu_${randomUUID().replace(/-/g, '')}`;
    const objectKey = this.buildObjectKey({
      assetId,
      companyCode: access.companyCode,
      fileName,
      resourceType,
      serviceKey: access.serviceKey,
    });

    const upload = await this.s3.createPresignedUploadTarget({
      key: objectKey,
      contentType: mimeType || undefined,
    });

    const payloadJson = JSON.stringify({
      checksumSha256,
      companyCode: access.companyCode,
      documentKind,
      fileName,
      metadata,
      mimeType,
      resourceType,
      serviceKey: access.serviceKey,
      sizeBytes,
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO service_file_asset (
          id,
          service_key,
          company_code,
          owner_user_id,
          owner_email,
          auth_mode,
          resource_type,
          document_kind,
          status,
          bucket_name,
          object_key,
          original_file_name,
          content_type,
          declared_size_bytes,
          checksum_sha256,
          metadata_json
        ) VALUES (
          ${assetId},
          ${access.serviceKey},
          ${access.companyCode},
          ${access.userId || null},
          ${access.email || null},
          ${access.authMode},
          ${resourceType},
          ${documentKind},
          ${'PENDING_UPLOAD'},
          ${upload.bucketName},
          ${objectKey},
          ${fileName},
          ${mimeType},
          ${sizeBytes},
          ${checksumSha256},
          ${payloadJson}::jsonb
        )
      `;

      await tx.$executeRaw`
        INSERT INTO service_file_upload_session (
          id,
          asset_id,
          service_key,
          company_code,
          status,
          expires_at,
          request_payload_json
        ) VALUES (
          ${uploadSessionId},
          ${assetId},
          ${access.serviceKey},
          ${access.companyCode},
          ${'OPEN'},
          ${new Date(upload.expiresAt)},
          ${payloadJson}::jsonb
        )
      `;
    });

    return {
      uploadSessionId,
      assetId,
      bucketName: upload.bucketName,
      objectKey,
      uploadUrl: upload.uploadUrl,
      method: 'PUT',
      headers: upload.requiredHeaders,
      expiresAt: upload.expiresAt,
      expiresInSeconds: upload.expiresInSeconds,
      serviceKey: access.serviceKey,
      companyCode: access.companyCode,
    };
  }

  async completeUpload(userClaims: UserClaims, uploadSessionId: string) {
    const session = await this.findUploadSession(uploadSessionId);
    const asset = await this.findAsset(session.asset_id);
    await this.assertAssetAccess(userClaims, asset, session.service_key, session.company_code);

    if (session.status !== 'OPEN') {
      throw new BadRequestException('Upload session is already completed or invalid');
    }
    if (new Date(session.expires_at).getTime() < Date.now()) {
      throw new BadRequestException('Upload session has expired');
    }
    if (asset.status !== 'PENDING_UPLOAD') {
      throw new BadRequestException('Asset is not waiting for completion');
    }

    const head = await this.s3.headObject(asset.bucket_name, asset.object_key);
    const actualSizeBytes =
      typeof head.ContentLength === 'number' ? head.ContentLength : null;
    const actualContentType =
      String(head.ContentType || asset.content_type || '').trim() || null;

    const declaredSizeBytes = this.toNumber(asset.declared_size_bytes);
    if (
      declaredSizeBytes &&
      actualSizeBytes &&
      Number(actualSizeBytes) !== declaredSizeBytes
    ) {
      await this.markUploadFailed(session.id, asset.id, 'Uploaded object size does not match declared size');
      throw new BadRequestException('Uploaded object size does not match the declared sizeBytes value.');
    }

    const expectedChecksum = this.normalizeChecksum(asset.checksum_sha256);
    let actualChecksum = expectedChecksum;
    if (expectedChecksum) {
      actualChecksum = await this.s3.computeObjectSha256(asset.bucket_name, asset.object_key);
      if (actualChecksum !== expectedChecksum) {
        await this.markUploadFailed(session.id, asset.id, 'Uploaded object checksum mismatch');
        throw new BadRequestException('Uploaded object checksum does not match declared checksumSha256.');
      }
    }

    const completedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        UPDATE service_file_asset
        SET
          status = ${'ACTIVE'},
          content_type = ${actualContentType},
          actual_size_bytes = ${actualSizeBytes},
          checksum_sha256 = ${actualChecksum},
          completed_at = ${completedAt},
          updated_at = NOW()
        WHERE id = ${asset.id}
      `;

      await tx.$executeRaw`
        UPDATE service_file_upload_session
        SET
          status = ${'COMPLETED'},
          completed_at = ${completedAt},
          updated_at = NOW()
        WHERE id = ${session.id}
      `;
    });

    return this.serializeAsset(await this.findAsset(asset.id));
  }

  async getAsset(userClaims: UserClaims, assetId: string) {
    const asset = await this.findAsset(assetId);
    await this.assertAssetAccess(userClaims, asset, asset.service_key, asset.company_code);
    return this.serializeAsset(asset);
  }

  async getDownloadUrl(userClaims: UserClaims, assetId: string) {
    const asset = await this.findAsset(assetId);
    await this.assertAssetAccess(userClaims, asset, asset.service_key, asset.company_code);
    const url = await this.s3.getSignedUrl(asset.object_key, 3600);

    return {
      assetId: asset.id,
      url,
      expiresInSeconds: 3600,
      fileName: asset.original_file_name,
      contentType: asset.content_type,
    };
  }

  async sendAssetContent(userClaims: UserClaims, assetId: string, response: Response) {
    const asset = await this.findAsset(assetId);
    await this.assertAssetAccess(userClaims, asset, asset.service_key, asset.company_code);

    const body = await this.s3.getObjectBuffer(asset.bucket_name, asset.object_key);
    response.setHeader('Content-Type', asset.content_type || 'application/octet-stream');
    response.setHeader(
      'Content-Disposition',
      `inline; filename="${this.escapeHeaderFileName(asset.original_file_name)}"`,
    );
    response.send(body);
  }

  private async resolveAccessContext(
    userClaims: UserClaims,
    input: InitUploadInput,
  ): Promise<AccessContext> {
    const tokenType = this.normalizeOptionalToken(userClaims?.typ)?.toLowerCase() || '';
    const tokenServiceKey =
      this.normalizeOptionalToken(userClaims?.serviceKey)?.toLowerCase() || '';
    const bodyServiceKey =
      this.normalizeOptionalToken(input.serviceKey)?.toLowerCase() || '';
    const resolvedServiceKey = tokenServiceKey || bodyServiceKey;

    if (!resolvedServiceKey) {
      throw new BadRequestException('serviceKey is required');
    }
    if (tokenServiceKey && bodyServiceKey && tokenServiceKey !== bodyServiceKey) {
      throw new ForbiddenException('serviceKey mismatch between token and request payload');
    }

    await this.osRegistryService.requireActiveServiceKey(resolvedServiceKey);

    const claimCompanyCode =
      this.normalizeOptionalToken(userClaims?.companyCode)?.toUpperCase() || '';
    const requestedCompanyCode =
      this.normalizeOptionalToken(input.companyCode)?.toUpperCase() || claimCompanyCode;

    if (!requestedCompanyCode) {
      throw new BadRequestException('companyCode is required');
    }

    if (
      claimCompanyCode &&
      claimCompanyCode !== 'ADMIN' &&
      claimCompanyCode !== requestedCompanyCode
    ) {
      throw new ForbiddenException('companyCode mismatch');
    }

    return {
      userId: String(userClaims?.sub || userClaims?.id || '').trim(),
      email: String(userClaims?.email || '').trim(),
      companyCode: requestedCompanyCode,
      serviceKey: resolvedServiceKey,
      authMode: tokenServiceKey || tokenType === 'svc_session' || tokenType.endsWith('service_session')
        ? 'service'
        : 'interactive',
      tokenType,
    };
  }

  private async assertAssetAccess(
    userClaims: UserClaims,
    asset: SharedFileAssetRow,
    expectedServiceKey: string,
    expectedCompanyCode: string,
  ) {
    const tokenServiceKey =
      this.normalizeOptionalToken(userClaims?.serviceKey)?.toLowerCase() || '';
    const claimCompanyCode =
      this.normalizeOptionalToken(userClaims?.companyCode)?.toUpperCase() || '';
    const userId = String(userClaims?.sub || userClaims?.id || '').trim();

    if (tokenServiceKey && tokenServiceKey !== expectedServiceKey.toLowerCase()) {
      throw new ForbiddenException('serviceKey is not allowed to access this asset');
    }

    if (
      claimCompanyCode &&
      claimCompanyCode !== 'ADMIN' &&
      claimCompanyCode !== expectedCompanyCode.toUpperCase()
    ) {
      throw new ForbiddenException('companyCode is not allowed to access this asset');
    }

    if (!tokenServiceKey && asset.owner_user_id && userId && asset.owner_user_id !== userId) {
      throw new ForbiddenException('Access denied');
    }
  }

  private async markUploadFailed(
    uploadSessionId: string,
    assetId: string,
    validationError: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        UPDATE service_file_upload_session
        SET
          status = ${'FAILED'},
          validation_error = ${validationError},
          updated_at = NOW()
        WHERE id = ${uploadSessionId}
      `;

      await tx.$executeRaw`
        UPDATE service_file_asset
        SET
          status = ${'FAILED'},
          updated_at = NOW()
        WHERE id = ${assetId}
      `;
    });
  }

  private async findAsset(assetId: string) {
    const rows = await this.prisma.$queryRaw<SharedFileAssetRow[]>`
      SELECT
        id,
        service_key,
        company_code,
        owner_user_id,
        owner_email,
        auth_mode,
        resource_type,
        document_kind,
        status,
        bucket_name,
        object_key,
        original_file_name,
        content_type,
        declared_size_bytes,
        actual_size_bytes,
        checksum_sha256,
        metadata_json,
        created_at,
        updated_at,
        completed_at,
        deleted_at
      FROM service_file_asset
      WHERE id = ${assetId}
        AND is_deleted = FALSE
        AND deleted_at IS NULL
      LIMIT 1
    `;

    const asset = rows[0];
    if (!asset) {
      throw new NotFoundException(`Shared file asset not found: ${assetId}`);
    }
    return asset;
  }

  private async findUploadSession(uploadSessionId: string) {
    const rows = await this.prisma.$queryRaw<SharedFileUploadSessionRow[]>`
      SELECT
        id,
        asset_id,
        service_key,
        company_code,
        status,
        expires_at,
        completed_at,
        request_payload_json,
        validation_error,
        created_at,
        updated_at
      FROM service_file_upload_session
      WHERE id = ${uploadSessionId}
      LIMIT 1
    `;

    const uploadSession = rows[0];
    if (!uploadSession) {
      throw new NotFoundException(`Upload session not found: ${uploadSessionId}`);
    }
    return uploadSession;
  }

  private serializeAsset(asset: SharedFileAssetRow) {
    return {
      assetId: asset.id,
      serviceKey: asset.service_key,
      companyCode: asset.company_code,
      ownerUserId: asset.owner_user_id,
      ownerEmail: asset.owner_email,
      authMode: asset.auth_mode,
      resourceType: asset.resource_type,
      documentKind: asset.document_kind,
      status: asset.status,
      bucketName: asset.bucket_name,
      objectKey: asset.object_key,
      fileName: asset.original_file_name,
      contentType: asset.content_type,
      declaredSizeBytes: this.toNumber(asset.declared_size_bytes),
      actualSizeBytes: this.toNumber(asset.actual_size_bytes),
      checksumSha256: asset.checksum_sha256,
      metadata: asset.metadata_json ?? {},
      createdAt: asset.created_at,
      updatedAt: asset.updated_at,
      completedAt: asset.completed_at,
    };
  }

  private buildObjectKey(input: {
    assetId: string;
    companyCode: string;
    fileName: string;
    resourceType: string;
    serviceKey: string;
  }) {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');

    return [
      'tenant',
      input.companyCode.toUpperCase(),
      input.serviceKey.toLowerCase(),
      input.resourceType.toLowerCase(),
      String(year),
      month,
      `${input.assetId}-${input.fileName}`,
    ].join('/');
  }

  private normalizeFileName(value?: string) {
    return String(value || '')
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 180);
  }

  private normalizeResourceType(value?: string) {
    return this.normalizeOptionalToken(value)?.toLowerCase() || '';
  }

  private normalizeOptionalToken(value?: string) {
    const normalized = String(value || '').trim();
    return normalized.length > 0 ? normalized : '';
  }

  private normalizeOptionalMime(value?: string) {
    const normalized = String(value || '').trim().toLowerCase();
    return normalized.length > 0 ? normalized : null;
  }

  private normalizeSizeBytes(value?: number) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    return Math.trunc(numeric);
  }

  private normalizeChecksum(value?: string | null) {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) {
      return null;
    }
    if (!/^[a-f0-9]{64}$/.test(normalized)) {
      throw new BadRequestException('checksumSha256 must be a 64-character lowercase hex string');
    }
    return normalized;
  }

  private normalizeMetadata(value?: Record<string, unknown>) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }
    return value;
  }

  private assertResourceSize(resourceType: string, sizeBytes: number) {
    const maxSizeBytes =
      resourceType === 'avatar'
        ? AVATAR_MAX_SIZE
        : resourceType === 'wallpaper'
          ? WALLPAPER_MAX_SIZE
          : resourceType === 'bom-document'
            ? BOM_DOCUMENT_MAX_SIZE
            : DEFAULT_SHARED_MAX_SIZE;

    if (sizeBytes > maxSizeBytes) {
      throw new BadRequestException(
        `${resourceType} exceeds the allowed size limit of ${maxSizeBytes} bytes`,
      );
    }
  }

  private toNumber(value: bigint | number | null) {
    if (typeof value === 'bigint') {
      return Number(value);
    }
    if (typeof value === 'number') {
      return value;
    }
    return null;
  }

  private escapeHeaderFileName(fileName: string) {
    return String(fileName || 'download.bin').replace(/"/g, '');
  }
}
