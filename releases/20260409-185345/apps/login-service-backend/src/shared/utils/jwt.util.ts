/*
  JWT Utility Class
  Provides methods to sign, verify, and decode JWT tokens.
*/
import * as jwt from 'jsonwebtoken';

export class JwtUtil {
  private readonly secret = process.env.JWT_SECRET || 'default_secret';
  private readonly expiresIn: string | number = process.env.JWT_EXPIRES_IN || '1h';

  sign(payload: Record<string, any>): string {
    return jwt.sign(payload, this.secret as jwt.Secret, {
      expiresIn: this.expiresIn,
    } as jwt.SignOptions);
  }

  verify<T = any>(token: string): T {
    return jwt.verify(token, this.secret as jwt.Secret) as T;
  }

  decode<T = any>(token: string): T | null {
    return jwt.decode(token) as T | null;
  }
}
