import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  private normalizeRole(value: unknown): string {
    return String(value || '').trim().toLowerCase();
  }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const required = new Set(requiredRoles.map((role) => this.normalizeRole(role)));
    const candidateRoles = new Set<string>();
    candidateRoles.add(this.normalizeRole(user.accountType));
    candidateRoles.add(this.normalizeRole(user.displayRoleKey));
    candidateRoles.add(this.normalizeRole(user.role));

    if (Array.isArray(user.roles)) {
      for (const role of user.roles) {
        candidateRoles.add(this.normalizeRole(role));
      }
    }

    const hasRole = Array.from(candidateRoles).some((role) => required.has(role));
    
    if (!hasRole) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}