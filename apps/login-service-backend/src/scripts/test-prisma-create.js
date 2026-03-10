const { CentralPrismaService } = require('../lib/prisma/central.prisma.service');
const prisma = new CentralPrismaService();
(async () => {
  try {
    await prisma.$connect();
    const r = await prisma.centralLoginHistory.create({ data: { loginId: 'login_20260209_00004', success: true } });
    console.log('created:', r);
  } catch (e) {
    console.error('err:', e);
  } finally {
    await prisma.$disconnect();
  }
})();
