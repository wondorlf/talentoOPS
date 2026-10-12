import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Une clases resolviendo conflictos de Tailwind. Única puerta de entrada a className compuestos. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
