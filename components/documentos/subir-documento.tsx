"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Link2,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatBytes } from "@/lib/format";
import { toast } from "sonner";

/**
 * Subida de un documento original (Word, PDF, Excel) a un contrato o a un
 * contratista.
 *
 * El contrato con el servidor está en `POST /api/documentos`: el original se
 * guarda primero y en seguida se analiza, y la respuesta trae lo que el
 * sistema encontró. **Nada de eso se da por bueno acá**: el componente lo
 * pone a la vista para que una persona confirme o corrija, que es el punto
 * donde la ingesta deja de ser una lotería.
 *
 * Tres señales que este componente está obligado a mostrar sin suavizar:
 *
 *   - `SIN_TEXTO` / `ILEGIBLE`: el archivo llegó pero no tiene capa de texto
 *     (PDF escaneado). El OCR todavía no está cableado, así que la acción
 *     correcta es avisar, no fingir que se leyó.
 *   - número de contrato detectado que no coincide con el que se sube: casi
 *     siempre es el documento de otro contrato.
 *   - confianza de la clasificación: si es baja, hay que elegir a mano.
 */

const EXTENSIONES_ACEPTADAS = [".pdf", ".docx", ".xlsx", ".rtf", ".doc"];
const TAMANO_MAXIMO = 25 * 1024 * 1024; // 25 MB, el mismo del servidor

interface RegistroSubida {
  id: number;
  codigo: string | null;
  tipo: string;
  nombreOriginal: string;
  bytes: number;
  estado: string;
  numeroContrato: string | null;
  vinculoConfirmado: boolean;
}

interface Candidato {
  contratoId: number;
  numero: string;
  contratista?: string;
  objeto?: string;
  confianza?: number;
  razon?: string;
}

interface ResultadoSubida {
  ok: boolean;
  registro?: RegistroSubida;
  advertencia?: string | null;
  candidato?: Candidato | null;
  error?: string;
}

/** Estados que significan "el archivo entró pero no se pudo leer". */
const SIN_LECTURA = new Set(["SIN_TEXTO", "ILEGIBLE"]);

const ETIQUETA_ESTADO: Record<string, { texto: string; variante: "success" | "warning" | "violet" | "neutral" }> = {
  PENDIENTE: { texto: "Guardado, pendiente de revisión", variante: "neutral" },
  SIN_TEXTO: { texto: "Sin capa de texto (posible escaneado)", variante: "warning" },
  ILEGIBLE: { texto: "No se pudo leer", variante: "violet" },
};

