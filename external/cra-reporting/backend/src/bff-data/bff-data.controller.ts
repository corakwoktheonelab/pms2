import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { readRequestedCompanyCode } from '../cra-reporting/request-context';
import { ServiceSessionGuard } from '../cra-reporting/guards/service-session.guard';
import type { AuthenticatedRequest } from '../cra-reporting/interfaces/service-session.interface';
import { CraTeamRoleService } from '../cra-reporting/cra-team-role.service';
import { TenantAccessService } from '../cra-reporting/tenant-access.service';
import { BffDataService } from './bff-data.service';
import { CreateCaseIntakeDto } from './dto/create-case-intake.dto';
import { CreateBomDocumentDto } from './dto/create-bom-document.dto';
import { LinkBomDocumentProductDto } from './dto/link-bom-document-product.dto';
import { CreateProductReleaseDto } from './dto/create-product-release.dto';
import { CreateSecurityCaseDto } from './dto/create-security-case.dto';
import { ApproveReportArtifactDto } from './dto/approve-report-artifact.dto';
import { GenerateLanePackageDto } from './dto/generate-lane-package.dto';
import { InitBomUploadDto } from './dto/init-bom-upload.dto';
import { ListBomLibraryDto } from './dto/list-bom-library.dto';
import { QualifyCasePathDto } from './dto/qualify-case-path.dto';
import { ReclassifySecurityCaseDto } from './dto/reclassify-security-case.dto';
import { SaveLaneDraftDto } from './dto/save-lane-draft.dto';
import { SetFixAvailabilityDto } from './dto/set-fix-availability.dto';
import { SubmitReportArtifactDto } from './dto/submit-report-artifact.dto';

@Controller()
export class BffDataController {
  constructor(
    private readonly bffDataService: BffDataService,
    private readonly tenantAccessService: TenantAccessService,
    private readonly craTeamRoleService: CraTeamRoleService,
  ) {}

  @Get('api/data-service/health')
  getDataServiceHealth() {
    return this.bffDataService.getDataServiceHealth();
  }

