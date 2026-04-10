import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ExchangeTicketDto } from './dto/exchange-ticket.dto';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { AdminGuard } from './guards/admin.guard';
import { ServiceSessionGuard } from './guards/service-session.guard';
import type { AuthenticatedRequest } from './interfaces/service-session.interface';
import { CraReportingService } from './cra-reporting.service';

@Controller()
export class CraReportingController {
  constructor(
    private readonly craReportingService: CraReportingService,
  ) {}

  @Get('health')
  getHealth() {
    return this.craReportingService.getHealth();
  }

  // ── Local Auth ─────────────────────────────────────────────

  @Post(['auth/login', 'api/auth/login'])
  @HttpCode(HttpStatus.OK)
  login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.craReportingService.localLogin(body.email, body.password, response);
  }

  @Post(['auth/logout', 'api/auth/logout'])
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response) {
    return this.craReportingService.localLogout(response);
  }

  // ── SSO Ticket Exchange ────────────────────────────────────

  @Post(['auth/exchange', 'api/auth/exchange'])
  @HttpCode(HttpStatus.OK)
  exchangeTicket(
    @Body() body: ExchangeTicketDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.craReportingService.exchangeTicket(body.ticket, response);
  }

  @Get(['session/context', 'api/session/context'])
  @UseGuards(ServiceSessionGuard)
  getSessionContext(@Req() request: AuthenticatedRequest) {
    return {
      success: true,
      data: this.craReportingService.buildSessionContext(request.user || {}),
    };
  }

  // ── User Management (Admin only) ──────────────────────────

  @Get(['admin/users', 'api/admin/users'])
  @UseGuards(ServiceSessionGuard, AdminGuard)
  listUsers() {
    return this.craReportingService.listUsers();
  }

  @Post(['admin/users', 'api/admin/users'])
  @UseGuards(ServiceSessionGuard, AdminGuard)
  createUser(@Body() body: CreateUserDto) {
    return this.craReportingService.createUser(body);
  }

  @Patch(['admin/users/:id', 'api/admin/users/:id'])
  @UseGuards(ServiceSessionGuard, AdminGuard)
  updateUser(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.craReportingService.updateUser(id, body);
  }

  @Delete(['admin/users/:id', 'api/admin/users/:id'])
  @UseGuards(ServiceSessionGuard, AdminGuard)
  deleteUser(@Param('id') id: string) {
    return this.craReportingService.deleteUser(id);
  }

  @Post(['admin/users/:id/activate', 'api/admin/users/:id/activate'])
  @UseGuards(ServiceSessionGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  activateUser(@Param('id') id: string) {
    return this.craReportingService.activateUser(id);
  }
}
