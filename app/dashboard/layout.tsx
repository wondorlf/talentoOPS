import { redirect } from "next/navigation";
import { leerSesion } from "@/lib/sesion";
import { AppShell } from "@/components/layout/app-shell";

/** Shell del panel: resuelve la sesión en el servidor y protege la ruta. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sesion = await leerSesion();
  if (!sesion) redirect("/login");

  return (
    <AppShell
      rol={sesion.rol}
      nombre={sesion.nombre}
      esAdmin={sesion.rolesReales.includes("ADMIN")}
      vistaRol={sesion.vistaRol}
    >
      {children}
    </AppShell>
  );
}
