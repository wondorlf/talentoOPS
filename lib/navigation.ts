import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  FileSignature,
  FolderOpen,
  Handshake,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { Rol } from "@/lib/data/tipos";

export interface NavItem {
  /** Ruta exacta o prefijo (termina en /) */
  href: string;
  label: string;
  icon: LucideIcon;
  /** Contador opcional a la derecha del ítem */
  badge?: number;
  /** roles que pueden ver el ítem; vacío = todos */
  roles?: Rol[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/**
 * Navegación única de la aplicación.
 * Un ítem nuevo se agrega aquí y aparece en todos los roles autorizados.
 */
export const NAV: NavSection[] = [
  {
    title: "Operación",
    items: [
      { href: "/dashboard", label: "Panel", icon: LayoutDashboard },
      {
        href: "/dashboard/radicaciones",
        label: "Radicaciones",
        icon: FolderOpen,
        badge: 4,
        roles: ["SECRETARIA", "TALENTO_HUMANO", "SUPERVISOR", "ADMIN"],
      },
      {
        href: "/dashboard/contratistas",
        label: "Contratistas",
        icon: Users,
        roles: ["TALENTO_HUMANO", "SUPERVISOR", "GERENCIA", "ADMIN"],
      },
      {
        href: "/dashboard/contratos",
        label: "Contratos",
        icon: Handshake,
        badge: 3,
        roles: ["SUPERVISOR", "JURIDICO", "GERENCIA", "ADMIN"],
      },
    ],
  },
  {
    title: "Ejecución y cobro",
    items: [
      {
        href: "/dashboard/informes",
        label: "Informes",
        icon: ScrollText,
        badge: 6,
        roles: ["SUPERVISOR", "GERENCIA", "ADMIN"],
      },
      {
        href: "/dashboard/cobros",
        label: "Cuentas de cobro",
        icon: Banknote,
        roles: ["SUPERVISOR", "GERENCIA", "ADMIN"],
      },
      {
        href: "/dashboard/actas",
        label: "Actas",
        icon: FileSignature,
        roles: ["SUPERVISOR", "JURIDICO", "GERENCIA", "ADMIN"],
      },
    ],
  },
  {
    title: "Control",
    items: [
      {
        href: "/dashboard/checklists",
        label: "Checklists",
        icon: ClipboardCheck,
        roles: ["TALENTO_HUMANO", "ADMIN"],
      },
      {
        href: "/dashboard/alertas",
        label: "Alertas",
        icon: ShieldCheck,
        badge: 8,
      },
      {
        href: "/dashboard/configuracion",
        label: "Configuración",
        icon: Settings,
        roles: ["ADMIN"],
      },
    ],
  },
];

/** Filtra la navegación según el rol del usuario. */
export function navParaRol(rol: Rol): NavSection[] {
  return NAV.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.roles || item.roles.includes(rol)),
  })).filter((section) => section.items.length > 0);
}

export const ROL_LABEL: Record<Rol, string> = {
  CONTRATISTA: "Contratista OPS",
  SECRETARIA: "Secretaría",
  TALENTO_HUMANO: "Talento Humano",
  SUPERVISOR: "Supervisor de contrato",
  JURIDICO: "Jurídico",
  GERENCIA: "Gerencia",
  ADMIN: "Administrador",
};

/**
 * Orden del selector "Ver como" del administrador.
 * La vista real (ADMIN) va primero para volver de un clic.
 */
export const ROLES_PARA_VISTA: Rol[] = [
  "ADMIN",
  "GERENCIA",
  "JURIDICO",
  "TALENTO_HUMANO",
  "SECRETARIA",
  "SUPERVISOR",
  "CONTRATISTA",
];

/** Rol por defecto al entrar en demo. */
export const ROL_DEMO: Rol = "SUPERVISOR";

export { BadgeCheck };
