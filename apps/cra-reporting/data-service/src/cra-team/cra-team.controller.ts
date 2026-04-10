import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { CraTeamService } from './cra-team.service';

@Controller('internal/v1/cra-team')
@UseGuards(InternalServiceGuard)
export class CraTeamController {
  constructor(private readonly craTeamService: CraTeamService) {}

  @Get('members')
  async listMembers(@Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.craTeamService.listMembers(companyCode),
    };
  }

  @Get('members/by-email/:email')
  async findMemberByEmail(@Param('email') email: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.craTeamService.findMemberByEmail(companyCode, email),
    };
  }
}
