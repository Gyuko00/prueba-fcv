# Registro del chat de desarrollo (con Claude Code)

> Bitácora de la conversación con el asistente: qué se pidió, qué se respondió y qué se decidió.
> Las decisiones técnicas con su justificación están en `DECISIONES.md`.

---

## Sesión 1 — 2026-12-02 · Análisis y plan

### 1. Lo que pidió el usuario

Pidió revisar su interpretación del caso a partir del acta `docs/contexto/comite-inicial.md`, pulir los requerimientos, revisar que las relaciones estén bien planteadas, trazar el plan siguiendo `CLAUDE.md` e ir guardando un registro del chat en un `.md`.

Su análisis inicial fue este:
- Clases: PACIENTES (nombre, cédula, dirección, HC, celular, correo), MEDICAMENTOS (laboratorio, código, cantidad de tabletas, nombre, principio activo, vencimiento, fabricación, lote), LOTE_MEDICAMENTO (entradas y salidas), LOTES, AUDITORÍA, ENTREGA_MEDICAMENTO (cédula, medicamento, fórmula) y FORMULA (código, cédula, medicamentos[], activa).
- Requerimientos:
  - Si la fórmula está anulada, no se entrega.
  - No se puede entregar más de lo formulado.
  - Se permite entregar por lotes.
  - Se bloquean los lotes vencidos y los que vencen en menos de 15 días.
  - Se bloquea la entrega si el paciente es alérgico al principio activo.

### 2. Lo que revisó el asistente

Leyó el acta, el listado del sistema viejo (`docs/contexto/bd_excel.md`), `CLAUDE.md`, `DECISIONES.md` y el estado del repo (backend y frontend recién creados, sin código).

### 3. Lo que encontró

- **Relaciones:**
  - Vencimiento y número de lote son datos del **lote**, no del medicamento.
  - `LOTE_MEDICAMENTO` sobra, porque Lote → Medicamento es muchos a uno.
  - La entrega debe apuntar a ítem de fórmula + lote. Repetir cédula y medicamento permitiría datos contradictorios.
  - La fórmula necesita ítems (FORMULA 1─N FORMULA_ITEM).
  - Las alergias deben guardarse contra un catálogo de principios activos.
- **Requerimientos que faltaban:**
  - descontar existencias del lote;
  - mostrar cuánto falta por reclamar;
  - decir por qué no deja entregar.
- **"Por lotes" en realidad es "por partes":** el acta habla de entregas parciales en el tiempo.
- **Fuera de alcance (lo dijo el comité):** robot dispensador, facturación y devoluciones.
- **Data del legado:**
  - La columna `lote` es un cruce con todos los lotes del medicamento, no el lote de donde salió cada entrega. Por eso F-21420 lleva 30 entregados en total, no 60.
  - El estado y las alergias vienen escritos de varias formas.
  - Gladys aparece dos veces.
  - Dayana tiene `NaN` en entregado.
  - El caso de Wilson (120 entregadas con fórmula de 90) se conserva tal cual como evidencia.

### 4. Preguntas y respuestas

| Pregunta | Respuesta del usuario |
|---|---|
| ¿Qué alcance funcional? | **Ventanilla + CRUD básico** (pacientes, medicamentos, lotes, fórmulas) |
| ¿Autenticación? | **JWT con roles** (AUXILIAR, REGENTE, MEDICO) para saber quién entregó |
| ¿Qué datos del paciente? | **Solo lo necesario**: documento, nombre y alergias (sin HC ni contacto) |
| ¿Auditoría? | **Las entregas como traza inmutable** + datos de anulación en la fórmula |

### 5. Corrección del usuario durante la planeación

El asistente había corregido el umbral a 30 días porque eso dice el acta. El usuario aclaró:
> "El plazo de vencimiento para el bloqueo sí son 15 días, estaba corregido en otro archivo"

Queda en **15 días**, configurable (`farmacia.entrega.dias-minimos-vigencia`). La diferencia con el acta queda anotada en `DECISIONES.md`.

### 6. Plan aprobado

El plan quedó aprobado con:
- 10 reglas de negocio (RN1-RN10), cada una con su código de error;
- modelo de 9 tablas con Flyway;
- API REST `/api/v1`;
- frontend modular (core/shared/features);
- fases con subagentes (backend-dev, frontend-dev, tester, revisor) y su verificación.

El detalle está en `DECISIONES.md`.

### 7. Ejecución

- **Fase 0:** se llenó `DECISIONES.md` con los requerimientos, supuestos, hallazgos del legado, modelo, API, decisiones y reglas. Se creó este registro.
- **Fase 1 (dos subagentes en paralelo):**
  - `backend-dev` (Sonnet): dependencias, `shared` (ProblemDetail, Clock, normalizador, seguridad JWT), migraciones Flyway V1 (esquema) y V2 (legado normalizado), autenticación y entidades.
  - `frontend-dev` (Sonnet): `core` (auth, interceptores, guards), `shared`, login, layout por rol y rutas lazy.
  - Van en paralelo porque el contrato del login ya estaba fijado.
