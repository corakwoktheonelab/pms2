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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoginHistoryController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../../../auth/guards/roles.guard");
const roles_decorator_1 = require("../../../auth/decorators/roles.decorator");
const login_history_service_1 = require("../services/login-history.service");
let LoginHistoryController = class LoginHistoryController {
    constructor(loginHistoryService) {
        this.loginHistoryService = loginHistoryService;
    }
    async getLoginHistory(query) {
        const page = parseInt(query.page, 10) || 1;
        const limit = parseInt(query.limit, 10) || 50;
        return this.loginHistoryService.findLoginHistory(page, limit);
    }
};
exports.LoginHistoryController = LoginHistoryController;
__decorate([
    (0, common_1.Get)("login-history"),
    (0, roles_decorator_1.Roles)("central_admin"),
    (0, swagger_1.ApiOperation)({ summary: "查詢登入歷程", description: "查詢系統中所有使用者的登入歷史紀錄。僅限中央管理員（central_admin）角色存取。" }),
    (0, swagger_1.ApiOkResponse)({ description: "成功回傳登入歷程列表" }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: "未授權：缺少或無效的權杖" }),
    (0, swagger_1.ApiForbiddenResponse)({ description: "禁止存取：角色權限不足" }),
    (0, swagger_1.ApiQuery)({ name: "page", required: false, description: "頁碼", example: 1 }),
    (0, swagger_1.ApiQuery)({ name: "limit", required: false, description: "每頁筆數", example: 20 }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], LoginHistoryController.prototype, "getLoginHistory", null);
exports.LoginHistoryController = LoginHistoryController = __decorate([
    (0, swagger_1.ApiTags)("登入歷程"),
    (0, swagger_1.ApiBearerAuth)("JWT"),
    (0, common_1.Controller)("api/services"),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [login_history_service_1.LoginHistoryService])
], LoginHistoryController);
