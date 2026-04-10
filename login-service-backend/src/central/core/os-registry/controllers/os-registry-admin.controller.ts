import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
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
import { UpsertOsServiceDto } from '../dto/upsert-os-service.dto';
import { OsRegistryService } from '../services/os-registry.service';

@ApiTags('OS Registry Admin')
@ApiBearerAuth('JWT')
@Controller('api/admin')
@UseGuards(JwtAuthGuard)
export class OsRegistryAdminController {
  constructor(private readonly osRegistryService: OsRegistryService) {}

  @Get('os-services')
  @ApiOperation({ summary: 'List active OS service registry entries' })
  @ApiOkResponse({ description: 'OS service registry list returned' })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN + central_admin' })
  async list(@Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    return {
      success: true,
      context: this.osRegistryService.getAdminContext(),
      items: await this.osRegistryService.listAdminServices(),
    };
  }

  @Post('os-services')
  @ApiOperation({ summary: 'Create or revive an OS service registry entry' })
  async create(@Body() body: UpsertOsServiceDto, @Req() req: any) {
    this.assertCentralAdmin(req.user || {});
    return {
      success: true,
      item: await this.osRegistryService.createAdminService(body || {}, req.user || {}),
    };
  }

  @Put('os-services/:appId')
  @ApiOperation({ summary: 'Update an OS service registry entry by appId' })
  async update(
    @Param('appId') appId: string,
    @Query('environmentCode') environmentCode: string | undefined,
    @Body() body: UpsertOsServiceDto,
    @Req() req: any,
  ) {
    this.assertCentralAdmin(req.user || {});
    return {
      success: true,
      item: await this.osRegistryService.updateAdminService(
        appId,
        {
          ...(body || {}),
          environmentCode,
        },
        req.user || {},
      ),
    };
  }

  @Delete('os-services/:appId')
  @ApiOperation({ summary: 'Soft-delete an OS service registry entry by appId' })
  async remove(
    @Param('appId') appId: string,
    @Query('environmentCode') environmentCode: string | undefined,
    @Req() req: any,
  ) {
    this.assertCentralAdmin(req.user || {});
    return this.osRegistryService.deleteAdminService(appId, environmentCode, req.user || {});
  }

  private assertCentralAdmin(user: Record<string, any>) {
    const companyCode = String(user?.companyCode || '').trim().toUpperCase();
    const accountType = String(user?.accountType || '').trim().toLowerCase();
    if (companyCode !== 'ADMIN' || accountType !== 'central_admin') {
      throw new ForbiddenException('ADMIN + central_admin required');
    }
  }
}
