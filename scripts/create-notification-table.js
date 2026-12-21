const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('📝 Checking for Notification table...');
  
  try {
    // Check if table exists using raw SQL
    const result = await prisma.$queryRaw`
      SELECT name FROM sqlite_master WHERE type='table' AND name='Notification';
    `;
    
    if (Array.isArray(result) && result.length > 0) {
      console.log('✅ Notification table already exists');
      return;
    }
    
    console.log('📝 Creating Notification table...');
    
    // Create the Notification table
    await prisma.$executeRaw`
      CREATE TABLE "Notification" (
        "id" TEXT NOT NULL PRIMARY KEY DEFAULT (uuid()),
        "userId" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "type" TEXT NOT NULL DEFAULT 'info',
        "link" TEXT,
        "referenceId" TEXT,
        "referenceType" TEXT,
        "isRead" BOOLEAN NOT NULL DEFAULT 0,
        "readAt" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL,
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
      )
    `;
    
    console.log('✅ Notification table created');
    
    // Create indexes
    await prisma.$executeRaw`
      CREATE INDEX "idx_notification_userId" ON "Notification"("userId")
    `;
    console.log('✅ Index idx_notification_userId created');
    
    await prisma.$executeRaw`
      CREATE INDEX "idx_notification_isRead" ON "Notification"("isRead")
    `;
    console.log('✅ Index idx_notification_isRead created');
    
    await prisma.$executeRaw`
      CREATE INDEX "idx_notification_createdAt" ON "Notification"("createdAt")
    `;
    console.log('✅ Index idx_notification_createdAt created');
    
    console.log('🎉 Notification table setup complete!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
