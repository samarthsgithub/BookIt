import { PrismaClient } from '@prisma/client';
import { env } from './env';

/** Single shared Prisma client (one connection pool for the whole process). */
export const prisma = new PrismaClient({
  log: env.isProduction || env.isTest ? ['error'] : ['warn', 'error'],
});
