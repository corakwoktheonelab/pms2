import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { ApproveReportArtifactDto } from './dto/approve-report-artifact.dto';
import { SubmitReportArtifactDto } from './dto/submit-report-artifact.dto';
import { ReportingService } from './reporting.service';

@Controller('internal/v1/report-artifacts')
@UseGuards(InternalServiceGuard)
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Get()
  async list(
    @Req() request: Request,
    @Query('caseId') caseId?: string,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.list(companyCode, caseId),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.findOne(companyCode, id),
    };
  }

  @Post(':id/submit')
  async submit(
    @Param('id') id: string,
    @Body() payload: SubmitReportArtifactDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.submit(companyCode, id, payload),
    };
  }

  @Post(':id/approve')
  async approve(
    @Param('id') id: string,
    @Body() payload: ApproveReportArtifactDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.reportingService.approve(companyCode, id, payload),
    };
  }

  @Get(':id/export')
  async export(
    @Param('id') id: string,
    @Query('format') format: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    const normalizedFormat = String(format || '').trim().toLowerCase();
    if (normalizedFormat !== 'json' && normalizedFormat !== 'docx') {
      throw new BadRequestException('format must be json or docx');
    }

    const exported = await this.reportingService.exportArtifact(
      companyCode,
      id,
      normalizedFormat,
    );

    response.setHeader('Content-Type', exported.contentType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${exported.fileName}"`,
    );
    response.send(exported.body);
  }
}
