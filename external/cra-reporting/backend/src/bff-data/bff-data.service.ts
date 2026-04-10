import { Injectable } from '@nestjs/common';
import { DataServiceClientService } from '../data-service-client/data-service-client.service';
import { SsoFileGatewayService } from '../sso-file-gateway/sso-file-gateway.service';
import { CreateCaseIntakeDto } from './dto/create-case-intake.dto';
import { CreateBomDocumentDto } from './dto/create-bom-document.dto';
import { CreateProductReleaseDto } from './dto/create-product-release.dto';
import { CreateSecurityCaseDto } from './dto/create-security-case.dto';
import { ApproveReportArtifactDto } from './dto/approve-report-artifact.dto';
import { GenerateLanePackageDto } from './dto/generate-lane-package.dto';
import { InitBomUploadDto } from './dto/init-bom-upload.dto';
import { QualifyCasePathDto } from './dto/qualify-case-path.dto';
import { ReclassifySecurityCaseDto } from './dto/reclassify-security-case.dto';
import { SaveLaneDraftDto } from './dto/save-lane-draft.dto';
import { SetFixAvailabilityDto } from './dto/set-fix-availability.dto';
import { SubmitReportArtifactDto } from './dto/submit-report-artifact.dto';

@Injectable()
export class BffDataService {
  constructor(
    private readonly dataServiceClient: DataServiceClientService,
    private readonly ssoFileGatewayService: SsoFileGatewayService,
  ) {}

  getDataServiceHealth() {
    return this.dataServiceClient.getHealth();
  }

  listProducts(companyCode: string) {
    return this.dataServiceClient.listProducts(companyCode);
  }

  getProduct(companyCode: string, id: string) {
    return this.dataServiceClient.getProduct(companyCode, id);
  }

  createProduct(companyCode: string, payload: CreateProductReleaseDto) {
    return this.dataServiceClient.createProduct(companyCode, payload);
  }

  listBomDocuments(companyCode: string, kind?: string) {
    return this.dataServiceClient.listBomDocuments(companyCode, kind);
  }

  listBomLibrary(
    companyCode: string,
    query?: {
      kind?: 'SBOM' | 'HBOM';
      search?: string;
      productReleaseId?: string;
    },
  ) {
    return this.dataServiceClient.listBomLibrary(companyCode, query);
  }

  createBomDocument(companyCode: string, payload: CreateBomDocumentDto) {
    return this.dataServiceClient.createBomDocument(companyCode, payload);
  }

  async initBomUpload(
    sessionToken: string,
    companyCode: string,
    payload: InitBomUploadDto,
  ) {
    const sharedUpload = await this.ssoFileGatewayService.initBomUpload(
      sessionToken,
      companyCode,
      payload,
    );

    const document = await this.dataServiceClient.registerExternalBomUpload(
      companyCode,
      {
        ...payload,
        storageProvider: 'SSO_FILE_GATEWAY',
        fileAssetId: sharedUpload.assetId,
        uploadSessionId: sharedUpload.uploadSessionId,
        serviceKey: sharedUpload.serviceKey,
        bucketName: sharedUpload.bucketName,
        objectKey: sharedUpload.objectKey,
      },
    );

    return {
      document,
      upload: {
        url: sharedUpload.uploadUrl,
        method: sharedUpload.method,
        bucketName: sharedUpload.bucketName,
        objectKey: sharedUpload.objectKey,
        assetId: sharedUpload.assetId,
        uploadSessionId: sharedUpload.uploadSessionId,
        serviceKey: sharedUpload.serviceKey,
        expiresAt: sharedUpload.expiresAt,
        expiresInSeconds: sharedUpload.expiresInSeconds,
        headers: sharedUpload.headers,
      },
    };
  }

  async completeBomUpload(
    sessionToken: string,
    companyCode: string,
    id: string,
  ) {
    const document = await this.dataServiceClient.getBomDocument(companyCode, id);

    if (
      String(document.storageProvider || '').toUpperCase() === 'SSO_FILE_GATEWAY' &&
      document.uploadSessionId
    ) {
      const asset = await this.ssoFileGatewayService.completeUpload(
        sessionToken,
        companyCode,
        document.uploadSessionId,
      );

      return this.dataServiceClient.completeExternalBomUpload(companyCode, id, {
        fileAssetId: asset.assetId,
        bucketName: asset.bucketName,
        objectKey: asset.objectKey,
        contentType: asset.contentType || undefined,
        checksumSha256: asset.checksumSha256 || undefined,
        sizeBytes: asset.actualSizeBytes || asset.declaredSizeBytes || undefined,
        uploadedAt: asset.completedAt || undefined,
      });
    }

    return this.dataServiceClient.completeBomUpload(companyCode, id);
  }

