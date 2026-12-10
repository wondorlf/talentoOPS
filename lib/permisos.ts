import type { Rol } from "@/lib/data/tipos";

/**
 * Matriz única de acceso por módulo.
 *
 * Vive aquí y no en el middleware para que la pantalla de Configuración muestre
 * **exactamente** la misma regla que aplica el servidor. Si alguien cambia un
 * permiso, cambia el control y la matriz al mismo tiempo.
 *
 * El orden importa: se aplica la primera ruta cuyo prefijo coincida. Las rutas
 * específicas van antes que el panel general.
 */
export interface PermisoModulo {
  prefijo: string;
  modulo: string;
  roles: Rol[];
}

export const ROLES_MATRIZ: Rol[] = [
  "SECRETARIA",
  "TALENTO_HUMANO",
  "SUPERVISOR",
  "JURIDICO",
  "GERENCIA",
  "ADMIN",
  "CONTRATISTA",
];

export const PERMISOS_MODULO: PermisoModulo[] = [
  {
    prefijo: "/dashboard/radicaciones",
    modulo: "Radicaciones",
    roles: ["SECRETARIA", "TALENTO_HUMANO", "SUPERVISOR", "ADMIN"],
  },
  {
    prefijo: "/dashboard/contratistas",
    modulo: "Contratistas",
    roles: ["TALENTO_HUMANO", "SUPERVISOR", "GERENCIA", "ADMIN"],
  },
  {
    prefijo: "/dashboard/contratos",
    modulo: "Contratos",
    roles: ["SUPERVISOR", "JURIDICO", "GERENCIA", "ADMIN"],
  },
  {
    prefijo: "/dashboard/informes",
    modulo: "Informes",
    roles: ["SUPERVISOR", "GERENCIA", "ADMIN"],
  },
  {
    prefijo: "/dashboard/cobros",
    modulo: "Cuentas de cobro",
    roles: ["SUPERVISOR", "GERENCIA", "ADMIN"],
  },
  {
    prefijo: "/dashboard/actas",
    modulo: "Actas",
    roles: ["SUPERVISOR", "JURIDICO", "GERENCIA", "ADMIN"],
  },
  {
    prefijo: "/dashboard/checklists",
    modulo: "Checklists",
    roles: ["TALENTO_HUMANO", "ADMIN"],
  },
  {
    prefijo: "/dashboard/configuracion",
    modulo: "Configuración",
    roles: ["ADMIN"],
  },
  {
    prefijo: "/dashboard",
    modulo: "Panel",
    roles: [
      "CONTRATISTA",
      "SECRETARIA",
      "TALENTO_HUMANO",
      "SUPERVISOR",
      "JURIDICO",
      "GERENCIA",
      "ADMIN",
    ],
  },
];
