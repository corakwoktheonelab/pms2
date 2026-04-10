/* permission.guard.ts */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PERMISSIONS_KEY } from '../decorators/require-permission.decorator';

interface AuthRequest extends Request {
  user?: {
    id: string;
    centralUserId?: string;
    tenantCode?: string;
    companyCode?: string;
    personalId?: string;
    permissions?: string[];
    jti?: string;
    tenantInfo?: any;
  };
}

/**
 * PermissionGuard enforces RBAC (Role-Based Access Control)
 * 
 * Usage:
 * @Controller('api/tenant/projects')
 * @UseGuards(JwtAuthGuard, TenantIsolationGuard, PermissionGuard)
 * export class ProjectController { ... }
 * 
 * Or per-endpoint:
 * @Post()
 * @UseGuards(PermissionGuard)
 * @RequirePermission('lims:project:write')
 * async create() { ... }
 * 
 * Permission format: 'scope:entity:action'
 * Examples:
 * - 'lims:project:write'     (create/update/delete projects)
 * - 'lims:project:read'      (read-only)
 * - 'lims:prf:submit'        (submit PRF for approval)
 * - 'lims:admin:*'           (admin all LIMS)
 * 
 * JWT payload includes: permissions: ['lims:project:write', 'lims:prf:read', ...]
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Extract required permissions from decorator metadata
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no permissions required, allow access
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const userPermissions = request.user?.permissions || [];

    if (!userPermissions || userPermissions.length === 0) {
      throw new ForbiddenException(
        'User has no permissions assigned. Access denied.',
      );
    }

    // Check if user has any of the required permissions
    const hasPermission = requiredPermissions.some(required =>
      this.hasPermission(userPermissions, required),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `User does not have required permission. Expected: [${requiredPermissions.join(
          ', ',
        )}], Got: [${userPermissions.join(', ')}]`,
      );
    }

    return true;
  }

  /**
   * Check if user has a specific permission
   * Supports wildcard matching: 'lims:admin:*' matches 'lims:admin:anything'
   */
  private hasPermission(userPermissions: string[], required: string): boolean {
    // Exact match
    if (userPermissions.includes(required)) {
      return true;
    }

    // Wildcard match: user has 'lims:admin:*' → matches 'lims:admin:XXX'
    for (const userPerm of userPermissions) {
      if (userPerm.endsWith('*')) {
        const prefix = userPerm.slice(0, -1); // Remove trailing *
        if (required.startsWith(prefix)) {
          return true;
        }
      }
    }

    // Reverse wildcard: user has 'lims:*' → matches 'lims:XXX:YYY'
    // (less common but useful for broad admin roles)
    for (const userPerm of userPermissions) {
      if (userPerm === 'lims:*' && required.startsWith('lims:')) {
        return true;
      }
      if (userPerm === '*') {
        return true; // Super admin
      }
    }

    return false;
  }
}
