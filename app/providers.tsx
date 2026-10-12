"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

/**
 * Proveedor global: React Query (estado de servidor) + Sonner (toasts).
 * Sólo un `QueryClient` por aplicación; se crea en el cliente para no
 * compartir caché entre peticiones SSR.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster
        position="top-right"
        offset={16}
        toastOptions={{
          style: {
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            color: "#0f172a",
            fontSize: "14px",
            fontWeight: 600,
            boxShadow: "0 10px 15px -3px rgba(15,23,42,0.10)",
          },
        }}
      />
    </QueryClientProvider>
  );
}
