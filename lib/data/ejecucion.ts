/**
 * Cálculo económico del avance de un contrato.
 *
 * El avance no se deduce de cuántas actividades tienen soporte: se mide con
 * dinero. Lo ejecutado son los valores de los informes del contrato (todos
 * menos los rechazados) y el avance del periodo se compara contra el valor
 * mensual pactado, que sale de repartir el valor total entre los meses del
 * contrato cuando no hay un precio mensual explícito.
 *
 * Son funciones puras para que el repositorio, las escrituras y la pantalla
 * del acta usen exactamente la misma cuenta.
 */

/** Meses del contrato, contando el mes de inicio y el de fin. Mínimo 1. */
export function mesesDelContrato(inicio: Date, fin: Date): number {
  const meses =
    (fin.getFullYear() - inicio.getFullYear()) * 12 + (fin.getMonth() - inicio.getMonth()) + 1;
  return Math.max(1, meses);
}

/** Valor mensual pactado: el total repartido entre los meses del contrato. */
export function valorMensualPactado(
  valorTotal: number,
  inicio: Date,
  fin: Date,
): number {
  if (!Number.isFinite(valorTotal) || valorTotal <= 0) return 0;
  return valorTotal / mesesDelContrato(inicio, fin);
}

/**
 * % de ejecución del periodo: lo ejecutado frente al valor mensual pactado.
 *
 * Se acota a 100 porque un informe final puede certificar el acumulado del
 * contrato y, en ese caso, el periodo ya está cumplido al 100 %.
 */
export function porcentajeDelPeriodo(
  valorEjecutado: number,
  valorTotal: number,
  inicio: Date,
  fin: Date,
): number {
  const mensual = valorMensualPactado(valorTotal, inicio, fin);
  if (mensual <= 0) return 0;
  const porcentaje = (valorEjecutado / mensual) * 100;
  return Math.min(100, Math.max(0, Math.round(porcentaje)));
}

/** % acumulado del contrato: lo ejecutado frente al valor total. */
export function porcentajeAcumulado(valorEjecutado: number, valorTotal: number): number {
  if (!Number.isFinite(valorTotal) || valorTotal <= 0) return 0;
  const porcentaje = (valorEjecutado / valorTotal) * 100;
  return Math.min(100, Math.max(0, Math.round(porcentaje)));
}
