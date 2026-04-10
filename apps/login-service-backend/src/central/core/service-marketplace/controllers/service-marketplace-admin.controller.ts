import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { CreateInstallationPlanDto } from '../dto/create-installation-plan.dto';
import { SyncServiceCatalogDto } from '../dto/sync-service-catalog.dto';
import { ServiceMarketplacePreflightService } from '../services/service-marketplace-preflight.service';
import { ServiceMarketplaceService } from '../services/service-marketplace.service';

@ApiTags('Service Marketplace Admin')
@ApiBearerAuth('JWT')
@Controller('api/admin/service-marketplace')
@UseGuards(JwtAuthGuard)
export class ServiceMarketplaceAdminController {
  constructor(
    private readonly serviceMarketplaceService: ServiceMarketplaceService,
    private readonly serviceMarketplacePreflightService: ServiceMarketplacePreflightService,
  ) {}

  @Get('catalog/releases')
  @ApiOperation({ summary: 'List synced marketplace releases from Gitea' })
  @ApiOkResponse({ description: 'Marketplace release catalog returned' })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN + central_admin' })
  async listCatalogReleases(@Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      items: await this.serviceMarketplaceService.listCatalogReleases(),
    };
  }

  @Post('catalog/sync')
  @ApiOperation({ summary: 'Sync Gitea releases into the marketplace catalog' })
  async syncCatalog(@Body() body: SyncServiceCatalogDto, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      report: await this.serviceMarketplaceService.syncCatalog(body || {}, req.user || {}),
    };
  }

  @Get('installations')
  @ApiOperation({ summary: 'List draft/installed marketplace records by environment' })
  async listInstallations(@Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      context: this.serviceMarketplaceService.getMarketplaceContext(),
      items: await this.serviceMarketplaceService.listInstallations(),
    };
  }

  @Get('installations/operations')
  @ApiOperation({ summary: 'List install/rollback operation records with progress and logs' })
  async listOperations(@Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      items: await this.serviceMarketplaceService.listOperations(),
    };
  }

  @Get('installations/:installationId/latest-operation')
  @ApiOperation({ summary: 'Get the latest detailed marketplace operation for one installation' })
  async getLatestOperation(@Param('installationId') installationId: string, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      item: await this.serviceMarketplaceService.getLatestOperationForInstallation(
        installationId,
      ),
    };
  }

  @Post('installations/plan')
  @ApiOperation({ summary: 'Create or update a draft installation plan from a catalog release' })
  async createInstallationPlan(@Body() body: CreateInstallationPlanDto, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      item: await this.serviceMarketplaceService.createInstallationPlan(body || {}, req.user || {}),
    };
  }

  @Post('installations/:installationId/apply')
  @ApiOperation({ summary: 'Build, run, and register a drafted marketplace installation' })
  async applyInstallation(
    @Param('installationId') installationId: string,
    @Body() body: Record<string, any>,
    @Req() req: any,
  ) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      item: await this.serviceMarketplaceService.applyInstallation(
        installationId,
        body || {},
        req.user || {},
      ),
    };
  }

  @Post('installations/:installationId/rollback-last')
  @ApiOperation({ summary: 'Rollback the latest rollback-ready marketplace operation for an installation' })
  async rollbackLastOperation(@Param('installationId') installationId: string, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      item: await this.serviceMarketplaceService.rollbackLatestOperation(installationId, req.user || {}),
    };
  }

  @Delete('installations/:installationId')
  @ApiOperation({ summary: 'Delete an installation record and remove its OS entry when present' })
  async deleteInstallation(@Param('installationId') installationId: string, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    await this.assertMarketplaceReady();
    return {
      success: true,
      item: await this.serviceMarketplaceService.deleteInstallation(installationId, req.user || {}),
    };
  }

  private assertCentralAdmin(user: Record<string, any>) {
    const companyCode = String(user?.companyCode || '').trim().toUpperCase();
    const accountType = String(user?.accountType || '').trim().toLowerCase();
    if (companyCode !== 'ADMIN' || accountType !== 'central_admin') {
      throw new ForbiddenException('ADMIN + central_admin required');
    }
  }

  private async assertMarketplaceReady() {
    await this.serviceMarketplacePreflightService.ensureReady();
  }
}
