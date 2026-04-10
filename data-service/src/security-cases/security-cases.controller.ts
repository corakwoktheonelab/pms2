import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { CreateSecurityCaseDto } from './dto/create-security-case.dto';
import { ReclassifySecurityCaseDto } from './dto/reclassify-security-case.dto';
import { SetFixAvailabilityDto } from './dto/set-fix-availability.dto';
import { SecurityCasesService } from './security-cases.service';

@Controller('internal/v1/security-cases')
@UseGuards(InternalServiceGuard)
export class SecurityCasesController {
  constructor(private readonly securityCasesService: SecurityCasesService) {}

  @Get()
  async list(@Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.list(companyCode),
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
      data: await this.securityCasesService.findOne(id, companyCode),
    };
  }

  @Post()
  async create(@Body() payload: CreateSecurityCaseDto, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.create(companyCode, payload),
    };
  }

  @Patch(':id/fix-availability')
  async setFixAvailability(
    @Param('id') id: string,
    @Body() payload: SetFixAvailabilityDto,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.securityCasesService.setFixAvailability(
        id,
        companyCode,
        payload,
      ),
    };
  }

  @Patch(':id/reclassify')
  async reclassify(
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
      data: await this.securityCasesService.reclassify(
        id,
        companyCode,
        payload,
      ),
    };
  }
}
