import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '../../../../../packages/prisma/generated/central';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TenantsService } from '../tenants/tenants.service';
import { CompleteExternalBomUploadDto } from './dto/complete-external-bom-upload.dto';
import { CreateBomDocumentDto } from './dto/create-bom-document.dto';
import { InitBomUploadDto } from './dto/init-bom-upload.dto';
import { LinkBomDocumentProductDto } from './dto/link-bom-document-product.dto';
import { ListBomLibraryDto } from './dto/list-bom-library.dto';
import { RegisterExternalBomUploadDto } from './dto/register-external-bom-upload.dto';

const SUPPORTED_BOM_MIME_TYPES = new Set([
  'application/json',
  'text/json',
  'application/xml',
  'text/xml',
  'application/yaml',
  'application/x-yaml',
  'text/yaml',
  'text/x-yaml',
  'text/plain',
  'text/csv',
  'application/csv',
  'application/vnd.cyclonedx+json',
  'application/vnd.cyclonedx+xml',
  'application/spdx+json',
  'application/spdx+xml',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const SUPPORTED_BOM_FILE_EXTENSIONS = [
  '.json',
  '.xml',
  '.yaml',
  '.yml',
  '.txt',
  '.spdx',
  '.csv',
  '.xls',
  '.xlsx',
];

const SUPPORTED_BOM_DOCUMENT_FORMATS = new Set([
  'cyclonedx',
  'cyclonedx-json',
  'cyclonedx-xml',
  'spdx',
  'spdx-json',
  'spdx-xml',
  'spdx-yaml',
  'json',
  'xml',
  'yaml',
  'yml',
  'csv',
  'excel',
  'xls',
  'xlsx',
  'inventory',
  'hbom-spreadsheet',
]);

@Injectable()
export class BomService {
  private readonly maxDocumentSizeBytes = this.readMaxBytes(
    process.env.BOM_UPLOAD_MAX_SIZE_BYTES,
    10 * 1024 * 1024,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantsService: TenantsService,
    private readonly storageService: StorageService,
  ) {}

  private buildBomDocumentInclude() {
    return {
      productRelease: true,
      bomBaseline: true,
      versions: {
        orderBy: {
          versionOrder: 'desc' as const,
        },
      },
      productLinks: {
        where: {
          linkageStatus: 'ACTIVE',
        },
        include: {
          productRelease: true,
        },
        orderBy: {
          linkedAt: 'desc' as const,
        },
      },
      scanRuns: {
        orderBy: {
          requestedAt: 'desc' as const,
        },
        take: 5,
      },
    };
  }

  async listLibrary(companyCode: string, query: ListBomLibraryDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: { companyCode },
    });

    if (!tenant) {
      return [];
    }

    const kind = this.normalizeBomKind(query.kind);
    const search = String(query.search || '').trim();
    const tokens = search
      ? search
          .toLowerCase()
          .split(/\s+/)
          .map((value) => value.trim())
          .filter(Boolean)
      : [];

    const rows = await prisma.bomDocument.findMany({
      where: {
        tenantId: tenant.id,
        ...(kind ? { documentKind: kind } : {}),
        ...(query.productReleaseId
          ? {
              productLinks: {
                some: {
                  productReleaseId: query.productReleaseId,
                  linkageStatus: 'ACTIVE',
                },
              },
            }
          : {}),
      },
      include: this.buildBomDocumentInclude(),
      orderBy: [{ uploadedAt: 'desc' }, { createdAt: 'desc' }],
      take: 300,
    });

    const filtered = tokens.length
      ? rows.filter((row) => {
          const searchable = [
            row.bomNumber,
            row.logicalBomKey,
            row.fileName,
            row.originalFileName,
            row.externalReference,
            row.documentFormat,
            row.productRelease?.model,
            row.productRelease?.releaseVersion,
            ...row.productLinks.flatMap((link) => [
              link.productRelease?.model || '',
              link.productRelease?.releaseVersion || '',
              link.productRelease?.variant || '',
            ]),
          ]
            .map((value) => String(value || '').toLowerCase())
            .join(' ');

          return tokens.every((token) => searchable.includes(token));
        })
      : rows;

    return filtered.map((row) => ({
      ...row,
      linkedProducts: row.productLinks.map((link) => ({
        id: link.productReleaseId,
        model: link.productRelease?.model || null,
        releaseVersion: link.productRelease?.releaseVersion || null,
        variant: link.productRelease?.variant || null,
        linkageStatus: link.linkageStatus,
        linkedAt: link.linkedAt,
        linkedByUserId: link.linkedByUserId,
      })),
      linkedProductCount: row.productLinks.length,
      latestVersionOrder: row.versions[0]?.versionOrder ?? null,
      latestVersionLabel: row.versions[0]?.versionLabel ?? row.versionLabel ?? null,
    }));
  }

  async listDocuments(companyCode: string, documentKind?: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      return [];
    }

    const normalizedKind = this.normalizeBomKind(documentKind);

    return prisma.bomDocument.findMany({
      where: {
        tenantId: tenant.id,
        ...(normalizedKind
          ? {
              documentKind: normalizedKind,
            }
          : {}),
      },
      include: this.buildBomDocumentInclude(),
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findDocument(
    id: string,
    companyCode: string,
    prismaClient?: PrismaClient,
  ) {
    const prisma =
      prismaClient || (await this.prisma.getTenantClient(companyCode));

    const item = await prisma.bomDocument.findUnique({
      where: {
        id,
      },
      include: this.buildBomDocumentInclude(),
    });

    if (!item) {
      throw new NotFoundException(`BOM document ${id} not found`);
    }

    return item;
  }

  async createDocument(companyCode: string, payload: CreateBomDocumentDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.tenantsService.getOrCreateByCompanyCode(
      companyCode,
      prisma,
    );
    await this.assertOwnedReferences(prisma, tenant.id, payload);
    this.validateDocumentInput({
      checksumSha256: payload.checksumSha256,
      contentType: payload.contentType,
      documentFormat: payload.documentFormat,
      documentKind: payload.documentKind,
      fileName: payload.fileName,
      rawJson: payload.rawJson,
      rawText: payload.rawText,
      sizeBytes: payload.sizeBytes,
      source: 'inline BOM document',
    });

    const document = await prisma.bomDocument.create({
      data: {
        tenantId: tenant.id,
        documentKind: payload.documentKind as never,
        storageKind: payload.storageKind as never,
        bomNumber: this.normalizeBomNumber(payload.bomNumber) || null,
        logicalBomKey:
          this.normalizeLogicalBomKey(payload.logicalBomKey) ||
          this.normalizeBomNumber(payload.bomNumber),
        versionLabel: this.normalizeVersionLabel(payload.versionLabel),
        isCurrentVersion: true,
        fileName: payload.fileName || null,
        originalFileName: payload.fileName || null,
        contentType: payload.contentType || null,
        mimeType: payload.contentType || null,
        documentFormat: payload.documentFormat || null,
        rawJson:
          (payload.rawJson as Prisma.InputJsonValue | undefined) || undefined,
        rawText: payload.rawText || null,
        sourceUrl: payload.sourceUrl || null,
        uploadStatus: 'UPLOADED',
        uploadedAt: new Date(),
        checksumSha256: this.normalizeChecksum(payload.checksumSha256),
        sizeBytes: payload.sizeBytes || null,
        productReleaseId: payload.productReleaseId || null,
        bomBaselineId: payload.bomBaselineId || null,
        externalReference: payload.externalReference || null,
        notes: payload.notes || null,
      },
      include: this.buildBomDocumentInclude(),
    });

    await this.syncDocumentProductLinks(
      prisma,
      tenant.id,
      document.id,
      payload.productReleaseId,
      payload.linkedProductReleaseIds,
    );
    await this.appendDocumentVersionSnapshot(prisma, tenant.id, document.id);
    return this.findDocument(document.id, companyCode, prisma);
  }

  async initUpload(companyCode: string, payload: InitBomUploadDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.tenantsService.getOrCreateByCompanyCode(
      companyCode,
      prisma,
    );
    await this.assertOwnedReferences(prisma, tenant.id, payload);
    this.validateDocumentInput({
      checksumSha256: payload.checksumSha256,
      contentType: payload.mimeType,
      documentFormat: payload.documentFormat,
      documentKind: payload.documentKind,
      fileName: payload.originalFileName,
      sizeBytes: payload.sizeBytes,
      source: 'BOM upload',
    });

    const documentId = randomUUID();
    const uploadTarget = await this.storageService.createPresignedUploadTarget({
      documentId,
      companyCode,
      documentKind: payload.documentKind,
      originalFileName: payload.originalFileName,
      mimeType: payload.mimeType,
    });

    const document = await prisma.bomDocument.create({
      data: {
        id: documentId,
        tenantId: tenant.id,
        documentKind: payload.documentKind as never,
        storageKind: 'OBJECT_STORAGE',
        bomNumber: this.normalizeBomNumber(payload.bomNumber) || null,
        logicalBomKey:
          this.normalizeLogicalBomKey(payload.logicalBomKey) ||
          this.normalizeBomNumber(payload.bomNumber),
        versionLabel: this.normalizeVersionLabel(payload.versionLabel),
        isCurrentVersion: true,
        fileName: payload.originalFileName,
        originalFileName: payload.originalFileName,
        contentType: payload.mimeType || null,
        mimeType: payload.mimeType || null,
        documentFormat: payload.documentFormat || null,
        bucketName: uploadTarget.bucketName,
        objectKey: uploadTarget.objectKey,
        uploadStatus: 'PENDING_UPLOAD',
        checksumSha256: this.normalizeChecksum(payload.checksumSha256),
        sizeBytes: payload.sizeBytes || null,
        productReleaseId: payload.productReleaseId || null,
        bomBaselineId: payload.bomBaselineId || null,
        externalReference: payload.externalReference || null,
        notes: payload.notes || null,
      },
      include: this.buildBomDocumentInclude(),
    });

    await this.syncDocumentProductLinks(
      prisma,
      tenant.id,
      document.id,
      payload.productReleaseId,
      payload.linkedProductReleaseIds,
    );

    return {
      document,
      upload: {
        url: uploadTarget.uploadUrl,
        method: 'PUT',
        bucketName: uploadTarget.bucketName,
        objectKey: uploadTarget.objectKey,
        expiresAt: uploadTarget.expiresAt,
        expiresInSeconds: uploadTarget.expiresInSeconds,
        headers: uploadTarget.requiredHeaders,
      },
    };
  }

  async registerExternalUpload(
    companyCode: string,
    payload: RegisterExternalBomUploadDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.tenantsService.getOrCreateByCompanyCode(
      companyCode,
      prisma,
    );
    await this.assertOwnedReferences(prisma, tenant.id, payload);
    this.validateDocumentInput({
      checksumSha256: payload.checksumSha256,
      contentType: payload.mimeType,
      documentFormat: payload.documentFormat,
      documentKind: payload.documentKind,
      fileName: payload.originalFileName,
      sizeBytes: payload.sizeBytes,
      source: 'External BOM upload',
    });

    const document = await prisma.bomDocument.create({
      data: {
        tenantId: tenant.id,
        documentKind: payload.documentKind as never,
        storageKind: 'OBJECT_STORAGE',
        bomNumber: this.normalizeBomNumber(payload.bomNumber) || null,
        logicalBomKey:
          this.normalizeLogicalBomKey(payload.logicalBomKey) ||
          this.normalizeBomNumber(payload.bomNumber),
        versionLabel: this.normalizeVersionLabel(payload.versionLabel),
        isCurrentVersion: true,
        fileName: payload.originalFileName,
        originalFileName: payload.originalFileName,
        contentType: payload.mimeType || null,
        mimeType: payload.mimeType || null,
        documentFormat: payload.documentFormat || null,
        storageProvider: payload.storageProvider,
        fileAssetId: payload.fileAssetId,
        uploadSessionId: payload.uploadSessionId,
        bucketName: payload.bucketName || null,
        objectKey: payload.objectKey || null,
        uploadStatus: 'PENDING_UPLOAD',
        checksumSha256: this.normalizeChecksum(payload.checksumSha256),
        sizeBytes: payload.sizeBytes || null,
        productReleaseId: payload.productReleaseId || null,
        bomBaselineId: payload.bomBaselineId || null,
        externalReference: payload.externalReference || null,
        notes: payload.notes || null,
      },
      include: this.buildBomDocumentInclude(),
    });
    await this.syncDocumentProductLinks(
      prisma,
      tenant.id,
      document.id,
      payload.productReleaseId,
      payload.linkedProductReleaseIds,
    );
    return document;
  }

  async completeUpload(companyCode: string, id: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(id, companyCode, prisma);
    if (document.storageKind !== 'OBJECT_STORAGE') {
      throw new BadRequestException(
        'Only OBJECT_STORAGE documents can be completed through this flow.',
      );
    }

    if (!document.bucketName || !document.objectKey) {
      throw new BadRequestException(
        'The BOM document does not contain object storage metadata.',
      );
    }

    const head = await this.storageService.headObject(
      document.bucketName,
      document.objectKey,
    );

    const contentLength =
      typeof head.ContentLength === 'number'
        ? head.ContentLength
        : document.sizeBytes;
    this.assertDocumentSize(contentLength, 'Uploaded BOM object');

    if (
      typeof document.sizeBytes === 'number' &&
      Number.isFinite(document.sizeBytes) &&
      typeof contentLength === 'number' &&
      contentLength !== document.sizeBytes
    ) {
      throw new BadRequestException(
        'Uploaded object size does not match the declared sizeBytes value.',
      );
    }

    const resolvedContentType =
      String(head.ContentType || document.contentType || '').trim() || null;

    this.assertSupportedMetadata({
      contentType: resolvedContentType,
      documentFormat: document.documentFormat,
      documentKind: document.documentKind,
      fileName: document.originalFileName,
      source: 'Uploaded BOM object',
    });

    const expectedChecksum = this.normalizeChecksum(document.checksumSha256);
    if (expectedChecksum) {
      const actualChecksum = await this.storageService.computeObjectSha256(
        document.bucketName,
        document.objectKey,
        this.maxDocumentSizeBytes,
      );

      if (actualChecksum !== expectedChecksum) {
        throw new BadRequestException(
          'Uploaded object checksum does not match checksumSha256.',
        );
      }
    }

    const updated = await prisma.bomDocument.update({
      where: {
        id: document.id,
      },
      data: {
        etag: String(head.ETag || '').replace(/^"|"$/g, '') || null,
        uploadStatus: 'UPLOADED',
        uploadedAt:
          head.LastModified instanceof Date ? head.LastModified : new Date(),
        sizeBytes:
          typeof contentLength === 'number' ? contentLength : document.sizeBytes,
        contentType: resolvedContentType,
        mimeType:
          String(head.ContentType || document.mimeType || '').trim() || null,
      },
      include: this.buildBomDocumentInclude(),
    });
    await this.appendDocumentVersionSnapshot(prisma, document.tenantId, updated.id);
    return this.findDocument(updated.id, companyCode, prisma);
  }

  async completeExternalUpload(
    companyCode: string,
    id: string,
    payload: CompleteExternalBomUploadDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(id, companyCode, prisma);

    if (document.storageKind !== 'OBJECT_STORAGE') {
      throw new BadRequestException(
        'Only OBJECT_STORAGE documents can be completed through this flow.',
      );
    }

    if (
      String(document.storageProvider || '').toUpperCase() !==
      'SSO_FILE_GATEWAY'
    ) {
      throw new BadRequestException(
        'Only SSO_FILE_GATEWAY documents can be completed through this flow.',
      );
    }

    if (payload.fileAssetId && payload.fileAssetId !== document.fileAssetId) {
      throw new BadRequestException(
        'The completed fileAssetId does not match the registered upload asset.',
      );
    }

    if (
      typeof document.sizeBytes === 'number' &&
      Number.isFinite(document.sizeBytes) &&
      typeof payload.sizeBytes === 'number' &&
      payload.sizeBytes !== document.sizeBytes
    ) {
      throw new BadRequestException(
        'Uploaded object size does not match the declared sizeBytes value.',
      );
    }

    const resolvedContentType =
      String(payload.contentType || document.contentType || '').trim() || null;

    this.validateDocumentInput({
      checksumSha256: payload.checksumSha256 || document.checksumSha256 || undefined,
      contentType: resolvedContentType,
      documentFormat: document.documentFormat,
      documentKind: document.documentKind,
      fileName: document.originalFileName,
      sizeBytes:
        typeof payload.sizeBytes === 'number' ? payload.sizeBytes : document.sizeBytes,
      source: 'Completed external BOM upload',
    });

    const expectedChecksum = this.normalizeChecksum(document.checksumSha256);
    const actualChecksum = this.normalizeChecksum(payload.checksumSha256);
    if (expectedChecksum && actualChecksum && expectedChecksum !== actualChecksum) {
      throw new BadRequestException(
        'Completed external BOM upload checksum does not match checksumSha256.',
      );
    }

    const uploadedAt = payload.uploadedAt ? new Date(payload.uploadedAt) : new Date();
    if (Number.isNaN(uploadedAt.getTime())) {
      throw new BadRequestException('uploadedAt must be a valid ISO timestamp.');
    }

    const updated = await prisma.bomDocument.update({
      where: {
        id: document.id,
      },
      data: {
        fileAssetId: payload.fileAssetId || document.fileAssetId,
        bucketName: payload.bucketName || document.bucketName,
        objectKey: payload.objectKey || document.objectKey,
        etag:
          typeof payload.etag === 'string'
            ? payload.etag || null
            : document.etag,
        uploadStatus: 'UPLOADED',
        uploadedAt,
        sizeBytes:
          typeof payload.sizeBytes === 'number'
            ? payload.sizeBytes
            : document.sizeBytes,
        contentType: resolvedContentType,
        mimeType: resolvedContentType,
        checksumSha256: actualChecksum || expectedChecksum,
      },
      include: this.buildBomDocumentInclude(),
    });
    await this.appendDocumentVersionSnapshot(prisma, document.tenantId, updated.id);
    return this.findDocument(updated.id, companyCode, prisma);
  }

  async getDocumentContent(companyCode: string, id: string) {
    const document = await this.findDocument(id, companyCode);

    this.assertDocumentSize(document.sizeBytes, 'BOM content');

    if (document.rawJson) {
      this.assertInlineContentLimit(
        JSON.stringify(document.rawJson),
        'Stored BOM JSON content',
      );
      return {
        documentId: document.id,
        storageKind: document.storageKind,
        documentKind: document.documentKind,
        contentType: document.mimeType || document.contentType || null,
        rawJson: document.rawJson,
        rawText: null,
      };
    }

    if (document.rawText) {
      this.assertInlineContentLimit(document.rawText, 'Stored BOM text content');
      return {
        documentId: document.id,
        storageKind: document.storageKind,
        documentKind: document.documentKind,
        contentType: document.mimeType || document.contentType || null,
        rawJson: null,
        rawText: document.rawText,
      };
    }

    if (
      document.storageKind === 'OBJECT_STORAGE' &&
      document.bucketName &&
      document.objectKey
    ) {
      const rawText = await this.storageService.readObjectAsStringWithLimit(
        document.bucketName,
        document.objectKey,
        this.maxDocumentSizeBytes,
      );
      const rawJson = this.tryParseJson(rawText, document);

      return {
        documentId: document.id,
        storageKind: document.storageKind,
        documentKind: document.documentKind,
        contentType: document.mimeType || document.contentType || null,
        rawJson,
        rawText: rawJson ? null : rawText,
      };
    }

    return {
      documentId: document.id,
      storageKind: document.storageKind,
      documentKind: document.documentKind,
      contentType: document.mimeType || document.contentType || null,
      rawJson: null,
      rawText: null,
    };
  }

  async listDocumentLinks(companyCode: string, documentId: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(documentId, companyCode, prisma);

    return prisma.bomDocumentProductLink.findMany({
      where: {
        tenantId: document.tenantId,
        bomDocumentId: document.id,
        linkageStatus: 'ACTIVE',
      },
      include: {
        productRelease: true,
      },
      orderBy: {
        linkedAt: 'desc',
      },
    });
  }

  async linkDocumentToProduct(
    companyCode: string,
    documentId: string,
    payload: LinkBomDocumentProductDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(documentId, companyCode, prisma);
    await this.assertOwnedReferences(prisma, document.tenantId, {
      productReleaseId: payload.productReleaseId,
    });

    await prisma.bomDocumentProductLink.upsert({
      where: {
        bomDocumentId_productReleaseId: {
          bomDocumentId: document.id,
          productReleaseId: payload.productReleaseId,
        },
      },
      create: {
        tenantId: document.tenantId,
        bomDocumentId: document.id,
        productReleaseId: payload.productReleaseId,
        linkageRole: this.normalizeOptional(payload.linkageRole),
        linkageSource:
          this.normalizeOptional(payload.linkageSource) || 'MANUAL_LINK',
        linkedByUserId: this.normalizeOptional(payload.linkedByUserId),
        linkageStatus: 'ACTIVE',
        notes: this.normalizeOptional(payload.notes),
      },
      update: {
        linkageRole: this.normalizeOptional(payload.linkageRole),
        linkageSource:
          this.normalizeOptional(payload.linkageSource) || 'MANUAL_LINK',
        linkedByUserId: this.normalizeOptional(payload.linkedByUserId),
        linkageStatus: 'ACTIVE',
        unlinkedAt: null,
        notes: this.normalizeOptional(payload.notes),
      },
    });

    return this.findDocument(document.id, companyCode, prisma);
  }

  async unlinkDocumentFromProduct(
    companyCode: string,
    documentId: string,
    productReleaseId: string,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(documentId, companyCode, prisma);

    await prisma.bomDocumentProductLink.updateMany({
      where: {
        tenantId: document.tenantId,
        bomDocumentId: document.id,
        productReleaseId,
      },
      data: {
        linkageStatus: 'INACTIVE',
        unlinkedAt: new Date(),
      },
    });

    return this.findDocument(document.id, companyCode, prisma);
  }

  async listImpactedProducts(companyCode: string, documentId: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const document = await this.findDocument(documentId, companyCode, prisma);

    const [activeLinks, snapshots] = await Promise.all([
      prisma.bomDocumentProductLink.findMany({
        where: {
          tenantId: document.tenantId,
          bomDocumentId: document.id,
          linkageStatus: 'ACTIVE',
        },
        include: {
          productRelease: true,
        },
        orderBy: {
          linkedAt: 'desc',
        },
      }),
      prisma.bomFindingImpactSnapshot.findMany({
        where: {
          tenantId: document.tenantId,
          bomDocumentId: document.id,
        },
        include: {
          productRelease: true,
          securityCase: true,
        },
        orderBy: {
          capturedAt: 'desc',
        },
        take: 200,
      }),
    ]);

    return {
      linkedProducts: activeLinks.map((link) => ({
        productReleaseId: link.productReleaseId,
        model: link.productRelease.model,
        releaseVersion: link.productRelease.releaseVersion,
        variant: link.productRelease.variant,
        linkageStatus: link.linkageStatus,
        linkedAt: link.linkedAt,
      })),
      impactSnapshots: snapshots.map((snapshot) => ({
        id: snapshot.id,
        capturedAt: snapshot.capturedAt,
        snapshotType: snapshot.snapshotType,
        sourceReference: snapshot.sourceReference,
        productReleaseId: snapshot.productReleaseId,
        model: snapshot.productRelease.model,
        releaseVersion: snapshot.productRelease.releaseVersion,
        variant: snapshot.productRelease.variant,
        securityCaseId: snapshot.securityCaseId,
        securityCaseKey: snapshot.securityCase?.caseKey || null,
      })),
    };
  }

  async captureImpactedProductSnapshotForCase(
    companyCode: string,
    payload: {
      securityCaseId: string;
      linkedBomId: string;
      linkedBomKind: 'SBOM' | 'HBOM';
      sourceReference?: string;
      snapshotPayload?: Prisma.InputJsonValue;
    },
    prismaClient?: PrismaClient,
  ) {
    const prisma =
      prismaClient || (await this.prisma.getTenantClient(companyCode));
    const tenant = await prisma.tenant.findUnique({
      where: { companyCode },
    });

    if (!tenant) {
      return [];
    }

    const bomIdToken = String(payload.linkedBomId || '').trim();
    if (!bomIdToken) {
      return [];
    }

    const linkedDocument = await prisma.bomDocument.findFirst({
      where: {
        tenantId: tenant.id,
        documentKind: payload.linkedBomKind as never,
        OR: [
          { id: bomIdToken },
          { bomNumber: bomIdToken },
          { logicalBomKey: bomIdToken.toUpperCase() },
        ],
      },
      orderBy: [{ isCurrentVersion: 'desc' }, { uploadedAt: 'desc' }, { createdAt: 'desc' }],
    });

    if (!linkedDocument) {
      return [];
    }

    const activeLinks = await prisma.bomDocumentProductLink.findMany({
      where: {
        tenantId: tenant.id,
        bomDocumentId: linkedDocument.id,
        linkageStatus: 'ACTIVE',
      },
      select: {
        productReleaseId: true,
      },
    });

    if (activeLinks.length === 0) {
      return [];
    }

    const capturedAt = new Date();
    await prisma.bomFindingImpactSnapshot.createMany({
      data: activeLinks.map((link) => ({
        tenantId: tenant.id,
        bomDocumentId: linkedDocument.id,
        productReleaseId: link.productReleaseId,
        securityCaseId: payload.securityCaseId,
        snapshotType: 'CASE_INTAKE',
        sourceReference: this.normalizeOptional(payload.sourceReference),
        snapshotPayload: payload.snapshotPayload || undefined,
        capturedAt,
      })),
      skipDuplicates: true,
    });

    return activeLinks;
  }

  private async assertOwnedReferences(
    prisma: PrismaClient,
    tenantId: string,
    payload: {
      productReleaseId?: string;
      linkedProductReleaseIds?: string[];
      bomBaselineId?: string;
    },
  ) {
    const releaseIds = Array.from(
      new Set(
        [payload.productReleaseId, ...(payload.linkedProductReleaseIds || [])]
          .map((value) => String(value || '').trim())
          .filter(Boolean),
      ),
    );

    if (releaseIds.length > 0) {
      const ownedProducts = await prisma.productRelease.findMany({
        where: {
          tenantId,
          id: {
            in: releaseIds,
          },
        },
        select: {
          id: true,
        },
      });

      const ownedIds = new Set(ownedProducts.map((item) => item.id));
      const invalidId = releaseIds.find((id) => !ownedIds.has(id));
      if (invalidId) {
        throw new BadRequestException(
          `Product release ${invalidId} does not belong to the tenant.`,
        );
      }
    }

    if (payload.bomBaselineId) {
      const baseline = await prisma.bomBaseline.findFirst({
        where: {
          id: payload.bomBaselineId,
          tenantId,
        },
      });

      if (!baseline) {
        throw new BadRequestException(
          `BOM baseline ${payload.bomBaselineId} does not belong to the tenant.`,
        );
      }
    }
  }

  private normalizeBomKind(
    value: string | null | undefined,
  ): 'SBOM' | 'HBOM' | undefined {
    const normalized = String(value || '').trim().toUpperCase();
    if (normalized === 'SBOM' || normalized === 'HBOM') {
      return normalized;
    }

    return undefined;
  }

  private normalizeBomNumber(value: string | null | undefined) {
    const normalized = String(value || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^A-Za-z0-9._-]/g, '')
      .toUpperCase();
    return normalized || null;
  }

  private normalizeLogicalBomKey(value: string | null | undefined) {
    const normalized = String(value || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^A-Za-z0-9._-]/g, '')
      .toUpperCase();
    return normalized || null;
  }

  private normalizeVersionLabel(value: string | null | undefined) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private normalizeOptional(value: string | null | undefined) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private async syncDocumentProductLinks(
    prisma: PrismaClient,
    tenantId: string,
    bomDocumentId: string,
    legacyProductReleaseId?: string | null,
    linkedProductReleaseIds?: string[],
  ) {
    const allIds = Array.from(
      new Set(
        [legacyProductReleaseId || '', ...(linkedProductReleaseIds || [])]
          .map((value) => String(value || '').trim())
          .filter(Boolean),
      ),
    );

    if (allIds.length === 0) {
      return;
    }

    await prisma.bomDocumentProductLink.createMany({
      data: allIds.map((productReleaseId) => ({
        tenantId,
        bomDocumentId,
        productReleaseId,
        linkageStatus: 'ACTIVE',
        linkageSource: 'DOCUMENT_UPLOAD',
      })),
      skipDuplicates: true,
    });
  }

  private async appendDocumentVersionSnapshot(
    prisma: PrismaClient,
    tenantId: string,
    bomDocumentId: string,
  ) {
    const document = await prisma.bomDocument.findUnique({
      where: { id: bomDocumentId },
    });
    if (!document || document.tenantId !== tenantId) {
      return;
    }

    const existingLatest = await prisma.bomDocumentVersion.findFirst({
      where: {
        tenantId,
        bomDocumentId,
      },
      orderBy: {
        versionOrder: 'desc',
      },
    });

    const versionOrder = (existingLatest?.versionOrder || 0) + 1;
    const dedupeKey = [
      String(document.fileAssetId || ''),
      String(document.objectKey || ''),
      String(document.etag || ''),
      String(document.checksumSha256 || ''),
      String(document.uploadedAt?.toISOString() || ''),
      String(document.sizeBytes || ''),
    ].join('|');
    const latestKey = existingLatest
      ? [
          String(existingLatest.fileAssetId || ''),
          String(existingLatest.objectKey || ''),
          String(existingLatest.etag || ''),
          String(existingLatest.checksumSha256 || ''),
          String(existingLatest.uploadedAt?.toISOString() || ''),
          String(existingLatest.sizeBytes || ''),
        ].join('|')
      : null;

    if (latestKey && latestKey === dedupeKey) {
      return;
    }

    await prisma.bomDocumentVersion.create({
      data: {
        tenantId,
        bomDocumentId: document.id,
        versionOrder,
        versionLabel: document.versionLabel || null,
        storageProvider: document.storageProvider || null,
        fileAssetId: document.fileAssetId || null,
        uploadSessionId: document.uploadSessionId || null,
        bucketName: document.bucketName || null,
        objectKey: document.objectKey || null,
        fileName: document.fileName || null,
        originalFileName: document.originalFileName || null,
        mimeType: document.mimeType || null,
        contentType: document.contentType || null,
        documentFormat: document.documentFormat || null,
        sizeBytes: document.sizeBytes || null,
        checksumSha256: document.checksumSha256 || null,
        etag: document.etag || null,
        externalReference: document.externalReference || null,
        scannerStatus: document.scannerStatus || null,
        scannerSummary: document.scannerSummary || null,
        uploadedAt: document.uploadedAt || null,
      },
    });
  }

  private tryParseJson(
    rawText: string,
    document: {
      documentKind: string;
      mimeType?: string | null;
      contentType?: string | null;
      documentFormat?: string | null;
      originalFileName?: string | null;
    },
  ) {
    const contentType = String(
      document.mimeType || document.contentType || '',
    ).toLowerCase();
    const documentFormat = String(document.documentFormat || '').toLowerCase();
    const fileName = String(document.originalFileName || '').toLowerCase();
    const looksJson =
      contentType.includes('json') ||
      documentFormat.includes('cyclonedx') ||
      fileName.endsWith('.json') ||
      document.documentKind === 'SBOM';

    if (!looksJson) {
      return null;
    }

    try {
      return JSON.parse(rawText) as Record<string, unknown>;
    } catch (_) {
      return null;
    }
  }

  private validateDocumentInput(input: {
    checksumSha256?: string;
    contentType?: string | null;
    documentFormat?: string | null;
    documentKind: string;
    fileName?: string | null;
    rawJson?: Record<string, unknown>;
    rawText?: string | null;
    sizeBytes?: number;
    source: string;
  }) {
    this.assertDocumentSize(input.sizeBytes, input.source);
    this.assertSupportedMetadata(input);

    const checksum = this.normalizeChecksum(input.checksumSha256);
    if (input.rawJson) {
      const serialized = JSON.stringify(input.rawJson);
      this.assertInlineContentLimit(serialized, `${input.source} JSON body`);
      if (checksum && this.computeSha256(serialized) !== checksum) {
        throw new BadRequestException(
          `${input.source} checksumSha256 does not match the provided JSON body.`,
        );
      }
    }

    if (input.rawText) {
      this.assertInlineContentLimit(input.rawText, `${input.source} text body`);
      if (checksum && this.computeSha256(input.rawText) !== checksum) {
        throw new BadRequestException(
          `${input.source} checksumSha256 does not match the provided text body.`,
        );
      }
    }
  }

  private assertSupportedMetadata(input: {
    contentType?: string | null;
    documentFormat?: string | null;
    documentKind: string;
    fileName?: string | null;
    rawJson?: Record<string, unknown>;
    source: string;
  }) {
    const contentType = String(input.contentType || '')
      .trim()
      .toLowerCase();
    if (contentType && !SUPPORTED_BOM_MIME_TYPES.has(contentType)) {
      throw new BadRequestException(
        `${input.source} contentType must be a supported BOM media type.`,
      );
    }

    const documentFormat = String(input.documentFormat || '')
      .trim()
      .toLowerCase();
    if (documentFormat && !SUPPORTED_BOM_DOCUMENT_FORMATS.has(documentFormat)) {
      throw new BadRequestException(
        `${input.source} documentFormat must be one of the supported BOM formats.`,
      );
    }

    const fileName = String(input.fileName || '')
      .trim()
      .toLowerCase();
    const hasSupportedFileExtension = SUPPORTED_BOM_FILE_EXTENSIONS.some((suffix) =>
      fileName.endsWith(suffix),
    );

    if (fileName && !hasSupportedFileExtension) {
      throw new BadRequestException(
        `${input.source} filename must use a supported BOM file extension.`,
      );
    }

    if (!contentType && !documentFormat && !hasSupportedFileExtension && !input.rawJson) {
      throw new BadRequestException(
        `${input.source} must declare a supported mimeType, documentFormat, or filename extension.`,
      );
    }
  }

  private assertDocumentSize(sizeBytes: number | null | undefined, source: string) {
    if (typeof sizeBytes !== 'number' || !Number.isFinite(sizeBytes)) {
      return;
    }

    if (sizeBytes < 0) {
      throw new BadRequestException(`${source} sizeBytes must be zero or greater.`);
    }

    if (sizeBytes > this.maxDocumentSizeBytes) {
      throw new PayloadTooLargeException(
        `${source} exceeds the ${this.maxDocumentSizeBytes}-byte limit.`,
      );
    }
  }

  private assertInlineContentLimit(content: string, source: string) {
    const sizeBytes = Buffer.byteLength(content, 'utf8');
    this.assertDocumentSize(sizeBytes, source);
  }

  private normalizeChecksum(value: string | null | undefined) {
    const normalized = String(value || '').trim().toLowerCase();
    return normalized || null;
  }

  private computeSha256(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private readMaxBytes(value: string | undefined, fallback: number) {
    const parsed = Number(value || fallback);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return fallback;
    }

    return Math.floor(parsed);
  }
}