  @Get('api/products')
  @UseGuards(ServiceSessionGuard)
  async listProducts(@Req() request: AuthenticatedRequest) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listProducts(companyCode),
    };
  }

  @Get('api/products/:id')
  @UseGuards(ServiceSessionGuard)
  async getProduct(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.getProduct(companyCode, id),
    };
  }

  @Post('api/products')
  @UseGuards(ServiceSessionGuard)
  async createProduct(
    @Req() request: AuthenticatedRequest,
    @Body() payload: CreateProductReleaseDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    if (resolved.member?.craRole !== 'PRODUCT_LINE_MANAGER') {
      throw new ForbiddenException(
        'Only Product Line Managers can create products in CRA Reporting.',
      );
    }

    return {
      success: true,
      data: await this.bffDataService.createProduct(
        resolved.companyCode,
        payload,
      ),
    };
  }

  @Get('api/bom/documents')
  @UseGuards(ServiceSessionGuard)
  async listBomDocuments(
    @Req() request: AuthenticatedRequest,
    @Query('kind') kind?: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listBomDocuments(companyCode, kind),
    };
  }

  @Get('api/bom/library')
  @UseGuards(ServiceSessionGuard)
  async listBomLibrary(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListBomLibraryDto,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listBomLibrary(companyCode, query),
    };
  }

  @Post('api/bom/documents')
  @UseGuards(ServiceSessionGuard)
  async createBomDocument(
    @Req() request: AuthenticatedRequest,
    @Body() payload: CreateBomDocumentDto,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.createBomDocument(companyCode, payload),
    };
  }

  @Post('api/bom/documents/init-upload')
  @UseGuards(ServiceSessionGuard)
  async initBomUpload(
    @Req() request: AuthenticatedRequest,
    @Body() payload: InitBomUploadDto,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.initBomUpload(
        String(request.token || ''),
        companyCode,
        payload,
      ),
    };
  }

  @Post('api/bom/documents/:id/complete-upload')
  @UseGuards(ServiceSessionGuard)
  async completeBomUpload(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.completeBomUpload(
        String(request.token || ''),
        companyCode,
        id,
      ),
    };
  }

  @Get('api/bom/documents/:id/links')
  @UseGuards(ServiceSessionGuard)
  async listBomDocumentLinks(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listBomDocumentLinks(companyCode, id),
    };
  }

  @Post('api/bom/documents/:id/links')
  @UseGuards(ServiceSessionGuard)
  async linkBomDocumentToProduct(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: LinkBomDocumentProductDto,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.linkBomDocumentToProduct(
        companyCode,
        id,
        payload,
      ),
    };
  }

  @Post('api/bom/documents/:id/links/:productReleaseId/unlink')
  @UseGuards(ServiceSessionGuard)
  async unlinkBomDocumentFromProduct(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('productReleaseId') productReleaseId: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.unlinkBomDocumentFromProduct(
        companyCode,
        id,
        productReleaseId,
      ),
    };
  }

  @Get('api/bom/documents/:id/impacted-products')
  @UseGuards(ServiceSessionGuard)
  async listBomImpactedProducts(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listBomImpactedProducts(companyCode, id),
    };
  }

  @Get('api/cases/queue')
  @UseGuards(ServiceSessionGuard)
  async listCaseQueue(
    @Req() request: AuthenticatedRequest,
    @Query('pathType') pathType?: string,
    @Query('statusFilter') statusFilter?: string,
    @Query('owner') owner?: string,
    @Query('search') search?: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listCaseQueue(companyCode, {
        owner,
        pathType,
        search,
        statusFilter,
      }),
    };
  }

  @Get('api/cases/:id/card')
  @UseGuards(ServiceSessionGuard)
  async getCaseCard(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.getCaseCard(companyCode, id),
    };
  }

  @Post('api/cases')
  @UseGuards(ServiceSessionGuard)
  async createCaseIntake(
    @Req() request: AuthenticatedRequest,
    @Body() payload: CreateCaseIntakeDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER'],
      'Only PSIRT Managers can create CRA intake cases.',
    );

    return {
      success: true,
      data: await this.bffDataService.createCaseIntake(
        resolved.companyCode,
        payload,
      ),
    };
  }

  @Patch('api/cases/:id/qualification')
  @UseGuards(ServiceSessionGuard)
  async qualifyCasePath(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: QualifyCasePathDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER'],
      'Only PSIRT Managers can qualify CRA case paths.',
    );

    return {
      success: true,
      data: await this.bffDataService.qualifyCasePath(
        resolved.companyCode,
        id,
        payload,
      ),
    };
  }

  @Get('api/cases/:id/lanes/:laneType')
  @UseGuards(ServiceSessionGuard)
  async getLaneDetail(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('laneType') laneType: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.getLaneDetail(companyCode, id, laneType),
    };
  }

  @Patch('api/cases/:id/lanes/:laneType/draft')
  @UseGuards(ServiceSessionGuard)
  async saveLaneDraft(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: SaveLaneDraftDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PRODUCT_LINE_MANAGER', 'PSIRT_MANAGER', 'COMPLIANCE_MANAGER'],
      'Only tenant CRA team members can update case lane drafts.',
    );

    return {
      success: true,
      data: await this.bffDataService.saveLaneDraft(
        resolved.companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post('api/cases/:id/lanes/:laneType/generate')
  @UseGuards(ServiceSessionGuard)
  async generateLanePackage(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: GenerateLanePackageDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PRODUCT_LINE_MANAGER', 'PSIRT_MANAGER', 'COMPLIANCE_MANAGER'],
      'Only tenant CRA team members can generate lane packages.',
    );

    return {
      success: true,
      data: await this.bffDataService.generateLanePackage(
        resolved.companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post('api/cases/:id/lanes/:laneType/approve')
  @UseGuards(ServiceSessionGuard)
  async approveLanePackage(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: ApproveReportArtifactDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertLaneActionRole(
      resolved.member?.craRole,
      laneType,
      'approve',
    );

    return {
      success: true,
      data: await this.bffDataService.approveLanePackage(
        resolved.companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post('api/cases/:id/lanes/:laneType/submit')
  @UseGuards(ServiceSessionGuard)
  async submitLanePackage(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: SubmitReportArtifactDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertLaneActionRole(
      resolved.member?.craRole,
      laneType,
      'submit',
    );

    return {
      success: true,
      data: await this.bffDataService.submitLanePackage(
        resolved.companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Get('api/security-cases')
  @UseGuards(ServiceSessionGuard)
  async listSecurityCases(@Req() request: AuthenticatedRequest) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listSecurityCases(companyCode),
    };
  }

  @Get('api/security-cases/:id')
  @UseGuards(ServiceSessionGuard)
  async getSecurityCase(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.getSecurityCase(companyCode, id),
    };
  }

  @Post('api/security-cases')
  @UseGuards(ServiceSessionGuard)
  async createSecurityCase(
    @Req() request: AuthenticatedRequest,
    @Body() payload: CreateSecurityCaseDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER'],
      'Only PSIRT Managers can create CRA cases.',
    );

    return {
      success: true,
      data: await this.bffDataService.createSecurityCase(
        resolved.companyCode,
        payload,
      ),
    };
  }

  @Patch('api/security-cases/:id/fix-availability')
  @UseGuards(ServiceSessionGuard)
  async setSecurityCaseFixAvailability(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: SetFixAvailabilityDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PRODUCT_LINE_MANAGER', 'PSIRT_MANAGER'],
      'Only Product Line Managers or PSIRT Managers can set final-fix availability.',
    );

    return {
      success: true,
      data: await this.bffDataService.setSecurityCaseFixAvailability(
        resolved.companyCode,
        id,
        payload,
      ),
    };
  }

  @Patch('api/security-cases/:id/reclassify')
  @UseGuards(ServiceSessionGuard)
  async reclassifySecurityCase(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: ReclassifySecurityCaseDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER'],
      'Only PSIRT Managers can reclassify CRA cases.',
    );

    return {
      success: true,
      data: await this.bffDataService.reclassifySecurityCase(
        resolved.companyCode,
        id,
        payload,
      ),
    };
  }

  @Get('api/report-artifacts')
  @UseGuards(ServiceSessionGuard)
  async listReportArtifacts(
    @Req() request: AuthenticatedRequest,
    @Query('caseId') caseId?: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.listReportArtifacts(companyCode, caseId),
    };
  }

  @Get('api/report-artifacts/:id')
  @UseGuards(ServiceSessionGuard)
  async getReportArtifact(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return {
      success: true,
      data: await this.bffDataService.getReportArtifact(companyCode, id),
    };
  }

  @Post('api/report-artifacts/:id/submit')
  @UseGuards(ServiceSessionGuard)
  async submitReportArtifact(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: SubmitReportArtifactDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER', 'COMPLIANCE_MANAGER'],
      'Only PSIRT Managers or Compliance Managers can submit CRA reports.',
    );

    return {
      success: true,
      data: await this.bffDataService.submitReportArtifact(
        resolved.companyCode,
        id,
        payload,
      ),
    };
  }

  @Post('api/report-artifacts/:id/approve')
  @UseGuards(ServiceSessionGuard)
  async approveReportArtifact(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() payload: ApproveReportArtifactDto,
  ) {
    const resolved = await this.craTeamRoleService.resolveMember(
      request.user || {},
      readRequestedCompanyCode(request),
    );

    this.assertCraRole(
      resolved.member?.craRole,
      ['PSIRT_MANAGER'],
      'Only PSIRT Managers can review and approve CRA report packages.',
    );

    return {
      success: true,
      data: await this.bffDataService.approveReportArtifact(
        resolved.companyCode,
        id,
        payload,
      ),
    };
  }

  @Get('api/report-artifacts/:id/export')
  @UseGuards(ServiceSessionGuard)
  async exportReportArtifact(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Query('format') format: string | undefined,
    @Res() response: Response,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );
    const normalizedFormat = String(format || '').trim().toLowerCase();
    if (normalizedFormat !== 'json' && normalizedFormat !== 'docx') {
      throw new ForbiddenException('format must be json or docx');
    }

    const exported = await this.bffDataService.exportReportArtifact(
      companyCode,
      id,
      normalizedFormat,
    );

    response.setHeader('Content-Type', exported.contentType);
    if (exported.disposition) {
      response.setHeader('Content-Disposition', exported.disposition);
    }
    response.send(exported.body);
  }

  @Get('api/packages/:id/export')
  @UseGuards(ServiceSessionGuard)
  async exportPackage(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Query('format') format: string | undefined,
    @Res() response: Response,
  ) {
    return this.exportReportArtifact(request, id, format, response);
  }

  private assertCraRole(
    currentRole: string | undefined,
    allowedRoles: string[],
    message: string,
  ) {
    if (!currentRole || !allowedRoles.includes(currentRole)) {
      throw new ForbiddenException(message);
    }
  }

  private assertLaneActionRole(
    currentRole: string | undefined,
    laneType: string,
    action: 'approve' | 'submit',
  ) {
    const normalizedLane = String(laneType || '').trim().toUpperCase();
    if (normalizedLane === 'USER_NOTICE') {
      this.assertCraRole(
        currentRole,
        ['PRODUCT_LINE_MANAGER', 'PSIRT_MANAGER', 'COMPLIANCE_MANAGER'],
        `Only tenant CRA team members can ${action} affected-user notice packages.`,
      );
      return;
    }

    if (action === 'approve') {
      this.assertCraRole(
        currentRole,
        ['PSIRT_MANAGER'],
        'Only PSIRT Managers can approve statutory CRA packages.',
      );
      return;
    }

    this.assertCraRole(
      currentRole,
      ['PSIRT_MANAGER', 'COMPLIANCE_MANAGER'],
      'Only PSIRT Managers or Compliance Managers can submit statutory CRA packages.',
    );
  }
}
