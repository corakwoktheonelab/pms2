import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CraReportingService } from '../cra-reporting.service';
import type { AuthenticatedRequest } from '../interfaces/service-session.interface';

@Injectable()
export class ServiceSessionGuard implements CanActivate {
  constructor(private readonly craReportingService: CraReportingService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.craReportingService.extractSessionToken(request);

    if (!token) {
      throw new UnauthorizedException('Service session cookie is required');
    }

    request.token = token;
    request.user = this.craReportingService.verifySessionToken(token);
    return true;
  }
}