- **Resultado del frontend en la fase 1:** build correcto y 10 pruebas pasando (lo verificó la sesión principal).
  - La sesión vive en un signal y se guarda en `sessionStorage`.
  - El interceptor convierte cada `ProblemDetail` en un `ApiError`.
  - El `returnUrl` se valida para evitar redirecciones abiertas.
  - El guard revisa en cada navegación si la sesión ya expiró.
- **Incidente en el backend:** el sistema de permisos rechazó que el subagente escribiera `Formula.java`. El subagente no intentó saltarse el rechazo: se detuvo y lo reportó. La sesión principal escribió la entidad con la especificación que dejó el subagente, y este siguió con la verificación.
- **Contrato de DTO:** quedó fijado en `DECISIONES.md` §4 para que el backend y el frontend avancen en paralelo en la fase 2. El frontend arrancó con la ventanilla de dispensación.
- **Resultado del backend en la fase 1:**
  - Compila y arranca con `ddl-auto=validate`; Flyway aplicó V1 y V2.
  - Los datos del legado quedaron bien: 9 pacientes, 10 lotes, 10 fórmulas, F-21420 con 30 y F-21640 ANULADA.
  - El login devuelve el token. Las credenciales erróneas y el usuario inexistente dan el mismo 401, y sin token responde 401 como ProblemDetail.
  - El 403 queda por verificar cuando exista el primer endpoint con rol.
- **Hallazgo:** `DB_URL` en `backend/.env` apunta a un host remoto (10.20.30.15) al que no hay conexión. El subagente usó `localhost` como variable temporal y no tocó el `.env`. Queda pendiente que el usuario lo confirme.

### 8. El usuario pide commits por fase

> "vamos a hacer el commit por fases para dejar el trazado de las version"

- Se creó la rama `feat/dispensacion`. No se ha hecho push.
- Commits:
  - `08f6c75` docs: análisis, requerimientos y plan.
  - `3c09754` frontend base. Se coló el diálogo de confirmación, que el subagente creó en la fase 2 justo antes del commit; es un componente independiente y no rompe el build.
  - `360a59e` backend base.
- La fase 2 del frontend, que estaba en curso, quedó fuera de los commits.
- Después se commitearon `0e93361` (ventanilla de dispensación: 28 pruebas y build en verde) y `de0a05a` (docs).

### 9. Permisos de los subagentes

Los subagentes en segundo plano tuvieron varios rechazos de permiso al crear o editar archivos: `Formula.java`, `paged-model.ts`, historial de entregas, la proyección del listado de fórmulas y los modelos de `formulas`. Ninguno intentó saltarse el rechazo con trucos: o lo resolvieron en otro archivo o se detuvieron a reportar.

> "revisa porfa de nuevo lo que quedó rechazado, myb fue sin querer"

- Se reintentaron las escrituras. `PagedModel` quedó en `core/http` y el historial pasó a ser un componente propio.
- A pedido del usuario se creó `.claude/settings.local.json`, que no va a Git. Permite editar solo `backend/**`, `frontend/**` y `docs/**`, y niega leer o editar cualquier `.env`.
- El usuario cambió `DB_URL` a localhost y agregó `JWT_SECRET` y `APP_SEED_PASSWORD`. Esta última es la contraseña de los usuarios de demo (`auxiliar`, `regente`, `medico`); el seeder solo los crea con la tabla vacía. Por eso se le pidió al backend que deje la tabla `usuario` vacía al terminar.

### 10. GitLab

> "también necesito montar el entorno de gitlab para probar el proyecto"

- Se le preguntó al usuario: quiere un **pipeline de CI en GitLab** y todavía no tiene cuenta ni proyecto.
- Se creó `.gitlab-ci.yml` con las etapas test y build para backend y frontend. Las pruebas de integración usan Testcontainers sobre Docker-in-Docker y no hay secretos en el pipeline.
- El usuario debe crear el proyecto en gitlab.com, agregar el remoto y subir la rama.
- El usuario creó el proyecto (https://gitlab.com/Gyuko00/prueba-fcv) con "No deployment planned", sin README ni SAST, para que el repo quedara vacío. Se agregó el remoto `gitlab`.

### 11. Cierre de fases

- `1c3a28a` backend fase 2. Verificado con curl: cada código de error, 403 por rol, F-30001 creada y la BD revertida.
- `373f5fb` frontend fase 3: 56 pruebas y build en verde.
- `b2077b4` correcciones:
  - la anulación y la entrega bloquean la fórmula, así que no hay carrera entre ellas;
  - los instantes se guardan truncados a microsegundos;
  - el `Location` de la entrega apunta a un GET que existe.
- Desviación documentada: con la fecha real, F-21050 (Wilson) se bloquea antes por lote vencido. La regla RN6 se verificó con F-21755.

### 12. Cierre por tiempo

> "quedan 12 min mi lider, falta mucho?"

- Se priorizó lo siguiente:
  - pruebas unitarias del núcleo (vigencia y reglas de entrega) con el subagente `tester`, con alcance mínimo;
  - documentación de pruebas y mejoras;
  - push a GitLab.
- La revisión con `revisor`, las pruebas de contrato y la integración con Testcontainers quedan registradas como mejoras en `DECISIONES.md` §10.

---
