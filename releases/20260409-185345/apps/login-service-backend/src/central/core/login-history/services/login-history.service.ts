import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

type LoginHistoryQuery = {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  loginEmail?: string;
  companyCode?: string;
  loginSuccess?: boolean;
};

@Injectable()
export class LoginHistoryService {
  constructor(private readonly prisma: CentralPrismaService) {}

  async findLoginHistory(query: LoginHistoryQuery = {}) {
    const page = Number.isFinite(query.page) && Number(query.page) > 0 ? Number(query.page) : 1;
    const limit =
      Number.isFinite(query.limit) && Number(query.limit) > 0
        ? Math.min(Number(query.limit), 500)
        : 100;
    const skip = (page - 1) * limit;

    const where: any = {};
    const and: any[] = [];

    if (query.startDate || query.endDate) {
      const loginAt: any = {};
      if (query.startDate) {
        const start = new Date(query.startDate);
        if (!Number.isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          loginAt.gte = start;
        }
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        if (!Number.isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          loginAt.lte = end;
        }
      }
      if (Object.keys(loginAt).length > 0) {
        and.push({ loginAt });
      }
    }

    if (typeof query.loginSuccess === 'boolean') {
      and.push({ success: query.loginSuccess });
    }

    const loginEmail = String(query.loginEmail ?? '').trim();
    if (loginEmail) {
      and.push({
        OR: [
          {
            login: {
              is: {
                email: { contains: loginEmail, mode: 'insensitive' },
              },
            },
          },
          {
            attemptedAccount: { contains: loginEmail, mode: 'insensitive' },
          },
        ],
      });
    }

    const companyCode = String(query.companyCode ?? '').trim().toUpperCase();
    if (companyCode) {
      and.push({
        OR: [
          {
            login: {
              is: {
                companyCode,
              },
            },
          },
          {
            attemptedCompanyCode: companyCode,
          },
        ],
      });
    }

    if (and.length > 0) {
      where.AND = and;
    }

    const [total, rows] = await Promise.all([
      this.prisma.centralLoginHistory.count({ where }),
      this.prisma.centralLoginHistory.findMany({
        where,
        include: {
          login: {
            select: {
              email: true,
              companyCode: true,
              accountType: true,
              mfaSkip: true,
              mfaMethod: true,
            },
          },
        },
        orderBy: { loginAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data = rows.map((row) => {
      const mfaStatus = !row.success
        ? 'PENDING_OR_EXPIRED'
        : row.login?.mfaSkip
          ? 'SKIPPED'
          : row.login?.mfaMethod
            ? 'VERIFIED'
            : 'NOT_TRIGGERED';

      return {
        id: row.id,
        loginAt: row.loginAt,
        loginSuccess: row.success,
        loginEmail: row.login?.email ?? row.attemptedAccount ?? null,
        companyCode: row.login?.companyCode ?? row.attemptedCompanyCode ?? null,
        accountType: row.login?.accountType ?? null,
        ipAddress: row.ipAddress ?? null,
        userAgent: row.userAgent ?? null,
        mfaStatus,
        failureReason: row.failureReason ?? null,
      };
    });

    const totalPages = total > 0 ? Math.ceil(total / limit) : 1;

    return {
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }
}
