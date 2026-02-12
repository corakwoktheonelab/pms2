import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

@Injectable()
export class LoginHistoryService {
  constructor(private readonly prisma: CentralPrismaService) {}

  async findLoginHistory(query?: any) {
    // parse pagination and filters from query
    const page = parseInt(query?.page || '1', 10) || 1;
    const limit = Math.min(parseInt(query?.limit || '50', 10) || 50, 1000);
    const startDate = query?.startDate ? new Date(query.startDate) : null;
    const endDate = query?.endDate ? new Date(query.endDate) : null;
    const loginEmail = query?.loginEmail ? String(query.loginEmail).toLowerCase() : null;
    const companyCode = query?.companyCode ? String(query.companyCode) : null;
    const loginSuccess = query?.loginSuccess !== undefined && query?.loginSuccess !== null
      ? (String(query.loginSuccess) === '1' || String(query.loginSuccess).toLowerCase() === 'true')
      : null;

    // Fetch a reasonable window from the DB view then filter/paginate in-memory.
    // This avoids complex dynamic SQL and is acceptable for moderate datasets.
    const rawData = (await this.prisma.$queryRawUnsafe(
      `SELECT * FROM central_login_history_view ORDER BY login_at DESC LIMIT 10000`
    )) as Array<any>;

    // Transform snake_case keys to camelCase for frontend compatibility
    const mapped = rawData.map((record: any) => ({
      loginHistoryId: record.login_history_id,
      loginAt: record.login_at,
      loginSuccess: record.login_success,
      loginResult: record.login_result,
      failureReason: record.failure_reason,
      ipAddress: record.ip_address,
      userAgent: record.user_agent,
      loginId: record.login_id,
      companyCode: record.company_code,
      accountType: record.account_type,
      loginEmail: record.login_email,
      loginStatus: record.login_status,
      mfaMethod: record.mfa_method,
      mfaSkip: record.mfa_skip,
      mfaSkipReason: record.mfa_skip_reason,
      mfaTokenUsed: record.mfa_token_used,
      mfaTokenExpiresAt: record.mfa_token_expires_at,
      mfaStatus: record.mfa_status,
      centralUserId: record.central_user_id,
      centralUsername: record.central_username,
      centralDisplayName: record.central_display_name,
      centralUserRole: record.central_user_role,
      centralUserStatus: record.central_user_status,
      recordCreatedAt: record.record_created_at,
    }));
    // apply filters
    const filtered = mapped.filter((row) => {
      if (startDate && new Date(row.loginAt) < startDate) return false;
      if (endDate && new Date(row.loginAt) > endDate) return false;
      if (loginEmail && String(row.loginEmail || '').toLowerCase().indexOf(loginEmail) === -1) return false;
      if (companyCode && String(row.companyCode) !== companyCode) return false;
      if (loginSuccess !== null && Boolean(row.loginSuccess) !== loginSuccess) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const paged = filtered.slice(offset, offset + limit);

    return {
      data: paged,
      total,
      pagination: {
        page,
        limit,
        totalPages,
      },
    };
  }
}