export function SubirDocumento({
  destino,
  id,
  codigoInicial,
  onSubido,
}: {
  destino: "contrato" | "contratista";
  id: string;
  /** Fuerza el requisito del checklist; si no, se clasifica solo. */
  codigoInicial?: string | null;
  onSubido?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sobre, setSobre] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [resultado, setResultado] = useState<ResultadoSubida | null>(null);
  const [errorCliente, setErrorCliente] = useState<string | null>(null);

  const limpiar = () => {
    setArchivo(null);
    setResultado(null);
    setErrorCliente(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const elegir = (f: File | null | undefined) => {
    if (!f) return;
    const punto = f.name.lastIndexOf(".");
    const ext = punto >= 0 ? f.name.slice(punto).toLowerCase() : "";

    if (!EXTENSIONES_ACEPTADAS.includes(ext)) {
      setErrorCliente(
        `«${ext || f.name}» no es un formato que podamos leer. Acepta ${EXTENSIONES_ACEPTADAS.join(", ")}.`,
      );
      setArchivo(null);
      return;
    }
    if (f.size > TAMANO_MAXIMO) {
      setErrorCliente(`El archivo pesa ${(f.size / 1024 / 1024).toFixed(1)} MB y el máximo es 25 MB.`);
      setArchivo(null);
      return;
    }
    // El .doc binario de Word 97 no se puede leer sin convertirlo. Se avisa
    // desde acá en vez de dejarlo fallar en el servidor.
    if (ext === ".doc") {
      setErrorCliente(
        "El .doc es el formato antiguo de Word 97 y no se puede leer sin convertirlo. " +
          "Ábrelo en Word y guárdalo como .docx antes de subirlo.",
      );
      setArchivo(null);
      return;
    }

    setErrorCliente(null);
    setResultado(null);
    setArchivo(f);
  };

  async function subir() {
    if (!archivo) return;
    setSubiendo(true);
    setResultado(null);

    try {
      const form = new FormData();
      form.append("archivo", archivo);
      form.append("destino", destino);
      form.append("id", id);
      if (codigoInicial) form.append("codigo", codigoInicial);

      const res = await fetch("/api/documentos", { method: "POST", body: form });
      const datos = (await res.json()) as ResultadoSubida;

      if (!res.ok || !datos.ok) {
        setErrorCliente(datos.error ?? "No se pudo subir el documento.");
        return;
      }

      setResultado(datos);
      if (datos.registro?.estado && !SIN_LECTURA.has(datos.registro.estado)) {
        toast.success(`«${datos.registro.nombreOriginal}» guardado y analizado.`);
      } else {
        toast.warning(`«${datos.registro?.nombreOriginal}» guardado, pero sin capa de texto.`);
      }
      onSubido?.();
    } catch {
      setErrorCliente("No se pudo contactar al servidor. Revisa la conexión y vuelve a intentarlo.");
    } finally {
      setSubiendo(false);
    }
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setSobre(false);
    elegir(e.dataTransfer.files?.[0]);
  }, []);

  const estado = resultado?.registro?.estado
    ? ETIQUETA_ESTADO[resultado.registro.estado]
    : null;
  const sinLectura = resultado?.registro?.estado
    ? SIN_LECTURA.has(resultado.registro.estado)
    : false;

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle eyebrow="Ingesta de originales">
            Subir documento original
          </CardTitle>
          <CardDescription>
            Word (.docx), PDF o Excel tal como lo entregó el área. El sistema guarda el original,
            lee el texto y propone el tipo de documento y el contrato al que pertenece.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setSobre(true);
          }}
          onDragLeave={() => setSobre(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            sobre
              ? "border-blue-400 bg-blue-50"
              : errorCliente
                ? "border-red-300 bg-red-50/40"
                : "border-slate-300 bg-slate-50"
          }`}
        >
          <Upload
            className={`h-7 w-7 ${sobre ? "text-blue-500" : "text-slate-400"}`}
            aria-hidden="true"
          />
          {archivo ? (
            <>
              <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <FileText className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                {archivo.name}
              </p>
              <p className="text-xs text-slate-400">{formatBytes(archivo.size)}</p>
              <Button variant="ghost" size="sm" onClick={limpiar} disabled={subiendo}>
                <X className="h-4 w-4" /> Quitar
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Arrastra el archivo acá o
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={subiendo}
              >
                Elegir archivo
              </Button>
              <p className="text-xs text-slate-400">
                {EXTENSIONES_ACEPTADAS.join(" · ")} · máximo 25 MB
              </p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept={EXTENSIONES_ACEPTADAS.join(",")}
            onChange={(e) => elegir(e.target.files?.[0])}
          />
        </div>

        {errorCliente && (
          <Alert tipo="danger" title="No se puede subir ese archivo">
            {errorCliente}
          </Alert>
        )}

        <div className="flex justify-end">
          <Button onClick={subir} loading={subiendo} disabled={!archivo}>
            <Upload className="h-4 w-4" /> {subiendo ? "Analizando…" : "Subir y analizar"}
          </Button>
        </div>

        {/* Lo que el sistema encontró. Se muestra para que una persona decida. */}
        {resultado?.registro && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="micro-label">Lo que encontramos</p>
              {estado && <Badge variant={estado.variante}>{estado.texto}</Badge>}
              {resultado.registro.codigo && (
                <Badge variant="outline">{resultado.registro.codigo}</Badge>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DatoRotulo label="Tipo de documento" valor={resultado.registro.tipo} />
              <DatoRotulo
                label="Archivo"
                valor={`${resultado.registro.nombreOriginal} · ${formatBytes(resultado.registro.bytes)}`}
              />
              <DatoRotulo
                label="Número de contrato detectado"
                valor={resultado.registro.numeroContrato ?? "No se detectó"}
                destacado={Boolean(resultado.registro.numeroContrato)}
              />
              <DatoRotulo
                label="Contrato al que quedó vinculado"
                valor={
                  resultado.registro.vinculoConfirmado
                    ? "Confirmado"
                    : "Sin confirmar — revísalo"
                }
              />
            </dl>

            {sinLectura && (
              <Alert tipo="warning" title="El archivo no tiene capa de texto">
                El documento se guardó, pero no se pudo leer su contenido. Casi siempre es un PDF
                escaneado. El reconocimiento óptico de caracteres todavía no está disponible en esta
                versión, así que el expediente queda marcado para revisión manual.
              </Alert>
            )}

            {resultado.advertencia && !sinLectura && (
              <Alert tipo="warning" title="Revisa esto antes de darlo por bueno">
                {resultado.advertencia}
              </Alert>
            )}

            {resultado.candidato && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Posible contrato de origen
                </p>
                <p className="mt-1 text-sm text-blue-900">
                  {resultado.candidato.numero}
                  {resultado.candidato.contratista ? ` · ${resultado.candidato.contratista}` : ""}
                </p>
                {resultado.candidato.razon && (
                  <p className="mt-1 text-xs text-blue-700">{resultado.candidato.razon}</p>
                )}
                {resultado.candidato.confianza != null && (
                  <p className="mt-1 text-xs text-blue-700">
                    Confianza: {Math.round(resultado.candidato.confianza * 100)} %
                  </p>
                )}
              </div>
            )}

            {codigoInicial && (
              <p className="text-xs text-slate-500">
                Forzado al requisito <strong>{codigoInicial}</strong> por el checklist del expediente.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Nada de lo anterior se aplica solo. Corrige en el checklist del expediente si el
                tipo o el contrato no son los correctos.
              </p>
              <Button variant="ghost" size="sm" onClick={limpiar}>
                <RefreshCw className="h-4 w-4" /> Subir otro
              </Button>
            </div>
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-slate-400">
          <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          El original se guarda con su huella SHA-256 y no se modifica. Los anexos contienen datos
          personales y de salud, así que sólo son accesibles con sesión iniciada.
        </p>
        <p className="flex items-start gap-2 text-xs text-slate-400">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Si el documento parece ser de otro contrato, el sistema lo dice pero no lo mueve: decide
          una persona.
        </p>
      </CardContent>
    </Card>
  );
}

function DatoRotulo({
  label,
  valor,
  destacado,
}: {
  label: string;
  valor: string;
  destacado?: boolean;
}) {
  return (
    <div>
      <dt className="micro-label">{label}</dt>
      <dd className={`mt-0.5 text-sm ${destacado ? "font-semibold text-blue-700" : "text-slate-800"}`}>
        {valor}
      </dd>
    </div>
  );
}
