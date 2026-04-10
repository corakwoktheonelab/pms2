"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoginHistoryService = void 0;
const common_1 = require("@nestjs/common");
const central_prisma_service_1 = require("../../../../lib/prisma/central.prisma.service");
let LoginHistoryService = class LoginHistoryService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findLoginHistory(page = 1, limit = 50) {
        const skip = (Math.max(1, page) - 1) * limit;
        const take = Math.min(Math.max(1, limit), 200);
        const [rows, total] = await Promise.all([
            this.prisma.$queryRawUnsafe(
                `SELECT h.id, h.login_id, l.email, h.ip_address AS "ipAddress",
                        h.user_agent AS "userAgent", h.login_at AS "loginAt",
                        h.success, h.failure_reason AS "failureReason",
                        CASE WHEN h.success THEN 'success' ELSE 'failed' END AS status
                 FROM central_login_history h
                 LEFT JOIN login l ON l.id = h.login_id
                 ORDER BY h.login_at DESC
                 LIMIT $1 OFFSET $2`,
                take, skip
            ),
            this.prisma.$queryRawUnsafe(
                `SELECT count(*)::int AS total FROM central_login_history`
            ),
        ]);
        return {
            data: rows,
            total: total[0]?.total ?? 0,
            page,
            limit: take,
        };
    }
};
exports.LoginHistoryService = LoginHistoryService;
exports.LoginHistoryService = LoginHistoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [central_prisma_service_1.CentralPrismaService])
], LoginHistoryService);
