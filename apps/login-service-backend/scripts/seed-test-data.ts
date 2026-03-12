import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@os/prisma-tools/generated/central';
import * as bcrypt from 'bcrypt';

const databaseUrl = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  console.log('🌱 Seeding test data...');

  // 1. Create a test company
  const company = await prisma.company.upsert({
    where: { companyCode: 'TEST001' },
    update: {},
    create: {
      companyName: 'Test Company',
      companyCode: 'TEST001',
      contactEmail: 'admin@testcompany.com',
    },
  });

  console.log('✅ Created company:', company);

  // 2. Create a test login account
  const hashedPassword = await bcrypt.hash('password123', 12);
  
  const login = await prisma.login.upsert({
    where: { email: 'test@testcompany.com' },
    update: {},
    create: {
      companyCode: 'TEST001',
      accountType: 'tenant_user',
      email: 'test@testcompany.com',
      passwordHash: hashedPassword,
      status: 'active',
      mfaMethod: 'email',
    },
  });

  console.log('✅ Created login account:', { 
    id: login.id, 
    email: login.email, 
    companyCode: login.companyCode 
  });

  console.log('\n🎉 Test data seeded successfully!');
  console.log('\nYou can now test login with:');
  console.log('Organization Code: TEST001');
  console.log('Email: test@testcompany.com');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
