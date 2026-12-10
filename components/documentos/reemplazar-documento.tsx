"use client";

import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * Reemplaza el archivo de un documento o anexo ya cargado.
 *
 * Corrige el original sin crear un registro nuevo: el requisito, el tipo y el
 * vínculo del expediente siguen siendo los mismos. El archivo anterior queda
 * en disco con su hash, pero deja de ser el vigente para ese registro.
 */
export function ReemplazarDocumento({
  destino,
  id,
  documentoId,
  onReemplazado,
  etiqueta = "Reemplazar",
}: {
  destino: "contrato" | "contratista" | "informe";
  /** Contrato, contratista o informe al que pertenece el registro. */
  id: string;
  /** Documento (contrato/contratista) o anexo (informe) que se corrige. */
  documentoId: string;
  onReemplazado?: () => void;
  etiqueta?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);

  async function subir(archivo: File) {
    setSubiendo(true);
    try {
      const cuerpo = new FormData();
      cuerpo.set("archivo", archivo);
      cuerpo.set("destino", destino);
      cuerpo.set("id", id);
      cuerpo.set(destino === "informe" ? "soporteId" : "documentoId", documentoId);

      const res = await fetch("/api/documentos", { method: "POST", body: cuerpo });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        toast.error(json?.error ?? "No se pudo reemplazar el archivo.");
        return;
      }
      toast.success("Archivo reemplazado. La corrección quedó registrada.");
      onReemplazado?.();
    } catch {
      toast.error("No se pudo contactar al servidor.");
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        micro
        loading={subiendo}
        onClick={() => inputRef.current?.click()}
        title="Corregir el archivo de este registro"
      >
        <RefreshCw className="h-3.5 w-3.5" /> {etiqueta}
      </Button>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept=".pdf,.docx,.xlsx,.rtf,.doc,.jpg,.jpeg,.png,.tif,.tiff"
        disabled={subiendo}
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          if (archivo) void subir(archivo);
          e.target.value = "";
        }}
      />
    </>
  );
}
