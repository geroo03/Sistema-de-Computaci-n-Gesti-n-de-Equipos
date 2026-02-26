// ============================================
// PRISMA CLIENT - Instancia única del cliente
// ============================================

import { PrismaClient } from '@prisma/client';

/**
 * Crea una instancia única de Prisma Client
 * 
 * ¿Por qué singleton?
 * - Evita múltiples conexiones a la DB
 * - Mejora el performance
 * - Previene memory leaks en desarrollo con hot-reload
 */

const globalForPrisma = global;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
