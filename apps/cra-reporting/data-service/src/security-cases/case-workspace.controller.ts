import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { ReportingService } from '../reporting/reporting.service';
import { ApproveReportArtifactDto } from '../reporting/dto/approve-report-artifact.dto';
import { GenerateLanePackageDto } from '../reporting/dto/generate-lane-package.dto';
import { SaveLaneDraftDto } from '../reporting/dto/save-lane-draft.dto';
import { SubmitReportArtifactDto } from '../reporting/dto/submit-report-artifact.dto';
import { CreateCaseIntakeDto } from './dto/create-case-intake.dto';
import { QualifyCasePathDto } from './dto/qualify-case-path.dto';
import { ReclassifySecurityCaseDto } from './dto/reclassify-security-case.dto';
import { SecurityCasesService } from './security-cases.service';

@Controller('internal/v1/cases')
@UseGuards(InternalServiceGuard)
export class CaseWorkspaceController {
  constructor(
    private readonly securityCasesService: SecurityCasesService,
    private readonly reportingService: ReportingService,
  ) {}

  @Get('queue')
  async listQueue(
    @Req() request: Request,
    @Query('pathType') pathType?: string,
    @Query('statusFilter') statusFilter?: string,
    @Query('owner') owner?: string,
    @Query('search') search?: string,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.listQueue(companyCode, {
        owner,
        pathType,
        search,
        statusFilter,
      }),
    };
  }

  @Get(':id/card')
  async getCaseCard(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.getCaseCard(id, companyCode),
    };
  }

  @Post()
  async createCase(@Body() payload: CreateCaseIntakeDto, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.createIntake(companyCode, payload),
    };
  }

  @Patch(':id/qualification')
  async qualifyCase(
    @Param('id') id: string,
    @Body() payload: QualifyCasePathDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.qualify(id, companyCode, payload),
    };
  }

  @Patch(':id/reclassify')
  async reclassifyCase(
    @Param('id') id: string,
    @Body() payload: ReclassifySecurityCaseDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.reclassify(id, companyCode, payload),
    };
  }

  @Get(':id/lanes/:laneType')
  async getLaneDetail(
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.getLaneDetail(companyCode, id, laneType),
    };
  }

  @Patch(':id/lanes/:laneType/draft')
  async saveLaneDraft(
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: SaveLaneDraftDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.saveLaneDraft(
        companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post(':id/lanes/:laneType/generate')
  async generateLanePackage(
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: GenerateLanePackageDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.generateLanePackage(
        companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post(':id/lanes/:laneType/approve')
  async approveLanePackage(
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: ApproveReportArtifactDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.approveLanePackage(
        companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }

  @Post(':id/lanes/:laneType/submit')
  async submitLanePackage(
    @Param('id') id: string,
    @Param('laneType') laneType: string,
    @Body() payload: SubmitReportArtifactDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.submitLanePackage(
        companyCode,
        id,
        laneType,
        payload,
      ),
    };
  }
}
