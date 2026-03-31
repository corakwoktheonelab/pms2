@Injectable()
export class TenantUserProvisionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

   async provisionTenantUserLogin(input: {
     tenantId?: string;
     companyCode?: string;
     requestedBy?: string;
     requestedByEmail?: string;
     fullName?: string;
     contactEmail?: string;
     phoneNumber?: string;
     roleAssignment?: string;
     permissions?: string[];
     notes?: string;
     passwordOption?: 'auto' | 'manual';
     manualPassword?: string;
   }) {
     const tenantContext = await this.resolveTenantContext({
       tenantId: input?.tenantId ?? null,
       companyCode: input?.companyCode ?? null,
     });
     const actorId = await this.resolveCentralUserIdFromActor({
       actorId: input?.requestedBy ?? null,
       actorEmail: input?.requestedByEmail ?? null,
       actorCompanyCode: tenantContext.companyCode,
     });
 
     if (!actorId) {
       throw new BadRequestException('Unable to resolve requestedBy central user');
     }
 
     const fullName = String(input?.fullName ?? '').trim();
     const contactEmail = String(input?.contactEmail ?? '').trim().toLowerCase();
     const phoneNumber = String(input?.phoneNumber ?? '').trim();
     const roleAssignment = this.normalizeTenantUserRole(input?.roleAssignment);
     const permissions = this.normalizeTenantUserPermissions(input?.permissions);
     const passwordOption =
       String(input?.passwordOption ?? 'auto').toLowerCase() === 'manual' ? 'manual' : 'auto';
     const manualPassword = input?.manualPassword ? String(input.manualPassword) : null;
 
     if (!fullName) throw new BadRequestException('fullName is required');
     if (!contactEmail) throw new BadRequestException('contactEmail is required');
 
     let temporaryPassword: string;
     if (passwordOption === 'manual' && manualPassword) {
       const validation = this.passwordService.validatePasswordStrength(
         manualPassword,
         'tenant_user',
       );
       if (!validation.isValid) {
         throw new BadRequestException(
           validation.message || 'Manual password does not meet security requirements',
         );
       }
       temporaryPassword = manualPassword;
     } else {
       temporaryPassword = this.passwordService.generateSecurePassword({
         userRole: 'tenant_user',
       }).password;
     }
 
     const existingLogin = await this.prisma.login.findFirst({
       where: {
         email: contactEmail,
         companyCode: tenantContext.companyCode,
       },
     });
 
     if (existingLogin) {
       if (
         existingLogin.accountType === 'tenant_user' &&
         String(existingLogin.companyCode ?? '').toUpperCase() === tenantContext.companyCode
       ) {
         const passwordHash = await this.passwordService.hash(temporaryPassword);
         const username = await this.generateUniqueUsername(
           contactEmail,
           tenantContext.companyCode,
           50,
         );
         const existingCentralUser = await this.upsertCentralUserCompat({
           companyCode: tenantContext.companyCode,
           email: contactEmail,
           username,
           loginId: existingLogin.id,
           displayName: fullName,
           fullName,
           phoneNumber,
           roleCandidates: ['operator', 'tenant_user', 'admin', 'user'],
           statusCandidates: ['active'],
           tenantId: tenantContext.tenantId,
           notes: JSON.stringify({
             roleAssignment,
             permissions,
             source: 'tenant_user_activation',
             note: input?.notes ?? null,
           }),
           createdBy: actorId,
           updatedBy: actorId,
         });
 
         await this.prisma.login.update({
           where: { id: existingLogin.id },
           data: {
             passwordHash,
             status: 'active',
             mfaSkip: false,
             mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
             mfaMethod: 'email',
           },
         });
 
         const credential = await this.sendInitialCredentialEmail({
           email: contactEmail,
           loginId: existingLogin.id,
           companyCode: tenantContext.companyCode,
           accountType: 'tenant_user',
         });
 
         return {
           success: true,
           tenantId: tenantContext.tenantId,
           companyCode: tenantContext.companyCode,
           centralUserId: existingCentralUser.id,
           loginId: existingLogin.id,
           email: contactEmail,
           credentialDelivery: credential.delivery,
           credentialEmail: credential.maskedEmail,
           fullName,
           roleAssignment,
           permissions,
           alreadyProvisioned: true,
           message:
             'Tenant user login already exists. A one-time password setup link was emailed.',
         };
       }
 
       throw new ConflictException(
         `Login email already exists in company ${tenantContext.companyCode}: ${contactEmail}`,
       );
     }
 
     const passwordHash = await this.passwordService.hash(temporaryPassword);
     const username = await this.generateUniqueUsername(
       contactEmail,
       tenantContext.companyCode,
       50,
     );
     const login = await this.prisma.login.create({
       data: {
         companyCode: tenantContext.companyCode,
         accountType: 'tenant_user',
         email: contactEmail,
         passwordHash,
         status: 'active',
         mfaSkip: false,
         mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
         mfaMethod: 'email',
         createdBy: actorId,
       },
     });
     const centralUser = await this.upsertCentralUserCompat({
       companyCode: tenantContext.companyCode,
       email: contactEmail,
       username,
       loginId: login.id,
       displayName: fullName,
       fullName,
       phoneNumber,
       roleCandidates: ['operator', 'tenant_user', 'admin', 'user'],
       statusCandidates: ['active'],
       tenantId: tenantContext.tenantId,
       notes: JSON.stringify({
         roleAssignment,
         permissions,
         source: 'tenant_user_activation',
         note: input?.notes ?? null,
       }),
       createdBy: actorId,
       updatedBy: actorId,
     });
 
     const credential = await this.sendInitialCredentialEmail({
       email: contactEmail,
       loginId: login.id,
       companyCode: tenantContext.companyCode,
       accountType: 'tenant_user',
     });
 
     return {
       success: true,
       tenantId: tenantContext.tenantId,
       companyCode: tenantContext.companyCode,
       centralUserId: centralUser.id,
       loginId: login.id,
       email: contactEmail,
       credentialDelivery: credential.delivery,
       credentialEmail: credential.maskedEmail,
       fullName,
       roleAssignment,
       permissions,
       alreadyProvisioned: false,
       message: 'Tenant user account created. A one-time password setup link was sent by email.',
     };
   }
}