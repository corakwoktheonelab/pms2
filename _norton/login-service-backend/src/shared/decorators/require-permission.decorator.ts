/* require-permission.decorator.ts */

import { SetMetadata } from '@nestjs/common';

/**
 * @RequirePermission decorator for RBAC enforcement
 * 
 * Usage:
 * @Controller('api/tenant/projects')
 * export class ProjectController {
 *   @Post()
 *   @RequirePermission('lims:project:write')
 *   async create(...) { ... }
 * 
 *   @Patch(':id')
 *   @RequirePermission('lims:project:update')
 *   async update(...) { ... }
 * }
 * 
 * The PermissionGuard will extract this metadata and verify
 * the user has the required permission in their JWT token.
 */
export const RequirePermission = (permission: string | string[]) => {
  const permissions = Array.isArray(permission) ? permission : [permission];
  return SetMetadata('permissions', permissions);
};

/**
 * Metadata key for permission requirements
 * Used by PermissionGuard to extract required permissions
 */
export const PERMISSIONS_KEY = 'permissions';
