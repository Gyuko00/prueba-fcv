CREATE TABLE principio_activo (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre varchar(100) NOT NULL,
    nombre_normalizado varchar(100) NOT NULL UNIQUE
);

CREATE TABLE medicamento (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre varchar(150) NOT NULL UNIQUE,
    principio_activo_id bigint NOT NULL REFERENCES principio_activo (id)
);
CREATE INDEX ix_medicamento_principio_activo ON medicamento (principio_activo_id);

CREATE TABLE lote (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo varchar(30) NOT NULL UNIQUE,
    medicamento_id bigint NOT NULL REFERENCES medicamento (id),
    fecha_vencimiento date NOT NULL,
    existencias int NOT NULL CHECK (existencias >= 0)
);
CREATE INDEX ix_lote_medicamento_vencimiento ON lote (medicamento_id, fecha_vencimiento);

CREATE TABLE paciente (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    documento varchar(15) NOT NULL UNIQUE CHECK (documento ~ '^[0-9]{5,15}$'),
    nombre varchar(150) NOT NULL
);

CREATE TABLE paciente_alergia (
    paciente_id bigint NOT NULL REFERENCES paciente (id) ON DELETE CASCADE,
    principio_activo_id bigint NOT NULL REFERENCES principio_activo (id),
    PRIMARY KEY (paciente_id, principio_activo_id)
);
CREATE INDEX ix_paciente_alergia_principio_activo ON paciente_alergia (principio_activo_id);

CREATE TABLE usuario (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username varchar(50) NOT NULL UNIQUE,
    password_hash varchar(100) NOT NULL,
    rol varchar(20) NOT NULL CHECK (rol IN ('AUXILIAR', 'REGENTE', 'MEDICO')),
    activo boolean NOT NULL DEFAULT true
);

CREATE SEQUENCE formula_numero_seq START 30001;

CREATE TABLE formula (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    numero varchar(20) NOT NULL UNIQUE,
    paciente_id bigint NOT NULL REFERENCES paciente (id),
    estado varchar(10) NOT NULL CHECK (estado IN ('ACTIVA', 'ANULADA')),
    creada_en timestamptz NOT NULL DEFAULT now(),
    creada_por varchar(50),
    anulada_en timestamptz,
    anulada_por varchar(50),
    motivo_anulacion varchar(300),
    CONSTRAINT ck_formula_anulacion CHECK (
        (estado = 'ACTIVA' AND anulada_en IS NULL)
        OR (estado = 'ANULADA' AND anulada_en IS NOT NULL))
);
CREATE INDEX ix_formula_paciente ON formula (paciente_id);

CREATE TABLE formula_item (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    formula_id bigint NOT NULL REFERENCES formula (id),
    medicamento_id bigint NOT NULL REFERENCES medicamento (id),
    cantidad_formulada int NOT NULL CHECK (cantidad_formulada > 0),
    cantidad_entregada_legado int NOT NULL DEFAULT 0 CHECK (cantidad_entregada_legado >= 0),
    UNIQUE (formula_id, medicamento_id)
);
CREATE INDEX ix_formula_item_medicamento ON formula_item (medicamento_id);

CREATE TABLE entrega (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    formula_item_id bigint NOT NULL REFERENCES formula_item (id),
    lote_id bigint NOT NULL REFERENCES lote (id),
    cantidad int NOT NULL CHECK (cantidad > 0),
    entregada_en timestamptz NOT NULL DEFAULT now(),
    usuario_id bigint NOT NULL REFERENCES usuario (id)
);
CREATE INDEX ix_entrega_formula_item ON entrega (formula_item_id);
CREATE INDEX ix_entrega_lote ON entrega (lote_id);
CREATE INDEX ix_entrega_usuario ON entrega (usuario_id);
