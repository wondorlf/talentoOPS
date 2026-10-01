-- ============================================================================
--  TalentoOPS IA — Datos semilla
--  Roles, tipos de personal y checklists diferenciados
-- ============================================================================
USE talentops;

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------
INSERT INTO roles (codigo, nombre) VALUES
  ('CONTRATISTA','Contratista OPS'),
  ('SECRETARIA','Secretaría'),
  ('TALENTO_HUMANO','Talento Humano'),
  ('SUPERVISOR','Supervisor de contrato'),
  ('JURIDICO','Jurídico'),
  ('GERENCIA','Gerencia'),
  ('ADMIN','Administrador del sistema');

-- ---------------------------------------------------------------------------
-- Tipos de personal
-- ---------------------------------------------------------------------------
INSERT INTO tipo_personal (codigo, nombre, descripcion) VALUES
  ('MEDICO','Personal médico','Profesionales de la salud con título médico y registro RETHUS'),
  ('ASISTENCIAL','Personal asistencial','Auxiliares y técnicos que apoyan la atención (enfermería auxiliar, etc.)'),
  ('ADMINISTRATIVO','Personal profesional administrativo','Profesionales de apoyo administrativo, financiero y jurídico');

-- ---------------------------------------------------------------------------
-- CHECKLIST 1 — PERSONAL MÉDICO
-- ---------------------------------------------------------------------------
INSERT INTO checklists (tipo_personal_id, nombre, modalidad)
VALUES ((SELECT id FROM tipo_personal WHERE codigo='MEDICO'), 'Checklist Personal Médico', 'TODAS');

SET @chk_med = LAST_INSERT_ID();

INSERT INTO checklist_item (checklist_id, orden, nombre, documento_esperado, obligatorio, requiere_vencimiento) VALUES
  (@chk_med, 1,  'Hoja de vida',                          'HOJA_DE_VIDA',   1, 0),
  (@chk_med, 2,  'Cédula de ciudadanía',                  'CEDULA',         1, 0),
  (@chk_med, 3,  'Título de médico',                      'TITULO',         1, 0),
  (@chk_med, 4,  'Registro único RETHUS',                 'RETHUS',         1, 1),
  (@chk_med, 5,  'Tarjeta profesional / resolución',      'RESOLUCION',     1, 0),
  (@chk_med, 6,  'Diploma de especialidad (si aplica)',   'ESPECIALIDAD',   0, 0),
  (@chk_med, 7,  'Certificado de afiliación EPS',         'EPS',            1, 1),
  (@chk_med, 8,  'Certificado ARL vigente',               'ARL',            1, 1),
  (@chk_med, 9,  'Póliza de responsabilidad civil',       'POLIZA',         1, 1),
  (@chk_med, 10, 'Certificados de experiencia',           'CERTIFICADO',    1, 0),
  (@chk_med, 11, 'Certificado de aseguramiento (Fondo)',  'SEGURIDAD_SOCIAL',1, 1),
  (@chk_med, 12, 'Certificado de curso de soporte vital', 'CURSO',          0, 1);

-- ---------------------------------------------------------------------------
-- CHECKLIST 2 — PERSONAL ASISTENCIAL
-- ---------------------------------------------------------------------------
INSERT INTO checklists (tipo_personal_id, nombre, modalidad)
VALUES ((SELECT id FROM tipo_personal WHERE codigo='ASISTENCIAL'), 'Checklist Personal Asistencial', 'TODAS');

SET @chk_asi = LAST_INSERT_ID();

INSERT INTO checklist_item (checklist_id, orden, nombre, documento_esperado, obligatorio, requiere_vencimiento) VALUES
  (@chk_asi, 1, 'Hoja de vida',                          'HOJA_DE_VIDA',   1, 0),
  (@chk_asi, 2, 'Cédula de ciudadanía',                  'CEDULA',         1, 0),
  (@chk_asi, 3, 'Diploma técnico o auxiliar',            'TITULO',         1, 0),
  (@chk_asi, 4, 'Certificado de afiliación EPS',         'EPS',            1, 1),
  (@chk_asi, 5, 'Certificado ARL vigente',               'ARL',            1, 1),
  (@chk_asi, 6, 'Certificados de experiencia',           'CERTIFICADO',    1, 0),
  (@chk_asi, 7, 'Certificado de aseguramiento (Fondo)',  'SEGURIDAD_SOCIAL',1, 1),
  (@chk_asi, 8, 'Curso de bioseguridad',                 'CURSO',          1, 1),
  (@chk_asi, 9, 'Certificado de vacunación (si aplica)', 'VACUNACION',     0, 1);

-- ---------------------------------------------------------------------------
-- CHECKLIST 3 — PERSONAL PROFESIONAL ADMINISTRATIVO
-- ---------------------------------------------------------------------------
INSERT INTO checklists (tipo_personal_id, nombre, modalidad)
VALUES ((SELECT id FROM tipo_personal WHERE codigo='ADMINISTRATIVO'), 'Checklist Personal Profesional Administrativo', 'TODAS');

SET @chk_adm = LAST_INSERT_ID();

INSERT INTO checklist_item (checklist_id, orden, nombre, documento_esperado, obligatorio, requiere_vencimiento) VALUES
  (@chk_adm, 1, 'Hoja de vida',                          'HOJA_DE_VIDA',   1, 0),
  (@chk_adm, 2, 'Cédula de ciudadanía',                  'CEDULA',         1, 0),
  (@chk_adm, 3, 'Título profesional',                    'TITULO',         1, 0),
  (@chk_adm, 4, 'Tarjeta profesional (si aplica)',       'RESOLUCION',     0, 0),
  (@chk_adm, 5, 'Certificado de afiliación EPS',         'EPS',            1, 1),
  (@chk_adm, 6, 'Certificado ARL vigente',               'ARL',            1, 1),
  (@chk_adm, 7, 'Certificados de experiencia',           'CERTIFICADO',    1, 0),
  (@chk_adm, 8, 'Póliza de responsabilidad civil',       'POLIZA',         1, 1),
  (@chk_adm, 9, 'Certificado de aseguramiento (Fondo)',  'SEGURIDAD_SOCIAL',1, 1),
  (@chk_adm, 10, 'Certificado de antecedentes judiciales','ANTECEDENTES',  1, 1);

-- ---------------------------------------------------------------------------
-- Plantillas generadas por IA (ejemplo)
-- ---------------------------------------------------------------------------
INSERT INTO ia_plantilla (tipo, nombre, contenido, publicado) VALUES
  ('ACTA','Acta de supervisión OPS',
   'ACTA No. {{numero}} — CONTRATO {{contrato_numero}} | Contratista: {{contratista}} | Modalidad: {{modalidad}} | Período: {{periodo}} | % Ejecución: {{ejecucion}} | Valor: {{valor}} | Observaciones: {{observaciones}}',
   1),
  ('CUENTA_COBRO','Cuenta de cobro OPS',
   'CUENTA DE COBRO No. {{numero}} | Contrato: {{contrato_numero}} | Período: {{periodo}} | Actividades y soportes adjuntos | Valor a pagar: {{valor}}',
   1);
