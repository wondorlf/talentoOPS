/**
 * Seed de TalentoOPS IA.
 *
 * Carga el catálogo real (roles, tipos de personal y los checklists
 * diferenciados) y un conjunto de datos demo completo: contratistas con sus
 * documentos, contratos con actividades, radicaciones con su checklist,
 * informes con soportes, cuentas de cobro, actas y — lo importante para el
 * control del 40% — los aportes de seguridad social con su planilla.
 *
 *   npm run db:seed
 *
 * Es **idempotente**: usa claves naturales (`upsert` o `findUnique` previo),
 * así que se puede volver a correr sin duplicar nada.
 */

import { PrismaClient } from "@prisma/client";
import { hashearContrasena } from "../lib/seguridad/password";
import { CHECKLISTS } from "../lib/data/checklists";
import { CONTROL_DOCUMENTO, PERFILES } from "../lib/data/checklist-oficial";
import { fechasPeriodo } from "../lib/actas/periodo";
import type { BasePeriodo } from "../lib/actas/periodo";

const prisma = new PrismaClient();

const ROLES = [
  { codigo: "CONTRATISTA", nombre: "Contratista OPS" },
  { codigo: "SECRETARIA", nombre: "Secretaria de talento humano" },
  { codigo: "TALENTO_HUMANO", nombre: "Talento humano" },
  { codigo: "SUPERVISOR", nombre: "Supervisor" },
  { codigo: "JURIDICO", nombre: "Juridico" },
  { codigo: "GERENCIA", nombre: "Gerencia" },
  { codigo: "ADMIN", nombre: "Administrador" },
] as const;

/** Los ocho perfiles del formato oficial, con su grupo y si es servicio misional. */
const TIPOS_PERSONAL = PERFILES.map((p) => ({
  codigo: p.codigo,
  nombre: p.nombre,
  descripcion: p.descripcion,
  grupo: p.grupo as never,
  requiereRethus: p.requiereRethus,
}));

const CONTRASENA_DEMO = "Tauramena.2026";

/* ------------------------------------------------------------------ */
/* Catálogo                                                            */
/* ------------------------------------------------------------------ */

