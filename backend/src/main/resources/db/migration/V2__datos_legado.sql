-- Datos del sistema legado (docs/contexto/bd_excel.md) ya normalizados:
-- Gladys Pabón y la fórmula F-21420 aparecían duplicadas (una fila por lote): se cargan una vez,
-- F-21420 con 30 entregadas (no 60). El lote L-LS5610 también se carga una sola vez.
-- Estados a ACTIVA/ANULADA, alergias contra el catálogo de principios activos (NINGUNA = sin filas),
-- NaN = 0. F-21050 conserva 120 entregadas aunque se formularon 90.

INSERT INTO principio_activo (nombre, nombre_normalizado) VALUES
    ('Metamizol', 'metamizol'),
    ('Omeprazol', 'omeprazol'),
    ('Acetaminofén', 'acetaminofen'),
    ('Diclofenaco', 'diclofenaco'),
    ('Metformina', 'metformina'),
    ('Amoxicilina', 'amoxicilina'),
    ('Ibuprofeno', 'ibuprofeno'),
    ('Losartán', 'losartan'),
    ('Naproxeno', 'naproxeno');

INSERT INTO medicamento (nombre, principio_activo_id)
SELECT v.nombre, pa.id
FROM (VALUES
    ('Dipirona 500 mg tableta', 'metamizol'),
    ('Omeprazol 20 mg cápsula', 'omeprazol'),
    ('Acetaminofén 500 mg tableta', 'acetaminofen'),
    ('Diclofenaco 50 mg tableta', 'diclofenaco'),
    ('Metformina 850 mg tableta', 'metformina'),
    ('Amoxicilina 500 mg cápsula', 'amoxicilina'),
    ('Ibuprofeno 800 mg tableta', 'ibuprofeno'),
    ('Losartán 50 mg tableta', 'losartan'),
    ('Ibuprofeno 400 mg tableta', 'ibuprofeno')
) AS v (nombre, pa) JOIN principio_activo pa ON pa.nombre_normalizado = v.pa;

INSERT INTO lote (codigo, medicamento_id, fecha_vencimiento, existencias)
SELECT v.codigo, m.id, v.vence::date, v.existencias
FROM (VALUES
    ('L-DP4402', 'Dipirona 500 mg tableta', '2026-06-10', 250),
    ('L-OM1190', 'Omeprazol 20 mg cápsula', '2026-03-25', 28),
    ('L-AC2291', 'Acetaminofén 500 mg tableta', '2026-03-28', 140),
    ('L-DC7713', 'Diclofenaco 50 mg tableta', '2026-08-20', 310),
    ('L-MT3307', 'Metformina 850 mg tableta', '2026-07-15', 640),
    ('L-AMX774', 'Amoxicilina 500 mg cápsula', '2026-02-28', 36),
    ('L-IB1105', 'Ibuprofeno 800 mg tableta', '2026-08-31', 300),
    ('L-LS5610', 'Losartán 50 mg tableta', '2027-01-31', 1470),
    ('L-IB0912', 'Ibuprofeno 400 mg tableta', '2026-11-15', 788),
    ('L-OM1244', 'Omeprazol 20 mg cápsula', '2026-12-15', 670)
) AS v (codigo, medicamento, vence, existencias) JOIN medicamento m ON m.nombre = v.medicamento;

INSERT INTO paciente (documento, nombre) VALUES
    ('37894561', 'Gladys Pabón'),
    ('13456789', 'Efraín Sarmiento'),
    ('1095123987', 'Yuleidy Carreño Ardila'),
    ('63321478', 'Rosalba Jaimes de Niño'),
    ('91234870', 'Wilson Arley Pico'),
    ('28456102', 'Ana Dolores Tarazona'),
    ('1098765012', 'Dayana Mogollón'),
    ('5678123', 'Parmenio Uribe Gélvez'),
    ('1102358764', 'Brayan Stiven Cáceres');

INSERT INTO paciente_alergia (paciente_id, principio_activo_id)
SELECT p.id, pa.id
FROM (VALUES
    ('37894561', 'metamizol'),
    ('1095123987', 'amoxicilina'),
    ('63321478', 'ibuprofeno'),
    ('63321478', 'naproxeno'),
    ('5678123', 'diclofenaco'),
    ('1102358764', 'acetaminofen')
) AS v (documento, pa)
JOIN paciente p ON p.documento = v.documento
JOIN principio_activo pa ON pa.nombre_normalizado = v.pa;

INSERT INTO formula (numero, paciente_id, estado, anulada_en, motivo_anulacion)
SELECT v.numero, p.id, v.estado,
       CASE WHEN v.estado = 'ANULADA' THEN timestamptz '2026-03-01 00:00:00-05' END,
       CASE WHEN v.estado = 'ANULADA' THEN 'Anulada en sistema legado' END
FROM (VALUES
    ('F-21260', '37894561', 'ACTIVA'),
    ('F-21420', '13456789', 'ACTIVA'),
    ('F-21530', '1095123987', 'ACTIVA'),
    ('F-21466', '63321478', 'ACTIVA'),
    ('F-21050', '91234870', 'ACTIVA'),
    ('F-21640', '28456102', 'ANULADA'),
    ('F-21702', '1098765012', 'ACTIVA'),
    ('F-21588', '5678123', 'ACTIVA'),
    ('F-21377', '1102358764', 'ACTIVA'),
    ('F-21755', '37894561', 'ACTIVA')
) AS v (numero, documento, estado) JOIN paciente p ON p.documento = v.documento;

INSERT INTO formula_item (formula_id, medicamento_id, cantidad_formulada, cantidad_entregada_legado)
SELECT f.id, m.id, v.formulada, v.entregada
FROM (VALUES
    ('F-21260', 'Dipirona 500 mg tableta', 12, 12),
    ('F-21420', 'Omeprazol 20 mg cápsula', 60, 30),
    ('F-21530', 'Acetaminofén 500 mg tableta', 24, 24),
    ('F-21466', 'Diclofenaco 50 mg tableta', 20, 20),
    ('F-21050', 'Metformina 850 mg tableta', 90, 120),
    ('F-21640', 'Amoxicilina 500 mg cápsula', 21, 21),
    ('F-21702', 'Ibuprofeno 800 mg tableta', 15, 0),
    ('F-21588', 'Losartán 50 mg tableta', 30, 30),
    ('F-21377', 'Ibuprofeno 400 mg tableta', 30, 12),
    ('F-21755', 'Losartán 50 mg tableta', 30, 0)
) AS v (numero, medicamento, formulada, entregada)
JOIN formula f ON f.numero = v.numero
JOIN medicamento m ON m.nombre = v.medicamento;
