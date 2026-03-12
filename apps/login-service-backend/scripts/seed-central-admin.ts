import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@os/prisma-tools/generated/central';





const databaseUrl = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  console.log('🌱 Seeding central_admin user...');

  try {
    // Check if central_admin already exists
    const existing = await prisma.$queryRaw<any[]>`
      SELECT * FROM login
      WHERE email = 'admin@theonelab.com' 
      AND company_code = 'CENTRAL'
    `;

    if (existing.length > 0) {
      console.log('✅ Central admin already exists');
      return;
    }

    // Insert central_admin user
    await prisma.$executeRaw`
      INSERT INTO "login" (
        "id", 
        "company_code", 
        "account_type", 
        "email", 
        "password_hash", 
        "status", 
        "mfa_skip", 
        "mfa_skip_reason", 
        "mfa_method", 
        "last_login_at", 
        "failed_attempts", 
        "locked_at", 
        "created_by", 
        "created_at"
      )
      VALUES (
        gen_nano_id('login'),
        'CENTRAL',
        'central_admin',
        'admin@theonelab.com',
        crypt('admin123', gen_salt('bf')),
        'active',
        true,
        'Development environment',
        'email',
        NULL,
        0,
        NULL,
        'system',
        now()
      )
    `;

    console.log('✅ Central admin user created successfully!');
    console.log('📧 Email: admin@theonelab.com');
    console.log('🔑 Password: admin123');
    console.log('🏢 Company Code: CENTRAL');
  } catch (error) {
    console.error('❌ Error seeding central_admin:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
