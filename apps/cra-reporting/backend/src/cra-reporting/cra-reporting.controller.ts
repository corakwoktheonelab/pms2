import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CraTeamRoleService } from './cra-team-role.service';
import { ExchangeTicketDto } from './dto/exchange-ticket.dto';
import { ServiceSessionGuard } from './guards/service-session.guard';
import type { AuthenticatedRequest } from './interfaces/service-session.interface';
import { readRequestedCompanyCode } from './request-context';
import { CraReportingService } from './cra-reporting.service';
import { TenantAccessService } from './tenant-access.service';

@Controller()
export class CraReportingController {
  constructor(
    private readonly craReportingService: CraReportingService,
    private readonly tenantAccessService: TenantAccessService,
    private readonly craTeamRoleService: CraTeamRoleService,
  ) {}

  @Get('health')
  getHealth() {
    return this.craReportingService.getHealth();
  }

  @Post('api/auth/exchange')
  @HttpCode(HttpStatus.OK)
  exchangeTicket(
    @Body() body: ExchangeTicketDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.craReportingService.exchangeTicket(body.ticket, response);
  }

  @Post('api/auth/logout')
  @HttpCode(HttpStatus.OK)
  clearSession(@Res({ passthrough: true }) response: Response) {
    return this.craReportingService.clearServiceSession(response);
  }

  @Get('api/session/context')
  @UseGuards(ServiceSessionGuard)
  async getSessionContext(@Req() request: AuthenticatedRequest) {
    const tenantAccess = await this.tenantAccessService.describeSessionAccess(
      request.user || {},
      readRequestedCompanyCode(request),
    );
    const baseContext = this.craReportingService.buildSessionContext(
      request.user || {},
    );
    const member =
      tenantAccess.effectiveCompanyCode && request.user?.email
        ? await this.craTeamRoleService
            .resolveMember(
              request.user || {},
              readRequestedCompanyCode(request),
            )
            .then((resolved) => resolved.member)
        : null;
    const craTeamMembers = tenantAccess.effectiveCompanyCode
      ? await this.craTeamRoleService
          .listMembers(request.user || {}, readRequestedCompanyCode(request))
          .then((resolved) => resolved.members)
      : [];

    return {
      success: true,
      data: {
        ...baseContext,
        role: this.craTeamRoleService.overrideRoleContext(
          baseContext.role,
          member,
        ),
        tenantAccess,
        craTeamMembers,
      },
    };
  }
}
