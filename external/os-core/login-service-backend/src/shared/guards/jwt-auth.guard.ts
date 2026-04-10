/* jwt-auth.guard.ts */

import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    // Extract JWT from Authorization header
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException('Missing authorization header');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedException('Invalid authorization header format');
    }

    const token = parts[1];

    try {
      // ⚠️ In production, validate JWT signature here (e.g., with jsonwebtoken library)
      // For now, we verify it's a non-empty JWT-like token
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        throw new UnauthorizedException('Invalid token format');
      }

      // Decode JWT payload (Base64 decode)
      const payload = JSON.parse(
        Buffer.from(tokenParts[1], 'base64').toString('utf-8')
      );

      // Attach decoded user info to request
      request['user'] = {
        id: payload.sub || payload.id,
        centralUserId: payload.sub || payload.id,
        tenantCode: payload.tenantCode,
        companyCode: payload.companyCode,
        personalId: payload.personalId,
        permissions: payload.permissions || [],
      };

      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid or malformed token');
    }
  }
}
