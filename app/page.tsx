import { redirect } from "next/navigation";

/** Entrada de la aplicación: redirige al panel (la sesión se resuelve allí). */
export default function Inicio() {
  redirect("/dashboard");
}
