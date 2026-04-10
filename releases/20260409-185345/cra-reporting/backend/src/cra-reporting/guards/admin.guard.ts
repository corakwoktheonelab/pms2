import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../interfaces/service-session.interface';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const roles = Array.isArray(request.user?.roles) ? request.user.roles : [];

    if (
      request.user?.systemRole !== 'admin' &&
      request.user?.displayRoleKey !== 'admin' &&
      !roles.includes('admin')
    ) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
