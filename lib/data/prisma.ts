import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma — **un solo proceso**.
 *
 * En desarrollo Next.js el módulo se re-evalúa en cada recarga, lo que crea un
 * cliente nuevo por iteración y agota las conexiones de MariaDB. El singleton
 * se cachea en `globalThis` y sólo se crea de nuevo si el proceso cambia.
 *
 * En producción hay un solo cliente por proceso, que es lo que se quiere.
 */

const globalParaPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalParaPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalParaPrisma.prisma = prisma;
}
