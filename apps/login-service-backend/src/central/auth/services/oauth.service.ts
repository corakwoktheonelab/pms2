/*  
 * oauth.service.ts
 * - Service responsible for handling OAuth authentication flows. 
 * - It manages the construction of authorization URLs, exchange of authorization codes for tokens, retrieval of user information from OAuth providers, and linking of OAuth accounts to internal user accounts. 
 * - This service ensures secure handling of OAuth state and PKCE parameters, and integrates with the main AuthService to create sessions for authenticated users.
*/
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, createHash } from 'crypto';
import { URLSearchParams } from 'url';

import { RedisService } from '@/shared/redis/redis.service';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';
import { AuthService } from './auth.service';
import type { OAuthUserInfo } from '../interfaces/oauth-userinfo.interface';

type OAuthStateRecord = {
  provider: string;
  state: string;
  codeVerifier: string;
  nonce?: string;
  createdAt: string;
};

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly redisService: RedisService,
    private readonly prisma: CentralPrismaService,
    private readonly authService: AuthService,
  ) {}

  private get redis() {
    return this.redisService.getClient();
  }

  private getProviderConfig(provider: string) {
    const normalized = String(provider || '').trim().toLowerCase();

    if (normalized !== 'codex') {
      throw new BadRequestException(`Unsupported OAuth provider: ${provider}`);
    }

    const enabled = this.config.get<string>('OAUTH_CODEX_ENABLED') === 'true';
    if (!enabled) {
      throw new ForbiddenException('OAuth provider is disabled');
    }

    const clientId = this.config.get<string>('OAUTH_CODEX_CLIENT_ID');
    const clientSecret = this.config.get<string>('OAUTH_CODEX_CLIENT_SECRET');
    const authUrl = this.config.get<string>('OAUTH_CODEX_AUTH_URL');
    const tokenUrl = this.config.get<string>('OAUTH_CODEX_TOKEN_URL');
    const userInfoUrl = this.config.get<string>('OAUTH_CODEX_USERINFO_URL');
    const redirectUri = this.config.get<string>('OAUTH_CODEX_REDIRECT_URI');
    const scopes =
      this.config.get<string>('OAUTH_CODEX_SCOPES') || 'openid profile email offline_access';

    if (!clientId || !clientSecret || !authUrl || !tokenUrl || !userInfoUrl || !redirectUri) {
      throw new Error('OAuth provider config is incomplete');
    }

    return {
      provider: normalized,
      clientId,
      clientSecret,
      authUrl,
      tokenUrl,
      userInfoUrl,
      redirectUri,
      scopes,
    };
  }

  private base64Url(input: Buffer | string): string {
    const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
    return buffer
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  private generateState(): string {
    return this.base64Url(randomBytes(32));
  }

  private generateCodeVerifier(): string {
    return this.base64Url(randomBytes(64));
  }

  private generateCodeChallenge(verifier: string): string {
    return this.base64Url(createHash('sha256').update(verifier).digest());
  }

  private async saveState(record: OAuthStateRecord): Promise<void> {
    const key = `oauth:state:${record.provider}:${record.state}`;
    await this.redis.set(key, JSON.stringify(record), 'EX', 600);
  }

  private async consumeState(provider: string, state: string): Promise<OAuthStateRecord | null> {
    const key = `oauth:state:${provider}:${state}`;
    const raw = await this.redis.get(key);
    if (!raw) return null;
    await this.redis.del(key);
    return JSON.parse(raw) as OAuthStateRecord;
  }

  async buildAuthorizationUrl(provider: string): Promise<string> {
    const cfg = this.getProviderConfig(provider);
    const state = this.generateState();
    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.generateCodeChallenge(codeVerifier);

    await this.saveState({
      provider: cfg.provider,
      state,
      codeVerifier,
      createdAt: new Date().toISOString(),
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      scope: cfg.scopes,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return `${cfg.authUrl}?${params.toString()}`;
  }

  private async exchangeCodeForToken(input: {
    provider: string;
    code: string;
    codeVerifier: string;
  }) {
    const cfg = this.getProviderConfig(input.provider);

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: input.code,
      redirect_uri: cfg.redirectUri,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code_verifier: input.codeVerifier,
    });

    const response = await fetch(cfg.tokenUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const text = await response.text();
      this.logger.warn(`OAuth token exchange failed: ${response.status} ${text}`);
      throw new UnauthorizedException('OAuth token exchange failed');
    }

    return response.json() as Promise<{
      access_token: string;
      token_type?: string;
      refresh_token?: string;
      expires_in?: number;
      id_token?: string;
    }>;
  }

  private async fetchUserInfo(provider: string, accessToken: string): Promise<OAuthUserInfo> {
    const cfg = this.getProviderConfig(provider);

    const response = await fetch(cfg.userInfoUrl, {
      method: 'GET',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const text = await response.text();
      this.logger.warn(`OAuth userinfo failed: ${response.status} ${text}`);
      throw new UnauthorizedException('OAuth user info fetch failed');
    }

    return response.json() as Promise<OAuthUserInfo>;
  }

  private async resolveInternalLoginByEmail(email: string) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      throw new UnauthorizedException('OAuth account email is missing');
    }

    const login = await this.prisma.login.findFirst({
      where: {
        email: normalizedEmail,
        status: 'active',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!login) {
      throw new ForbiddenException('No internal account is linked to this OAuth email');
    }

    return login;
  }

  async handleCallback(provider: string, code: string, state: string) {
    if (!code || !state) {
      throw new BadRequestException('Missing code or state');
    }

    const stateRecord = await this.consumeState(provider, state);
    if (!stateRecord) {
      throw new UnauthorizedException('State mismatch or expired OAuth session');
    }

    const tokenResult = await this.exchangeCodeForToken({
      provider,
      code,
      codeVerifier: stateRecord.codeVerifier,
    });

    const userInfo = await this.fetchUserInfo(provider, tokenResult.access_token);
    const email = String(userInfo.email || '').trim().toLowerCase();

    if (!email) {
      throw new UnauthorizedException('OAuth provider did not return an email');
    }

    const login = await this.resolveInternalLoginByEmail(email);

    if (login.accountType !== 'central_admin') {
      await this.authService['validateTenantAccess'](login.companyCode);
    }

    await this.prisma.login.update({
      where: { id: login.id },
      data: { lastLoginAt: new Date() },
    });

    const artifacts = await this.authService['createSessionArtifacts'](login, 'oauth', provider);

    return {
      provider,
      login,
      userInfo,
      token: artifacts.token,
      ticket: artifacts.ticket,
    };
  }
}