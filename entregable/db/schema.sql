-- ============================================================================
--  TalentoOPS IA — Esquema de base de datos (MariaDB 11)
--  Gestión y automatización del talento humano por contratos OPS
--  Hospital de Tauramena, Casanare
-- ============================================================================

CREATE DATABASE IF NOT EXISTS talentops
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE talentops;

-- ---------------------------------------------------------------------------
-- 1. SEGURIDAD Y USUARIOS
-- ---------------------------------------------------------------------------
CREATE TABLE roles (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo        VARCHAR(40)  NOT NULL UNIQUE,   -- CONTRATISTA, SECRETARIA, TALENTO_HUMANO, SUPERVISOR, JURIDICO, GERENCIA, ADMIN
  nombre        VARCHAR(80)  NOT NULL,
  activo        TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE usuarios (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombres       VARCHAR(120) NOT NULL,
  apellidos     VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  documento     VARCHAR(30)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  activo        TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE usuario_rol (
  usuario_id    BIGINT UNSIGNED NOT NULL,
  rol_id        INT UNSIGNED    NOT NULL,
  PRIMARY KEY (usuario_id, rol_id),
  CONSTRAINT fk_ur_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_ur_rol     FOREIGN KEY (rol_id)     REFERENCES roles(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 2. TERCEROS (CONTRATISTAS) Y TIPO DE PERSONAL
-- ---------------------------------------------------------------------------
CREATE TABLE tipo_personal (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo        VARCHAR(40) NOT NULL UNIQUE,   -- MEDICO, ASISTENCIAL, ADMINISTRATIVO
  nombre        VARCHAR(80) NOT NULL,
  descripcion   VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE contratistas (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id    BIGINT UNSIGNED NULL,
  tipo_personal_id INT UNSIGNED NOT NULL,
  nombres       VARCHAR(120) NOT NULL,
  apellidos     VARCHAR(120) NOT NULL,
  documento     VARCHAR(30)  NOT NULL UNIQUE,
  profesion     VARCHAR(120) NULL,
  especialidad  VARCHAR(120) NULL,
  telefono      VARCHAR(40)  NULL,
  email         VARCHAR(160) NULL,
  estado        ENUM('EN_VERIFICACION','APROBADO','RECHAZADO','INACTIVO') NOT NULL DEFAULT 'EN_VERIFICACION',
  activo        TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cont_usuario FOREIGN KEY (usuario_id)       REFERENCES usuarios(id),
  CONSTRAINT fk_cont_tipo    FOREIGN KEY (tipo_personal_id) REFERENCES tipo_personal(id)
) ENGINE=InnoDB;

-- Documentos que la IA clasifica y extrae de la carpeta escaneada
CREATE TABLE contratista_documento (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contratista_id BIGINT UNSIGNED NOT NULL,
  tipo_documento VARCHAR(60)  NOT NULL,   -- CEDULA, RETHUS, TITULO, POLIZA, ARL, EPS, CERTIFICADO, HOJA_DE_VIDA, ...
  archivo_url   VARCHAR(500) NOT NULL,
  fecha_expedicion DATE NULL,
  fecha_vencimiento DATE NULL,
  ia_confianza  DECIMAL(5,2) NULL,        -- % de confianza de la clasificación
  ia_texto_extraido LONGTEXT NULL,
  estado        ENUM('PENDIENTE','VALIDADO','RECHAZADO','VENCIDO','ILEGIBLE') NOT NULL DEFAULT 'PENDIENTE',
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdoc_contratista FOREIGN KEY (contratista_id) REFERENCES contratistas(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 3. PRECONTRACTUAL — CHECKLISTS DIFERENCIADOS
-- ---------------------------------------------------------------------------
CREATE TABLE checklists (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo_personal_id INT UNSIGNED NOT NULL,
  nombre        VARCHAR(120) NOT NULL,
  modalidad     ENUM('HORAS','ACTIVIDADES','MONTO_FIJO','TODAS') NOT NULL DEFAULT 'TODAS',
  version       INT NOT NULL DEFAULT 1,
  generado_por_ia TINYINT(1) NOT NULL DEFAULT 0,
  activo        TINYINT(1) NOT NULL DEFAULT 1,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chk_tipo FOREIGN KEY (tipo_personal_id) REFERENCES tipo_personal(id)
) ENGINE=InnoDB;

CREATE TABLE checklist_item (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  checklist_id  INT UNSIGNED NOT NULL,
  orden         INT NOT NULL DEFAULT 1,
  nombre        VARCHAR(160) NOT NULL,
  documento_esperado VARCHAR(60) NOT NULL,   -- tipo_documento esperado
  obligatorio   TINYINT(1) NOT NULL DEFAULT 1,
  requiere_vencimiento TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_chi_chk FOREIGN KEY (checklist_id) REFERENCES checklists(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE checklist_evaluacion (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contratista_id BIGINT UNSIGNED NOT NULL,
  checklist_id  INT UNSIGNED NOT NULL,
  evaluado_por  BIGINT UNSIGNED NULL,
  porcentaje_cumplimiento DECIMAL(5,2) NOT NULL DEFAULT 0,
  estado        ENUM('PENDIENTE','CUMPLE','CUMPLE_CON_OBSERVACIONES','NO_CUMPLE') NOT NULL DEFAULT 'PENDIENTE',
  observaciones TEXT NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ce_contratista FOREIGN KEY (contratista_id) REFERENCES contratistas(id),
  CONSTRAINT fk_ce_chk         FOREIGN KEY (checklist_id)  REFERENCES checklists(id)
) ENGINE=InnoDB;

CREATE TABLE checklist_resultado (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  evaluacion_id BIGINT UNSIGNED NOT NULL,
  item_id       INT UNSIGNED NOT NULL,
  encontrado    TINYINT(1) NOT NULL DEFAULT 0,
  estado        ENUM('OK','FALTA','VENCIDO','ILEGIBLE','DUDOSO') NOT NULL,
  detalle       VARCHAR(255) NULL,
  CONSTRAINT fk_cr_eval FOREIGN KEY (evaluacion_id) REFERENCES checklist_evaluacion(id) ON DELETE CASCADE,
  CONSTRAINT fk_cr_item FOREIGN KEY (item_id)       REFERENCES checklist_item(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 4. CONTRACTUAL
-- ---------------------------------------------------------------------------
CREATE TABLE contratos (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero        VARCHAR(60) NOT NULL UNIQUE,
  contratista_id BIGINT UNSIGNED NOT NULL,
  supervisor_id BIGINT UNSIGNED NULL,
  objeto        VARCHAR(500) NOT NULL,
  modalidad     ENUM('HORAS','ACTIVIDADES','MONTO_FIJO') NOT NULL,
  valor_total   DECIMAL(14,2) NOT NULL,
  valor_hora    DECIMAL(14,2) NULL,
  horas_contratadas DECIMAL(8,2) NULL,
  fecha_inicio  DATE NOT NULL,
  fecha_fin     DATE NOT NULL,
  estado        ENUM('BORRADOR','EN_EJECUCION','SUSPENDIDO','TERMINADO','LIQUIDADO') NOT NULL DEFAULT 'BORRADOR',
  poliza_url    VARCHAR(500) NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ctr_contratista FOREIGN KEY (contratista_id) REFERENCES contratistas(id),
  CONSTRAINT fk_ctr_supervisor  FOREIGN KEY (supervisor_id)  REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE contrato_actividad (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contrato_id   BIGINT UNSIGNED NOT NULL,
  descripcion   VARCHAR(300) NOT NULL,
  orden         INT NOT NULL DEFAULT 1,
  peso          DECIMAL(6,2) NOT NULL DEFAULT 1,   -- peso relativo para el % de ejecución
  meta_horas    DECIMAL(8,2) NULL,
  CONSTRAINT fk_ca_ctr FOREIGN KEY (contrato_id) REFERENCES contratos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 5. EJECUCIÓN — INFORMES Y CUENTAS DE COBRO
-- ---------------------------------------------------------------------------
CREATE TABLE informes (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contrato_id   BIGINT UNSIGNED NOT NULL,
  contratista_id BIGINT UNSIGNED NOT NULL,
  periodo       CHAR(7) NOT NULL,               -- 'YYYY-MM'
  tipo          ENUM('PARCIAL','FINAL') NOT NULL DEFAULT 'PARCIAL',
  descripcion   TEXT NULL,
  porcentaje_ejecucion DECIMAL(5,2) NULL,        -- calculado
  estado        ENUM('BORRADOR','RADICADO','EN_REVISION','VALIDADO','RECHAZADO') NOT NULL DEFAULT 'BORRADOR',
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inf_ctr  FOREIGN KEY (contrato_id)    REFERENCES contratos(id),
  CONSTRAINT fk_inf_cont FOREIGN KEY (contratista_id) REFERENCES contratistas(id)
) ENGINE=InnoDB;

CREATE TABLE informe_soporte (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  informe_id    BIGINT UNSIGNED NOT NULL,
  actividad_id  BIGINT UNSIGNED NULL,
  archivo_url   VARCHAR(500) NOT NULL,
  descripcion   VARCHAR(255) NULL,
  fecha_actividad DATE NULL,
  ia_texto_extraido LONGTEXT NULL,
  ia_validado   ENUM('PENDIENTE','COHERENTE','INCONSISTENTE') NOT NULL DEFAULT 'PENDIENTE',
  CONSTRAINT fk_isp_inf FOREIGN KEY (informe_id)   REFERENCES informes(id) ON DELETE CASCADE,
  CONSTRAINT fk_isp_act FOREIGN KEY (actividad_id) REFERENCES contrato_actividad(id)
) ENGINE=InnoDB;

CREATE TABLE cuentas_cobro (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero        VARCHAR(60) NOT NULL UNIQUE,
  contrato_id   BIGINT UNSIGNED NOT NULL,
  informe_id    BIGINT UNSIGNED NOT NULL,
  tipo          ENUM('PARCIAL','FINAL') NOT NULL DEFAULT 'PARCIAL',
  valor_calculado DECIMAL(14,2) NOT NULL DEFAULT 0,
  porcentaje_ejecucion DECIMAL(5,2) NOT NULL DEFAULT 0,
  estado        ENUM('GENERADA','EN_REVISION','APROBADA_SUPERVISOR','VALIDADA','PAGADA','RECHAZADA') NOT NULL DEFAULT 'GENERADA',
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cc_ctr FOREIGN KEY (contrato_id) REFERENCES contratos(id),
  CONSTRAINT fk_cc_inf FOREIGN KEY (informe_id)  REFERENCES informes(id)
) ENGINE=InnoDB;

CREATE TABLE cuenta_cobro_detalle (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cuenta_cobro_id BIGINT UNSIGNED NOT NULL,
  actividad_id  BIGINT UNSIGNED NULL,
  horas         DECIMAL(8,2) NULL,
  valor         DECIMAL(14,2) NOT NULL DEFAULT 0,
  ejecutado     TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_ccd_cc  FOREIGN KEY (cuenta_cobro_id) REFERENCES cuentas_cobro(id) ON DELETE CASCADE,
  CONSTRAINT fk_ccd_act FOREIGN KEY (actividad_id)    REFERENCES contrato_actividad(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 6. POSCONTRACTUAL — ACTAS
-- ---------------------------------------------------------------------------
CREATE TABLE actas (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero        VARCHAR(60) NOT NULL UNIQUE,
  cuenta_cobro_id BIGINT UNSIGNED NOT NULL,
  contrato_id   BIGINT UNSIGNED NOT NULL,
  supervisor_id BIGINT UNSIGNED NULL,
  contenido     LONGTEXT NULL,                 -- acta prellenada por IA (editable)
  porcentaje_ejecucion DECIMAL(5,2) NULL,
  valor_pagado  DECIMAL(14,2) NULL,
  observaciones TEXT NULL,
  estado        ENUM('BORRADOR','GENERADA_IA','EN_REVISION','FIRMADA','ARCHIVADA') NOT NULL DEFAULT 'BORRADOR',
  archivo_url   VARCHAR(500) NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_act_cc  FOREIGN KEY (cuenta_cobro_id) REFERENCES cuentas_cobro(id),
  CONSTRAINT fk_act_ctr FOREIGN KEY (contrato_id)     REFERENCES contratos(id),
  CONSTRAINT fk_act_sup FOREIGN KEY (supervisor_id)   REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE acta_validacion (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  acta_id       BIGINT UNSIGNED NOT NULL,
  rol           VARCHAR(40) NOT NULL,           -- SUPERVISOR, JURIDICO, TALENTO_HUMANO
  usuario_id    BIGINT UNSIGNED NULL,
  decision      ENUM('APRUEBA','RECHAZA','OBSERVA') NOT NULL,
  comentario    TEXT NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_av_act FOREIGN KEY (acta_id) REFERENCES actas(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 7. IA — ANÁLISIS, PATRONES Y PLANTILLAS
-- ---------------------------------------------------------------------------
CREATE TABLE ia_analisis (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entidad       VARCHAR(40) NOT NULL,          -- HOJA_DE_VIDA, CHECKLIST, INFORME, ACTA
  entidad_id    BIGINT UNSIGNED NOT NULL,
  tipo_analisis VARCHAR(60) NOT NULL,          -- CLASIFICACION, PATRONES, COHERENCIA, RIESGO, RESUMEN
  modelo        VARCHAR(80) NULL,
  puntaje       DECIMAL(5,2) NULL,
  resultado     JSON NULL,
  resumen       TEXT NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ia_entidad (entidad, entidad_id)
) ENGINE=InnoDB;

CREATE TABLE ia_patron (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contratista_id BIGINT UNSIGNED NULL,
  tipo          VARCHAR(60) NOT NULL,          -- EXPERIENCIA_SOLAPADA, TITULO_NO_VERIFICABLE, PERFIL_DUPLICADO, ...
  severidad     ENUM('BAJA','MEDIA','ALTA') NOT NULL DEFAULT 'MEDIA',
  descripcion   TEXT NOT NULL,
  evidencia     JSON NULL,
  revisado      TINYINT(1) NOT NULL DEFAULT 0,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ip_contratista FOREIGN KEY (contratista_id) REFERENCES contratistas(id)
) ENGINE=InnoDB;

CREATE TABLE ia_plantilla (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo          VARCHAR(40) NOT NULL,          -- CHECKLIST, CUENTA_COBRO, ACTA, INFORME
  nombre        VARCHAR(120) NOT NULL,
  contenido     LONGTEXT NOT NULL,
  generado_por_ia TINYINT(1) NOT NULL DEFAULT 1,
  publicado     TINYINT(1) NOT NULL DEFAULT 0,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 8. ALERTAS Y AUDITORÍA
-- ---------------------------------------------------------------------------
CREATE TABLE alertas (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo          VARCHAR(60) NOT NULL,          -- DOCUMENTO_POR_VENCER, CONTRATO_POR_VENCER, CUENTA_PENDIENTE
  entidad       VARCHAR(40) NULL,
  entidad_id    BIGINT UNSIGNED NULL,
  mensaje       VARCHAR(255) NOT NULL,
  severidad     ENUM('INFO','MEDIA','ALTA') NOT NULL DEFAULT 'INFO',
  atendida      TINYINT(1) NOT NULL DEFAULT 0,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE auditoria (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id    BIGINT UNSIGNED NULL,
  accion        VARCHAR(80) NOT NULL,
  entidad       VARCHAR(40) NOT NULL,
  entidad_id    BIGINT UNSIGNED NULL,
  detalle       JSON NULL,
  ip            VARCHAR(45) NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_aud_entidad (entidad, entidad_id)
) ENGINE=InnoDB;