async function sembrarCatalogo() {
  for (const r of ROLES) {
    await prisma.rol.upsert({
      where: { codigo: r.codigo },
      update: { nombre: r.nombre },
      create: { ...r, activo: true },
    });
  }

  for (const t of TIPOS_PERSONAL) {
    await prisma.tipoPersonal.upsert({
      where: { codigo: t.codigo },
      update: { nombre: t.nombre, descripcion: t.descripcion },
      create: t,
    });
  }

  for (const c of CHECKLISTS) {
    const tipo = await prisma.tipoPersonal.findUniqueOrThrow({ where: { codigo: c.tipo } });

    const existente = await prisma.checklist.findFirst({
      where: { tipoPersonalId: tipo.id, nombre: c.nombre },
    });

    const checklist =
      existente ??
      (await prisma.checklist.create({
        data: {
          tipoPersonalId: tipo.id,
          nombre: c.nombre,
          modalidad: "TODAS",
          // La versión es la del formato oficial, no un contador interno:
          // permite saber contra qué versión de JU-JU-FOR-01-2.1 se evaluó.
          version: CONTROL_DOCUMENTO.version,
          generadoPorIa: false,
          activo: true,
        },
      }));

    const itemsExistentes = await prisma.checklistItem.count({
      where: { checklistId: checklist.id },
    });

    if (itemsExistentes === 0) {
      await prisma.checklistItem.createMany({
        data: c.items.map((i) => ({
          checklistId: checklist.id,
          orden: i.orden,
          referencia: i.referencia,
          seccion: i.seccion as never,
          nombre: i.nombre,
          documentoEsperado: i.codigo,
          obligatorio: i.obligatorio,
          requiereVencimiento: i.requiereVencimiento,
          vigenciaMeses: i.vigenciaMeses ?? null,
          aplicaA: i.aplicaA ?? null,
          resultadoEsperado: i.resultadoEsperado ?? null,
        })),
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Usuarios                                                            */
/* ------------------------------------------------------------------ */

async function asegurarUsuario(
  datos: { nombres: string; apellidos: string; email: string; documento: string },
  codigoRol: string,
) {
  const hash = await hashearContrasena(CONTRASENA_DEMO);

  const usuario = await prisma.usuario.upsert({
    where: { email: datos.email },
    update: {},
    create: { ...datos, passwordHash: hash, activo: true },
  });

  const rol = await prisma.rol.findUniqueOrThrow({ where: { codigo: codigoRol } });
  await prisma.usuarioRol.upsert({
    where: { usuarioId_rolId: { usuarioId: usuario.id, rolId: rol.id } },
    update: {},
    create: { usuarioId: usuario.id, rolId: rol.id },
  });

  return usuario;
}

/* ------------------------------------------------------------------ */
/* Documentos de contratista                                           */
/* ------------------------------------------------------------------ */

type DefDocumento = {
  tipoDocumento: string;
  diasVence?: number; // positivo = vence pronto, negativo = ya vencido
  estado?: "VALIDADO" | "PENDIENTE" | "VENCIDO" | "ILEGIBLE" | "RECHAZADO";
};

const enDias = (d: number) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  return x;
};

async function sembrarDocumentos(contratistaId: number, docs: DefDocumento[]) {
  for (const d of docs) {
    const fechaVencimiento = d.diasVence === undefined ? null : enDias(d.diasVence);
    const estado =
      d.estado ??
      (fechaVencimiento && fechaVencimiento < new Date() ? "VENCIDO" : "VALIDADO");

    const yaExiste = await prisma.contratistaDocumento.findFirst({
      where: { contratistaId, tipoDocumento: d.tipoDocumento },
    });
    if (yaExiste) continue;

    await prisma.contratistaDocumento.create({
      data: {
        contratistaId,
        tipoDocumento: d.tipoDocumento,
        archivoUrl: `/documentos/${contratistaId}/${d.tipoDocumento.toLowerCase()}.pdf`,
        fechaExpedicion: enDias(-365),
        fechaVencimiento,
        iaConfianza: 92,
        iaTextoExtraido: null,
        origenTexto: "NATIVO",
        estado,
      },
    });
  }
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  console.log("Catalogo: roles y tipos de personal");
  await sembrarCatalogo();

  console.log("Usuarios demo");
  const supervisor = await asegurarUsuario(
    {
      nombres: "Maria Elena",
      apellidos: "Castano Rios",
      email: "supervisor@tauramena.gov.co",
      documento: "1000000002",
    },
    "SUPERVISOR",
  );

  await asegurarUsuario(
    {
      nombres: "Administrador",
      apellidos: "TalentoOPS",
      email: "admin@tauramena.gov.co",
      documento: "1000000001",
    },
    "ADMIN",
  );

  const talento = await asegurarUsuario(
    {
      nombres: "Carolina",
      apellidos: "Buitrago Pineda",
      email: "talentohumano@tauramena.gov.co",
      documento: "1000000003",
    },
    "TALENTO_HUMANO",
  );

  console.log("Tipos de personal");
  const medicina = await prisma.tipoPersonal.findUniqueOrThrow({ where: { codigo: "MEDICO" } });
  const asistencial = await prisma.tipoPersonal.findUniqueOrThrow({
    where: { codigo: "ASISTENCIAL" },
  });
  const enfermeria = await prisma.tipoPersonal.findUniqueOrThrow({
    where: { codigo: "PROFESIONAL_ENFERMERIA" },
  });
  const administrativo = await prisma.tipoPersonal.findUniqueOrThrow({
    where: { codigo: "ADMINISTRATIVO" },
  });

  console.log("Contratistas y documentos");
  const defContratistas = [
    {
      nombres: "Andres Felipe",
      apellidos: "Mendoza Calderon",
      documento: "80123456",
      profesion: "Medico",
      especialidad: "Medicina interna",
      tipoPersonalId: medicina.id,
      estado: "APROBADO" as const,
      email: "andres.mendoza@contratista.gov.co",
      telefono: "3105551234",
      documentos: [
        { tipoDocumento: "HOJA_DE_VIDA" },
        { tipoDocumento: "CEDULA" },
        { tipoDocumento: "TITULO" },
        { tipoDocumento: "RETHUS", diasVence: 200 },
        { tipoDocumento: "ESPECIALIDAD" },
        { tipoDocumento: "EPS", diasVence: 45 },
        { tipoDocumento: "ARL", diasVence: 30 },
        { tipoDocumento: "SEGURIDAD_SOCIAL", diasVence: 12 },
      ] satisfies DefDocumento[],
    },
    {
      nombres: "Luz Dary",
      apellidos: "Perez Guzman",
      documento: "52987654",
      profesion: "Tecnologa medica",
      especialidad: null,
      tipoPersonalId: asistencial.id,
      estado: "APROBADO" as const,
      email: "luz.perez@contratista.gov.co",
      telefono: "3115559876",
      documentos: [
        { tipoDocumento: "HOJA_DE_VIDA" },
        { tipoDocumento: "CEDULA" },
        { tipoDocumento: "TITULO" },
        { tipoDocumento: "RETHUS" },
        { tipoDocumento: "EPS", diasVence: -5 }, // ya vencido
        { tipoDocumento: "ARL", diasVence: 90 },
        { tipoDocumento: "VACUNACION" },
        { tipoDocumento: "SEGURIDAD_SOCIAL", diasVence: 8 },
      ] satisfies DefDocumento[],
    },
    {
      nombres: "Jorge Luis",
      apellidos: "Montiel Sterling",
      documento: "1003804743",
      profesion: "Ingeniero de sistemas",
      especialidad: null,
      tipoPersonalId: administrativo.id,
      estado: "EN_VERIFICACION" as const,
      email: "jorge.montiel@contratista.gov.co",
      telefono: "3125554321",
      documentos: [
        { tipoDocumento: "HOJA_DE_VIDA" },
        { tipoDocumento: "CEDULA" },
        { tipoDocumento: "TITULO" },
        { tipoDocumento: "CERTIFICADO", estado: "ILEGIBLE" }, // llegó escaneado borroso
        { tipoDocumento: "EPS", diasVence: 60 },
        { tipoDocumento: "ARL", diasVence: 25 },
        // le faltan: RETHUS, SEGURIDAD_SOCIAL, EXPERIENCIA
      ] satisfies DefDocumento[],
    },
    {
      nombres: "Sandra Milena",
      apellidos: "Ospino Guayacanes",
      documento: "43765218",
      profesion: "Enfermera",
      especialidad: null,
      tipoPersonalId: enfermeria.id,
      estado: "APROBADO" as const,
      email: "sandra.ospino@contratista.gov.co",
      telefono: "3135557788",
      documentos: [
        { tipoDocumento: "HOJA_DE_VIDA" },
        { tipoDocumento: "CEDULA" },
        { tipoDocumento: "TITULO" },
        { tipoDocumento: "RETHUS", diasVence: 300 },
        { tipoDocumento: "EPS", diasVence: 120 },
        { tipoDocumento: "ARL", diasVence: 110 },
        { tipoDocumento: "VACUNACION" },
        { tipoDocumento: "SEGURIDAD_SOCIAL", diasVence: 10 },
      ] satisfies DefDocumento[],
    },
  ];

  const contratistas = [] as Awaited<ReturnType<typeof prisma.contratista.create>>[];
  for (const c of defContratistas) {
    const { documentos, ...resto } = c;
    const creado = await prisma.contratista.upsert({
      where: { documento: c.documento },
      update: { estado: c.estado },
      create: { ...resto, activo: true },
    });
    await sembrarDocumentos(creado.id, documentos);
    contratistas.push(creado);
  }

  console.log("Contratos y actividades");
  const defContratos = [
    {
      numero: "OPS-2026-001",
      contratistaId: contratistas[0].id,
      objeto:
        "Prestacion de servicios medicos en consulta externa de medicina interna.",
      modalidad: "MONTO_FIJO" as const,
      // Profesional con jornada fija: se certifica el mes íntegro.
      basePeriodo: "CALENDARIO" as const,
      valorTotal: 96_000_000,
      dependencia: "Consulta externa",
      estado: "EN_EJECUCION" as const,
      cdp: "000213",
      rp: "000217",
      rubro: "24502091001 CONSULTA EXTERNA",
      actividades: [
        { descripcion: "Consultas medicas semanales", orden: 1, peso: 5, soportes: 2 },
        { descripcion: "Interconsulta y referencia", orden: 2, peso: 3, soportes: 1 },
        { descripcion: "Historia clinica electronica", orden: 3, peso: 2, soportes: 0 },
      ],
    },
    {
      numero: "OPS-2026-002",
      contratistaId: contratistas[1].id,
      objeto: "Apoyo en procesamiento de muestras de laboratorio clinico.",
      modalidad: "HORAS" as const,
      // La unica de las tres que no paga mes completo: certifica las horas
      // cumplidas y multiplica por el valor de la hora.
      //
      // El contrato dura 12 meses (ene 15 - dic 31) a 160 h/mes = 1.920 h, y
      // 48.000.000 / 1.920 = 25.000 por hora. La relacion cierra:
      // 25.000 x 1.920 = 48.000.000.
      basePeriodo: "HORAS" as const,
      horasContratadas: 1920,
      valorHora: 25_000,
      valorTotal: 48_000_000,
      dependencia: "Laboratorio clinico",
      estado: "EN_EJECUCION" as const,
      cdp: "000597",
      rp: "000601",
      rubro: "245020905 ESTRATEGIA DE ATENCION PRIMARIA EN SALUD-APS",
      actividades: [
        { descripcion: "Procesamiento de muestras", orden: 1, peso: 6, soportes: 2 },
        { descripcion: "Control de calidad del equipo", orden: 2, peso: 4, soportes: 1 },
      ],
    },
    {
      numero: "OPS-2026-003",
      contratistaId: contratistas[2].id,
      objeto: "Soporte y mantenimiento de la infraestructura informatica.",
      modalidad: "MONTO_FIJO" as const,
      basePeriodo: "CALENDARIO" as const,
      valorTotal: 36_000_000,
      dependencia: "Sistemas",
      estado: "BORRADOR" as const,
      cdp: "000780",
      rp: null,
      rubro: "24502099000 SISTEMAS",
      actividades: [
        { descripcion: "Mantenimiento de equipos", orden: 1, peso: 5, soportes: 0 },
        { descripcion: "Soporte a usuarios", orden: 2, peso: 5, soportes: 0 },
      ],
    },
    {
      numero: "OPS-2026-004",
      contratistaId: contratistas[3].id,
      objeto: "Prestacion de servicios de enfermeria en urgencias.",
      modalidad: "MONTO_FIJO" as const,
      // Es el patron del acta 338 real: APS con corte de nomina, certificando
      // del dia 10 de un mes al 9 del siguiente.
      basePeriodo: "CORTE" as const,
      valorTotal: 72_000_000,
      dependencia: "Urgencias",
      estado: "EN_EJECUCION" as const,
      cdp: "001041",
      rp: "001131",
      rubro: "24502091008 ESTRATEGIA DE ATENCION PRIMARIA EN SALUD-APS",
      actividades: [
        { descripcion: "Atencion de urgencias", orden: 1, peso: 7, soportes: 3 },
        { descripcion: "Apoyo a hospitalizacion", orden: 2, peso: 3, soportes: 1 },
      ],
    },
  ];

  const contratos = [] as Awaited<ReturnType<typeof prisma.contrato.create>>[];
  for (const d of defContratos) {
    const { actividades, contratistaId, ...resto } = d;
    const existe = await prisma.contrato.findUnique({ where: { numero: d.numero } });
    if (existe) {
      contratos.push(existe);
      continue;
    }
    const creado = await prisma.contrato.create({
      data: {
        ...resto,
        contratista: { connect: { id: contratistaId } },
        supervisor: { connect: { id: supervisor.id } },
        nitContratante: "844001287-3",
        fechaInicio: new Date("2026-01-15"),
        fechaFin: new Date("2026-12-31"),
        polizaUrl: "/documentos/poliza/RESP-2026.pdf",
        actividades: { create: actividades.map(({ soportes, ...a }) => a) },
        eventos: {
          create: [
            {
              tipo: "INICIO" as const,
              fecha: new Date("2026-01-15"),
              motivo: "Acta de iniciacion de ejecucion contractual.",
              archivoUrl: `/contratos/${d.numero}/acta-inicio.pdf`,
            },
            ...(d.numero === "OPS-2026-001"
              ? [
                  {
                    tipo: "SUSPENSION" as const,
                    numero: "No. 001",
                    fecha: new Date("2026-04-06"),
                    dias: 7,
                    motivo: "Receso de Semana Santa y disponibilidad de la contratista.",
                    archivoUrl: `/contratos/${d.numero}/suspension-001.pdf`,
                  },
                  {
                    tipo: "REINICIO" as const,
                    numero: "No. 001",
                    fecha: new Date("2026-04-13"),
                    motivo: "Reinicio de la ejecucion contractual.",
                  },
                  {
                    tipo: "SUSPENSION" as const,
                    numero: "No. 002",
                    fecha: new Date("2026-07-01"),
                    dias: 30,
                    motivo: "Licencia de maternidad de la contratista.",
                    archivoUrl: `/contratos/${d.numero}/suspension-002.pdf`,
                  },
                  {
                    tipo: "ADICION" as const,
                    numero: "No. 01",
                    fecha: new Date("2026-08-01"),
                    valor: 12_000_000,
                    motivo: "Adicion por ampliacion del portafolio de servicios.",
                    archivoUrl: `/contratos/${d.numero}/adicion-01.pdf`,
                  },
                  {
                    tipo: "PRORROGA" as const,
                    numero: "No. 01",
                    fecha: new Date("2026-08-01"),
                    dias: 60,
                    motivo: "Prorroga por el plazo equivalente a la suspension No. 002.",
                  },
                ]
              : []),
          ],
        },
      },
      include: { actividades: true },
    });
    contratos.push(creado);
  }

  console.log("Radicaciones con checklist");
  const items = await prisma.checklistItem.findMany({
    where: { checklist: { activo: true } },
    include: { checklist: { include: { tipoPersonal: true } } },
    orderBy: { orden: "asc" },
  });

  const defRadicaciones = [
    { numeroContrato: "OPS-2026-001", radicado: "RAD-2026-0001", falto: [] as string[] },
    { numeroContrato: "OPS-2026-002", radicado: "RAD-2026-0002", falto: ["RETHUS"] },
    {
      numeroContrato: "OPS-2026-003",
      radicado: "RAD-2026-0003",
      falto: ["RETHUS", "SEGURIDAD_SOCIAL", "CERTIFICADO"],
    },
  ];

  for (const r of defRadicaciones) {
    const contrato = contratos.find((c) => c.numero === r.numeroContrato);
    if (!contrato) continue;

    const yaExiste = await prisma.radicacion.findUnique({ where: { radicado: r.radicado } });
    if (yaExiste) continue;

    const contratista = await prisma.contratista.findUniqueOrThrow({
      where: { id: contrato.contratistaId },
    });

    const itemsTipo = items.filter((i) => i.checklist.tipoPersonalId === contratista.tipoPersonalId);
    const faltantes = r.falto.length;
    const total = itemsTipo.length || 1;

    await prisma.radicacion.create({
      data: {
        radicado: r.radicado,
        contratista: { connect: { id: contratista.id } },
        estado: faltantes > 0 ? "CON_FALTANTES" : "COMPLETA",
        documentosDetectados: total - faltantes,
        confianzaPromedio: faltantes > 0 ? 78.5 : 94.2,
        evaluaciones: {
          create: {
            contratista: { connect: { id: contratista.id } },
            checklist: { connect: { id: itemsTipo[0].checklistId } },
            evaluado: { connect: { id: talento.id } },
            porcentajeCumplimiento: Math.round(((total - faltantes) / total) * 100),
            estado: faltantes > 0 ? "NO_CUMPLE" : "CUMPLE",
            observaciones:
              faltantes > 0
                ? `Faltan ${faltantes} documento(s) obligatorio(s): ${r.falto.join(", ")}.`
                : "Expediente completo.",
            resultados: {
              create: itemsTipo.map((i) => {
                const falta = r.falto.includes(i.documentoEsperado);
                return {
                  item: { connect: { id: i.id } },
                  encontrado: !falta,
                  estado: falta ? ("FALTA" as const) : ("OK" as const),
                  detalle: falta ? "No se encontró en la carpeta cargada" : null,
                };
              }),
            },
          },
        },
      },
    });
  }

  console.log("Informes y soportes");
  // `horasCertificadas` sólo aplica al contrato OPS-2026-002, que es el unico
  // por horas. Las fechas ya no se inventan con un mes de 28 dias: salen de la
  // base de periodo del contrato.
  const defInformes = [
    {
      numero: "INF-2026-001",
      numeroContrato: "OPS-2026-001",
      periodo: "2026-09",
      ejecucion: 75,
      estado: "VALIDADO" as const,
      soportes: 4,
      valorEjecutado: 8_000_000,
      valorPagado: 8_000_000,
      horasCertificadas: null as number | null,
    },
    {
      numero: "INF-2026-002",
      numeroContrato: "OPS-2026-004",
      periodo: "2026-09",
      ejecucion: 80,
      estado: "EN_REVISION" as const,
      soportes: 3,
      valorEjecutado: 6_000_000,
      valorPagado: 0,
      horasCertificadas: null as number | null,
    },
    {
      // Contrato por horas: se certifican 120 de las 160 del mes.
      // 120 horas x 25.000 por hora = 3.000.000.
      numero: "INF-2026-003",
      numeroContrato: "OPS-2026-002",
      periodo: "2026-10",
      ejecucion: 40,
      estado: "RADICADO" as const,
      soportes: 2,
      valorEjecutado: 3_000_000,
      valorPagado: 0,
      horasCertificadas: 120,
    },
  ];

  const informes = [] as Awaited<ReturnType<typeof prisma.informe.create>>[];
  for (const d of defInformes) {
    const contrato = contratos.find((c) => c.numero === d.numeroContrato);
    if (!contrato) continue;

    const existe = await prisma.informe.findUnique({ where: { numero: d.numero } });
    if (existe) {
      informes.push(existe);
      continue;
    }

    const actividad = await prisma.contratoActividad.findFirst({
      where: { contratoId: contrato.id },
      orderBy: { orden: "asc" },
    });

    // Las fechas salen de la base del contrato: un acta por corte va del 10
    // al 9 del mes siguiente, no del 1 al 28.
    const [anio, mes] = d.periodo.split("-").map(Number);
    const fechas = fechasPeriodo(contrato.basePeriodo as BasePeriodo, anio, mes);

    informes.push(
      await prisma.informe.create({
        data: {
          numero: d.numero,
          contratoId: contrato.id,
          contratistaId: contrato.contratistaId,
          periodo: d.periodo,
          fechaDesde: fechas.desde,
          fechaHasta: fechas.hasta,
          horasCertificadas: d.horasCertificadas,
          rp: contrato.rp,
          rubro: contrato.rubro,
          valorEjecutado: d.valorEjecutado ?? null,
          valorPagado: d.valorPagado ?? null,
          tipo: "PARCIAL",
          descripcion: `Informe de actividades del periodo ${d.periodo}.`,
          porcentajeEjecucion: d.ejecucion,
          estado: d.estado,
          soportes: {
            create: Array.from({ length: d.soportes }).map((_, i) => ({
              ...(actividad && i === 0
                ? { actividad: { connect: { id: actividad.id } } }
                : {}),
              archivoUrl: `/informes/${d.numero}/anexo-${i + 1}.pdf`,
              descripcion: `Anexo ${i + 1}`,
              iaConfianza: i === 0 ? 61.5 : 88,
              // el primer anexo llegó escaneado: hay que OCR-earlo
              origenTexto: i === 0 ? ("OCR" as const) : ("NATIVO" as const),
              iaValidado: i === 0 ? ("INCONSISTENTE" as const) : ("COHERENTE" as const),
            })),
          },
        },
      }),
    );
  }

  console.log("Cuentas de cobro");
  const defCuentas = [
    {
      numero: "CC-2026-001",
      numeroContrato: "OPS-2026-001",
      informe: "INF-2026-001",
      periodo: "2026-09",
      tipo: "PARCIAL" as const,
      valor: 8_000_000,
      ejecucion: 75,
      estado: "VALIDADA" as const,
    },
    {
      numero: "CC-2026-002",
      numeroContrato: "OPS-2026-004",
      informe: "INF-2026-002",
      periodo: "2026-09",
      tipo: "PARCIAL" as const,
      valor: 6_000_000,
      ejecucion: 80,
      estado: "APROBADA_SUPERVISOR" as const,
    },
    {
      // Coincide con lo que certifica el informe: 120 h x 25.000.
      numero: "CC-2026-003",
      numeroContrato: "OPS-2026-002",
      informe: "INF-2026-003",
      periodo: "2026-10",
      tipo: "PARCIAL" as const,
      valor: 3_000_000,
      ejecucion: 40,
      estado: "EN_REVISION" as const,
    },
    {
      numero: "CC-2026-004",
      numeroContrato: "OPS-2026-001",
      informe: "INF-2026-001",
      periodo: "2026-08",
      tipo: "PARCIAL" as const,
      valor: 8_000_000,
      ejecucion: 60,
      estado: "PAGADA" as const,
    },
  ];

  const cuentas = [] as Awaited<ReturnType<typeof prisma.cuentaCobro.create>>[];
  for (const d of defCuentas) {
    const contrato = contratos.find((c) => c.numero === d.numeroContrato);
    const informe = informes.find((i) => i.numero === d.informe);
    if (!contrato || !informe) continue;

    const existe = await prisma.cuentaCobro.findUnique({ where: { numero: d.numero } });
    if (existe) {
      cuentas.push(existe);
      continue;
    }

    const actividad = await prisma.contratoActividad.findFirst({
      where: { contratoId: contrato.id },
      orderBy: { orden: "asc" },
    });

    cuentas.push(
      await prisma.cuentaCobro.create({
        data: {
          numero: d.numero,
          contratoId: contrato.id,
          informeId: informe.id,
          tipo: d.tipo,
          valorCalculado: d.valor,
          porcentajeEjecucion: d.ejecucion,
          estado: d.estado,
          detalles: {
            create: [
              {
                ...(actividad ? { actividad: { connect: { id: actividad.id } } } : {}),
                horas: 40,
                valor: d.valor,
                ejecutado: true,
              },
            ],
          },
        },
      }),
    );
  }

  console.log("Actas");
  const BASE_LEGAL =
    "Contrato de prestacion de servicios profesional y de apoyo a la gestion del numeral 3 del " +
    "articulo 32 de la Ley 80 de 1993: no genera vinculacion laboral ni prestaciones sociales. " +
    "La seguridad social se acredita conforme al articulo 244 de la Ley 1955 de 2019. " +
    "Se expide en cumplimiento del artico 37 del Acuerdo 004 del 18 de julio de 2022, " +
    "Manual de Contratacion de la E.S.E. Hospital Local de Tauramena.";

  const defActas = [
    {
      numero: "ACTA-2026-001",
      cuenta: "CC-2026-004",
      estado: "FIRMADA" as const,
      ejecucion: 60,
      valor: 8_000_000,
      valorLetras: "OCHO MILLONES DE PESOS M/CTE",
      contenido:
        "Se deja constancia de la ejecucion del 60% de las actividades del contrato OPS-2026-001 durante el periodo de agosto de 2026.",
      observaciones:
        "Sin observaciones. Se deja constancia de que el contratista se encuentra a paz y salvo con la E.S.E.",
      firmas: [
        { orden: 1, nombre: "Milayev Gonzalez Rodriguez", cargo: "Gerente" },
        { orden: 2, nombre: "Jorge Luis Montiel Sterling", cargo: "Contratista" },
        { orden: 3, nombre: "Yaneth Esperanza Moreno Mora", cargo: "Subgerente - Supervisora" },
        { orden: 4, nombre: "Mario Herrera", cargo: "Asesor juridico externo" },
      ],
    },
    {
      numero: "ACTA-2026-002",
      cuenta: "CC-2026-001",
      estado: "GENERADA_IA" as const,
      ejecucion: 75,
      valor: 8_000_000,
      valorLetras: "OCHO MILLONES DE PESOS M/CTE",
      contenido:
        "Borrador generado por IA a partir del informe INF-2026-001 y la cuenta de cobro CC-2026-001. Requiere revision del supervisor antes de firmar.",
      observaciones:
        "El anexo 1 del informe no cuadra con las horas declaradas. Confirmar antes de firmar.",
      firmas: [
        { orden: 1, nombre: "Milayev Gonzalez Rodriguez", cargo: "Gerente" },
        { orden: 2, nombre: "Andres Felipe Mendoza Calderon", cargo: "Contratista" },
        { orden: 3, nombre: "Yaneth Esperanza Moreno Mora", cargo: "Subgerente - Supervisora" },
      ],
    },
    {
      // Contrato por horas: 120 de las 160 del mes. Es el acta que prueba que
      // el prorrateo se imprime y no se paga mes completo por accidente.
      numero: "ACTA-2026-003",
      cuenta: "CC-2026-003",
      estado: "GENERADA_IA" as const,
      ejecucion: 40,
      valor: 3_000_000,
      valorLetras: "TRES MILLONES DE PESOS M/CTE",
      contenido:
        "Se certifican 120 horas cumplidas de las 160 horas del mes, de un total de 1.920 horas contratadas, " +
        "para el periodo de octubre de 2026, conforme a la clausula de pago del contrato OPS-2026-002.",
      observaciones:
        "Liquidacion proporcional a horas cumplidas (120 h x $25.000 = $3.000.000). " +
        "El contratista allego planilla de seguridad social del periodo.",
      firmas: [
        { orden: 1, nombre: "Milayev Gonzalez Rodriguez", cargo: "Gerente" },
        { orden: 2, nombre: "Luz Dary Perez Becerra", cargo: "Contratista" },
        { orden: 3, nombre: "Yaneth Esperanza Moreno Mora", cargo: "Subgerente - Supervisora" },
      ],
    },
  ];

  for (const d of defActas) {
    const cuenta = cuentas.find((c) => c.numero === d.cuenta);
    if (!cuenta) continue;

    const yaExiste = await prisma.acta.findUnique({ where: { numero: d.numero } });
    if (yaExiste) continue;

    await prisma.acta.create({
      data: {
        numero: d.numero,
        cuentaCobroId: cuenta.id,
        contratoId: cuenta.contratoId,
        supervisorId: supervisor.id,
        contenido: d.contenido,
        porcentajeEjecucion: d.ejecucion,
        valorPagado: d.valor,
        valorLetras: d.valorLetras,
        baseLegal: BASE_LEGAL,
        observacionesSupervisor: d.observaciones,
        estado: d.estado,
        archivoUrl: d.estado === "FIRMADA" ? `/actas/${d.numero}.pdf` : null,
        firmas: {
          create: d.firmas.map((f) => ({
            ...f,
            firmado: d.estado === "FIRMADA",
            fechaFirma: d.estado === "FIRMADA" ? new Date("2026-09-05") : null,
          })),
        },
        validaciones: {
          create: {
            rol: "SUPERVISOR",
            usuarioId: supervisor.id,
            decision: d.estado === "FIRMADA" ? ("APRUEBA" as const) : ("OBSERVA" as const),
            comentario:
              d.estado === "FIRMADA"
                ? "Sin observaciones. Procede al pago."
                : "Pendiente confirmar el anexo 1 del informe.",
          },
        },
      },
    });
  }

  console.log("Aportes de seguridad social (40%)");
  // Regla: el contratista debe sustentar el 40% de lo cobrado, y cada acta
  // la controla antes de firmarse. Ver lib/seguridad-social/cumplimiento.ts.
  //
  // Los cuatro casos están puestos a propósito, y cada uno cae donde se puede
  // ver: el VERIFICADO del documento 80123456 hace cumplir el acta de
  // septiembre del contrato OPS-2026-001; el PENDIENTE del 52987654 es el que
  // hace fallar el acta por horas de octubre, advirtiendo que si se revisa
  // cubre el faltante; el RECHAZADO y el otro VERIFICADO quedan en contratos
  // sin acta para que se vean en su expediente.
  //
  // En todos los casos `valorTotal` es exactamente la suma del detalle: si no
  // lo fuera, `validarPlanilla` lo marcaria, que es justamente el control.
  const defAportes = [
    {
      // Cumple: 40% de los 8.000.000 del cobro es 3.200.000 y aqui se
      // acreditan 3.224.560. IBC 8.500.000 x 37,936% total de tarifas.
      documento: "80123456",
      periodo: "2026-09",
      periodoSalud: "2026-09",
      periodoPensionArl: "2026-09",
      planillaNumero: "2026-09-0001122",
      plataforma: "APORTES_EN_LINEA" as const,
      banco: "BANCOLOMBIA",
      valorTotal: 3_224_560,
      estado: "VERIFICADO" as const,
      detalle: [
        { tipo: "PENSION" as const, entidad: "PORVENIR", codigo: "230301", nit: "8002248088", dias: 30, ibc: 8_500_000, tarifa: 16, valor: 1_360_000 },
        { tipo: "SALUD" as const, entidad: "NUEVA E.P.S.", codigo: "EPS037", nit: "9001562642", dias: 30, ibc: 8_500_000, tarifa: 12.5, valor: 1_062_500 },
        { tipo: "RIESGOS" as const, entidad: "POSITIVA COMPAÑIA DE SEGUROS", codigo: "14-23", nit: "8600111536", dias: 30, ibc: 8_500_000, tarifa: 2.436, valor: 207_060 },
        { tipo: "CCF" as const, entidad: "COMPENSAR", codigo: "237", nit: "8904800471", dias: 30, ibc: 8_500_000, tarifa: 4, valor: 340_000 },
        { tipo: "PARAFISCALES" as const, entidad: "ICBF", codigo: "ICBF", nit: "8999990424", dias: 30, ibc: 8_500_000, tarifa: 3, valor: 255_000 },
      ],
    },
    {
      // No cumple todavia: el acta por horas de octubre exige 1.200.000 y
      // esto son 1.213.952, pero SIN VERIFICAR. Es el caso que mas se repite
      // en el hospital: el contratista pago, pero nadie reviso la planilla,
      // y el acta no puede firmarse con un pago sin validar.
      documento: "52987654",
      periodo: "2026-10",
      periodoSalud: "2026-10",
      // pago pensión/ARL con atraso: corresponde al mes anterior
      periodoPensionArl: "2026-09",
      planillaNumero: "2026-10-0003344",
      plataforma: "APORTES_EXPRESS" as const,
      banco: "DAVIVIENDA",
      valorTotal: 1_213_952,
      estado: "PENDIENTE" as const,
      detalle: [
        { tipo: "PENSION" as const, entidad: "PROTECCION", codigo: "230302", nit: "8301159138", dias: 30, ibc: 3_200_000, tarifa: 16, valor: 512_000 },
        { tipo: "SALUD" as const, entidad: "SANITAS", codigo: "EPS008", nit: "8300710537", dias: 30, ibc: 3_200_000, tarifa: 12.5, valor: 400_000 },
        { tipo: "RIESGOS" as const, entidad: "ARL SURA", codigo: "14-11", nit: "8904800471", dias: 30, ibc: 3_200_000, tarifa: 2.436, valor: 77_952 },
        { tipo: "CCF" as const, entidad: "COMFACASANARE", codigo: "244", nit: "8918560580", dias: 30, ibc: 3_200_000, tarifa: 4, valor: 128_000 },
        { tipo: "PARAFISCALES" as const, entidad: "ICBF", codigo: "ICBF", nit: "8999990424", dias: 30, ibc: 3_200_000, tarifa: 3, valor: 96_000 },
      ],
    },
    {
      // Rechazada: el IBC declarado (6.000.000) no se sostiene contra el
      // contrato, y ademas no alcanza el 40%. No cuenta para nada.
      documento: "43765218",
      periodo: "2026-09",
      planillaNumero: "2026-09-0009012",
      plataforma: "PSE" as const,
      banco: "BOGOTA",
      valorTotal: 2_276_160,
      estado: "RECHAZADO" as const,
      observaciones:
        "IBC declarado de $6.000.000 sin soporte frente al cobro del mes. Rechazada hasta que " +
        "el contratista allegue el certificado de afiliación con el IBC real.",
      detalle: [
        { tipo: "PENSION" as const, entidad: "COLPENSIONES", codigo: "230300", nit: "8301159138", dias: 30, ibc: 6_000_000, tarifa: 16, valor: 960_000 },
        { tipo: "SALUD" as const, entidad: "NUEVA E.P.S.", codigo: "EPS037", nit: "9001562642", dias: 30, ibc: 6_000_000, tarifa: 12.5, valor: 750_000 },
        { tipo: "RIESGOS" as const, entidad: "POSITIVA COMPAÑIA DE SEGUROS", codigo: "14-23", nit: "8600111536", dias: 30, ibc: 6_000_000, tarifa: 2.436, valor: 146_160 },
        { tipo: "CCF" as const, entidad: "COMFACASANARE", codigo: "244", nit: "8918560580", dias: 30, ibc: 6_000_000, tarifa: 4, valor: 240_000 },
        { tipo: "PARAFISCALES" as const, entidad: "ICBF", codigo: "ICBF", nit: "8999990424", dias: 30, ibc: 6_000_000, tarifa: 3, valor: 180_000 },
      ],
    },
    {
      // Verificada de un mes ya cerrado. Su contrato no tiene acta todavia,
      // pero sirve para ver el estado VERIFICADO en el expediente.
      documento: "1003804743",
      periodo: "2026-08",
      periodoSalud: "2026-08",
      periodoPensionArl: "2026-08",
      planillaNumero: "2026-08-0001234",
      plataforma: "APORTES_EN_LINEA" as const,
      banco: "BANCOLOMBIA",
      valorTotal: 3_034_880,
      estado: "VERIFICADO" as const,
      detalle: [
        { tipo: "PENSION" as const, entidad: "PORVENIR", codigo: "230301", nit: "8002248088", dias: 30, ibc: 8_000_000, tarifa: 16, valor: 1_280_000 },
        { tipo: "SALUD" as const, entidad: "NUEVA E.P.S.", codigo: "EPS037", nit: "9001562642", dias: 30, ibc: 8_000_000, tarifa: 12.5, valor: 1_000_000 },
        { tipo: "RIESGOS" as const, entidad: "POSITIVA COMPAÑIA DE SEGUROS", codigo: "14-23", nit: "8600111536", dias: 30, ibc: 8_000_000, tarifa: 2.436, valor: 194_880 },
        { tipo: "CCF" as const, entidad: "COMPENSAR", codigo: "237", nit: "8904800471", dias: 30, ibc: 8_000_000, tarifa: 4, valor: 320_000 },
        { tipo: "PARAFISCALES" as const, entidad: "ICBF", codigo: "ICBF", nit: "8999990424", dias: 30, ibc: 8_000_000, tarifa: 3, valor: 240_000 },
      ],
    },
  ];

  for (const a of defAportes) {
    const contratista = await prisma.contratista.findUnique({
      where: { documento: a.documento },
    });
    if (!contratista) continue;

    const { detalle, ...resto } = a;
    const { documento, ...aporteDatos } = resto;

    const yaExiste = await prisma.aporteSeguridadSocial.findFirst({
      where: {
        contratistaId: contratista.id,
        periodo: aporteDatos.periodo,
        planillaNumero: aporteDatos.planillaNumero,
      },
    });
    if (yaExiste) continue;

    await prisma.aporteSeguridadSocial.create({
      data: {
        ...aporteDatos,
        contratista: { connect: { id: contratista.id } },
        fechaPago: new Date(`${aporteDatos.periodo}-28`),
        archivoUrl: `/aportes/${contratista.id}/${aporteDatos.periodo}.pdf`,
        validadoPor_: aporteDatos.estado === "VERIFICADO" ? { connect: { id: talento.id } } : undefined,
        detalle: { create: detalle },
      },
    });
  }

  console.log("Alertas");
  const alertas = [
    {
      tipo: "DOCUMENTO_POR_VENCER",
      entidad: "CONTRATISTA",
      entidadId: contratistas[1].id,
      mensaje: "Certificado ARL de Sandra Milena Ospino vence en 30 dias.",
      severidad: "INFO" as const,
    },
    {
      tipo: "DOCUMENTO_POR_VENCER",
      entidad: "CONTRATISTA",
      entidadId: contratistas[1].id,
      mensaje: "Certificado EPS de Luz Dary Perez Guzman ya vencio.",
      severidad: "ALTA" as const,
    },
    {
      tipo: "CONTRATO_POR_VENCER",
      entidad: "CONTRATO",
      entidadId: contratos[0]?.id ?? null,
      mensaje: "El contrato OPS-2026-001 vence en 45 dias.",
      severidad: "INFO" as const,
    },
    {
      tipo: "CUENTA_PENDIENTE",
      entidad: "CONTRATISTA",
      entidadId: contratistas[2].id,
      mensaje:
        "Jorge Luis Montiel tiene el expediente incompleto: faltan 3 documentos.",
      severidad: "ALTA" as const,
    },
    {
      tipo: "DOCUMENTO_ILEGIBLE",
      entidad: "CONTRATISTA",
      entidadId: contratistas[2].id,
      mensaje:
        "El certificado de experiencia de Jorge Luis Montiel llego escaneado ilegible.",
      severidad: "MEDIA" as const,
    },
    {
      tipo: "APORTE_NO_CUADRA",
      entidad: "CONTRATISTA",
      entidadId: contratistas[3]?.id ?? null,
      mensaje:
        "La planilla de seguridad social de Sandra Milena Ospino no cubre el 40% exigido del periodo 2026-09.",
      severidad: "ALTA" as const,
    },
    {
      tipo: "ACTA_PENDIENTE",
      entidad: "ACTA",
      entidadId: null,
      mensaje: "Hay 1 acta generada por IA esperando revision del supervisor.",
      severidad: "MEDIA" as const,
    },
    {
      tipo: "SOPORTE_INCONSISTENTE",
      entidad: "INFORME",
      entidadId: informes[0]?.id ?? null,
      mensaje:
        "El anexo 1 del informe INF-2026-001 no cuadra con las horas declaradas.",
      severidad: "MEDIA" as const,
    },
  ];

  for (const a of alertas) {
    if (!a.mensaje) continue;
    const yaExiste = await prisma.alerta.findFirst({ where: { mensaje: a.mensaje } });
    if (!yaExiste) await prisma.alerta.create({ data: a });
  }

  const [roles, tipos, checklists, itemsDb, contratistasDb, documentosDb, contratosDb,
    radicacionesDb, informesDb, soportesDb, cuentasDb, actasDb, aportesDb, alertasDb] =
    await Promise.all([
      prisma.rol.count(),
      prisma.tipoPersonal.count(),
      prisma.checklist.count(),
      prisma.checklistItem.count(),
      prisma.contratista.count(),
      prisma.contratistaDocumento.count(),
      prisma.contrato.count(),
      prisma.radicacion.count(),
      prisma.informe.count(),
      prisma.informeSoporte.count(),
      prisma.cuentaCobro.count(),
      prisma.acta.count(),
      prisma.aporteSeguridadSocial.count(),
      prisma.alerta.count(),
    ]);

  console.log("\nSeed completado");
  console.table({
    roles,
    tipos_personal: tipos,
    checklists,
    checklist_items: itemsDb,
    contratistas: contratistasDb,
    documentos: documentosDb,
    contratos: contratosDb,
    radicaciones: radicacionesDb,
    informes: informesDb,
    informe_soportes: soportesDb,
    cuentas_cobro: cuentasDb,
    actas: actasDb,
    aportes_seguridad: aportesDb,
    alertas: alertasDb,
  });
  console.log(`\nUsuario demo:  admin@tauramena.gov.co  /  ${CONTRASENA_DEMO}`);
}

main()
  .catch((e) => {
    console.error("Fallo el seed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
