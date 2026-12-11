import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;
export const prisma = globalForPrisma.__karasapriaPrisma ?? new PrismaClient({
  transactionOptions: { maxWait: 10000, timeout: 30000 },
});
globalForPrisma.__karasapriaPrisma = prisma;