  listBomDocumentLinks(companyCode: string, id: string) {
    return this.dataServiceClient.listBomDocumentLinks(companyCode, id);
  }

  linkBomDocumentToProduct(
    companyCode: string,
    id: string,
    payload: {
      productReleaseId: string;
      linkedByUserId?: string;
      linkageRole?: string;
      linkageSource?: string;
      notes?: string;
    },
  ) {
    return this.dataServiceClient.linkBomDocumentToProduct(companyCode, id, payload);
  }

  unlinkBomDocumentFromProduct(
    companyCode: string,
    id: string,
    productReleaseId: string,
  ) {
    return this.dataServiceClient.unlinkBomDocumentFromProduct(
      companyCode,
      id,
      productReleaseId,
    );
  }

  listBomImpactedProducts(companyCode: string, id: string) {
    return this.dataServiceClient.listBomImpactedProducts(companyCode, id);
  }

  listSecurityCases(companyCode: string) {
    return this.dataServiceClient.listSecurityCases(companyCode);
  }

  getSecurityCase(companyCode: string, id: string) {
    return this.dataServiceClient.getSecurityCase(companyCode, id);
  }

  createSecurityCase(companyCode: string, payload: CreateSecurityCaseDto) {
    return this.dataServiceClient.createSecurityCase(companyCode, payload);
  }

  listCaseQueue(
    companyCode: string,
    query?: {
      owner?: string;
      pathType?: string;
      search?: string;
      statusFilter?: string;
    },
  ) {
    return this.dataServiceClient.listCaseQueue(companyCode, query);
  }

  getCaseCard(companyCode: string, id: string) {
    return this.dataServiceClient.getCaseCard(companyCode, id);
  }

  createCaseIntake(companyCode: string, payload: CreateCaseIntakeDto) {
    return this.dataServiceClient.createCaseIntake(companyCode, payload);
  }

  qualifyCasePath(
    companyCode: string,
    id: string,
    payload: QualifyCasePathDto,
  ) {
    return this.dataServiceClient.qualifyCasePath(companyCode, id, payload);
  }

  getLaneDetail(companyCode: string, id: string, laneType: string) {
    return this.dataServiceClient.getLaneDetail(companyCode, id, laneType);
  }

  saveLaneDraft(
    companyCode: string,
    id: string,
    laneType: string,
    payload: SaveLaneDraftDto,
  ) {
    return this.dataServiceClient.saveLaneDraft(companyCode, id, laneType, payload);
  }

  generateLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: GenerateLanePackageDto,
  ) {
    return this.dataServiceClient.generateLanePackage(
      companyCode,
      id,
      laneType,
      payload,
    );
  }

  approveLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: ApproveReportArtifactDto,
  ) {
    return this.dataServiceClient.approveLanePackage(
      companyCode,
      id,
      laneType,
      payload,
    );
  }

  submitLanePackage(
    companyCode: string,
    id: string,
    laneType: string,
    payload: SubmitReportArtifactDto,
  ) {
    return this.dataServiceClient.submitLanePackage(
      companyCode,
      id,
      laneType,
      payload,
    );
  }

  setSecurityCaseFixAvailability(
    companyCode: string,
    id: string,
    payload: SetFixAvailabilityDto,
  ) {
    return this.dataServiceClient.setSecurityCaseFixAvailability(
      companyCode,
      id,
      payload,
    );
  }

  reclassifySecurityCase(
    companyCode: string,
    id: string,
    payload: ReclassifySecurityCaseDto,
  ) {
    return this.dataServiceClient.reclassifySecurityCase(
      companyCode,
      id,
      payload,
    );
  }

  listReportArtifacts(companyCode: string, caseId?: string) {
    return this.dataServiceClient.listReportArtifacts(companyCode, caseId);
  }

  getReportArtifact(companyCode: string, id: string) {
    return this.dataServiceClient.getReportArtifact(companyCode, id);
  }

  approveReportArtifact(
    companyCode: string,
    id: string,
    payload: ApproveReportArtifactDto,
  ) {
    return this.dataServiceClient.approveReportArtifact(companyCode, id, payload);
  }

  submitReportArtifact(
    companyCode: string,
    id: string,
    payload: SubmitReportArtifactDto,
  ) {
    return this.dataServiceClient.submitReportArtifact(companyCode, id, payload);
  }

  exportReportArtifact(companyCode: string, id: string, format: 'json' | 'docx') {
    return this.dataServiceClient.exportReportArtifact(companyCode, id, format);
  }
}
