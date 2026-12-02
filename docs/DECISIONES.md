# Decisiones técnicas del caso

> Se actualiza al cerrar cada paso. Sirve para sustentar el caso ante el equipo evaluador.
> La conversación con el asistente está en `registro-chat.md`.

## 1. El caso

- **Enunciado (resumen):** app de ventanilla para entregar medicamentos contra fórmula médica, con control de cantidades, vencimiento de lotes y alergias del paciente. Fuente: acta 04-2026 del comité de farmacia (`contexto/comite-inicial.md`) y el listado del sistema viejo (`contexto/bd_excel.md`).
- **Requerimientos funcionales:**
  - RF1. Iniciar sesión (JWT). Roles: `AUXILIAR`, `REGENTE`, `MEDICO`.
  - RF2. Buscar una fórmula por número o por documento del paciente.
  - RF3. Ver el detalle: paciente, alergias, estado, ítems con formulado/entregado/pendiente, y los lotes de cada medicamento con su estado y el motivo.
  - RF4. Registrar una entrega (ítem, lote, cantidad): descuenta existencias del lote y guarda fecha y usuario.
  - RF5. Ver el historial de entregas de una fórmula.
  - RF6. Crear una fórmula (MEDICO) con uno o más ítems. Las fórmulas no se editan: si cambia el tratamiento, se anula y se crea otra (acta l.15).
  - RF7. Anular una fórmula (MEDICO, REGENTE) con motivo.
  - RF8. CRUD de pacientes, medicamentos y lotes (REGENTE).
- **Supuestos tomados:**
  - **El umbral de bloqueo por vencimiento es de 15 días.** El acta dice 30 (l.29-31), pero el usuario confirmó una corrección posterior en otro documento (coherente con el pendiente "Nubia confirma ajustes por correo"). Es configurable: `farmacia.entrega.dias-minimos-vigencia`.
  - Se bloquea el lote con `0 ≤ días restantes < 15`; con 15 exactos sí se entrega. Si vence hoy, se considera próximo a vencer (bloqueado).
  - Cada medicamento tiene un solo principio activo (no hay combinaciones en la data).
  - Cada entrega sale de un solo lote. Si un lote no alcanza, se hacen dos entregas.
  - Las fórmulas nuevas se numeran con una secuencia (`F-30001`…) para no chocar con las del legado.
- **Fuera de alcance:** robot dispensador, facturación y devoluciones (decisión del comité); ajustes y entradas de inventario (el lote se crea con sus existencias); historia clínica.

### Hallazgos en la data del legado (`bd_excel.md`)

| Hallazgo | Tratamiento |
|---|---|
| La columna `lote` es un cruce fórmula × lotes del medicamento, no el lote de la entrega. Gladys tiene F-21755 con 0 entregado y aun así lote, y F-21420 sale dos veces, una por cada lote de omeprazol. | F-21420 lleva **30** entregados, no 60. Lo entregado en el legado se migra como cantidad agregada por ítem (`cantidad_entregada_legado`), sin lote. Las existencias del legado ya están netas: no se descuentan otra vez. |
| Estado en varias formas: `activa`, `ACTIVA`, `Anulada` | Enum `ACTIVA` / `ANULADA` |
| Alergias: `NINGUNA`/`ninguna`, listas separadas por coma, diferencias de mayúsculas y tildes (`acetaminofen`, `Metamizol`) | Se normalizan contra el catálogo `principio_activo` |
| Gladys Pabón aparece en dos filas | Un solo paciente |
| Dayana tiene `NaN` en entregado | 0 |
| Wilson: 120 entregadas con fórmula de 90 | Se conserva (es el caso que contó Carolina). Pendiente = 0, no se puede entregar más. |
| Gladys recibió dipirona siendo alérgica al metamizol; Ana tiene una fórmula anulada con entrega | Se conservan como evidencia de los huecos que el sistema nuevo cierra |

## 2. Arquitectura

- **Backend:** módulos por funcionalidad (`auth`, `pacientes`, `medicamentos`, `inventario`, `formulas`, `entregas`, `shared`), cada uno con capas `api → application → domain ← infrastructure`.
- **Frontend:** `core / shared / features` con rutas lazy por feature (`auth`, `dispensacion`, `formulas`, `pacientes`, `medicamentos`); cada feature puede convertirse en un remote de Module Federation.
- **Base de datos:** PostgreSQL 18 con migraciones Flyway y `ddl-auto=validate`.
- **Flujo principal:** la auxiliar busca la fórmula → ve pendientes, alergias y lotes con su estado → registra la entrega → el backend valida RN1-RN7 con bloqueo pesimista → descuenta existencias y guarda la entrega con su usuario.

## 3. Modelo de datos

| Tabla | Campos clave | Restricciones / índices | Por qué |
|---|---|---|---|
| `principio_activo` | nombre, nombre_normalizado | UNIQUE(nombre_normalizado) | Alergia vs. medicamento se compara por id, no por texto ni nombre comercial (caso dipirona/metamizol) |
| `medicamento` | nombre, principio_activo_id | UNIQUE(nombre), FK + índice | El producto; vencimiento y lote van en `lote` |
| `lote` | codigo, medicamento_id, fecha_vencimiento, existencias | UNIQUE(codigo), CHECK existencias ≥ 0, índice (medicamento_id, fecha_vencimiento) | Cada lote es de un solo medicamento (N:1). El CHECK es la última defensa contra stock negativo |
| `paciente` | documento, nombre | UNIQUE(documento), CHECK de formato | Solo los datos mínimos (Ley 1581/2012) |
| `paciente_alergia` | paciente_id, principio_activo_id | PK compuesta, FKs | Relación N:M |
| `formula` | numero, paciente_id, estado, creada_en/por, anulada_en/por, motivo_anulacion | UNIQUE(numero), CHECK estado, CHECK coherencia de anulación, índice paciente_id | Guarda quién creó y quién anuló |
| `formula_item` | formula_id, medicamento_id, cantidad_formulada, cantidad_entregada_legado | CHECK > 0 / ≥ 0, UNIQUE(formula_id, medicamento_id) | La regla de "no pasarse" va por ítem |
| `entrega` | formula_item_id, lote_id, cantidad, entregada_en, usuario_id | CHECK cantidad > 0, FKs + índices | Traza de salidas: nunca se edita ni se borra |
| `usuario` | username, password_hash, rol, activo | UNIQUE(username), CHECK rol | BCrypt; JWT stateless |

## 4. API

Base `/api/v1`. Los errores se devuelven como `ProblemDetail` (RFC 9457) con la propiedad `codigo`.

| Método | Ruta | Respuestas | Notas |
|---|---|---|---|
| POST | `/auth/login` | 200, 401 | Público. Devuelve `{token, expiraEn, username, rol}` |
| GET | `/formulas?numero=&documento=&estado=&page` | 200 | Paginado |
| GET | `/formulas/{numero}` | 200, 404 | Detalle con pendiente y estado de cada lote |
| POST | `/formulas` | 201 + Location, 400, 404, 409 | MEDICO |
| POST | `/formulas/{numero}/anulacion` | 200, 404, 409 | MEDICO, REGENTE. Requiere `{motivo}` |
| POST | `/formulas/{numero}/entregas` | 201 + Location, 400, 404, 409, 422 | AUXILIAR, REGENTE |
| GET | `/formulas/{numero}/entregas` | 200 | Historial |
| CRUD | `/pacientes`, `/medicamentos`, `/lotes` | 200, 201, 204, 400, 404, 409 | REGENTE. El PUT de lotes solo corrige el vencimiento |
| GET | `/principios-activos?q=` | 200 | Autocompletar |

### Contrato de los DTO (JSON)

Los listados paginados usan `PagedModel`: `{content: [...], page: {size, number, totalElements, totalPages}}`. Las fechas van en ISO: `LocalDate` → `"2027-01-31"`, `Instant` → `"2026-12-02T14:00:00Z"`.

```
PrincipioActivoResponse { id, nombre }

PacienteRequest   { documento: "^[0-9]{5,15}$", nombre: 2..150, alergias: string[] (nombres de principio activo; se normalizan y se crean si no existen) }
PacienteResponse  { id, documento, nombre, alergias: PrincipioActivoResponse[] }
  GET /pacientes?q=&page&size   (q busca por documento exacto o por nombre parcial, sin distinguir mayúsculas)

MedicamentoRequest  { nombre: 2..150, principioActivo: string }
MedicamentoResponse { id, nombre, principioActivo: PrincipioActivoResponse }
  GET /medicamentos?q=&page&size

LoteRequest       { codigo: "^[A-Z0-9-]{3,30}$", medicamentoId, fechaVencimiento: date, existencias: >= 0 }
LoteUpdateRequest { fechaVencimiento }
LoteResponse      { id, codigo, medicamentoId, medicamentoNombre, fechaVencimiento, existencias,
                    estado: "DISPONIBLE"|"PROXIMO_A_VENCER"|"VENCIDO", diasParaVencer }
  GET /lotes?medicamentoId=&page&size

FormulaRequest  { documentoPaciente, items: [{ medicamentoId, cantidad: 1..10000 }] (1..20 ítems, sin medicamento repetido) }
FormulaResumen  { numero, documentoPaciente, nombrePaciente, estado, creadaEn, totalItems }
  GET /formulas?numero=&documento=&estado=&page&size
FormulaDetalle  {
  numero, estado, creadaEn, creadaPor, anuladaEn, anuladaPor, motivoAnulacion,
  paciente: { documento, nombre, alergias: PrincipioActivoResponse[] },
  items: [{
    id, medicamentoId, medicamentoNombre, principioActivo: PrincipioActivoResponse,
    cantidadFormulada, cantidadEntregada (legado + entregas), cantidadPendiente (mín. 0),
    alergia: boolean,
    lotes: LoteResponse[]  (lotes del medicamento con existencias > 0, ordenados por vencimiento; estado calculado por el backend)
  }],
  entregable: boolean   (fórmula ACTIVA)
}
AnulacionRequest { motivo: 5..300 }  → 200 FormulaDetalle

EntregaRequest  { itemId, loteId, cantidad: >= 1 }
EntregaResponse { id, itemId, medicamentoNombre, loteCodigo, cantidad, entregadaEn, usuario,
                  cantidadPendiente (después de la entrega), existenciasLote (después de la entrega) }
  GET /formulas/{numero}/entregas → EntregaResponse[] (más reciente primero)
```

Errores de negocio: `ProblemDetail { type, title, status, detail, codigo, ...extras }`. Por ejemplo, `CANTIDAD_EXCEDE_PENDIENTE` trae `pendiente`, `LOTE_PROXIMO_A_VENCER` trae `diasParaVencer` y `fechaVencimiento`, y `ALERGIA_PRINCIPIO_ACTIVO` trae `principioActivo`. Los errores de validación (400) traen `errores: {campo: mensaje}`.

## 5. Decisiones

| # | Decisión | Alternativas consideradas | Por qué |
|---|---|---|---|
| 1 | Umbral de vencimiento de 15 días, configurable | 30 días (acta) | Corrección posterior confirmada por el usuario; si se ajusta otra vez, basta cambiar la propiedad |
| 2 | Catálogo `principio_activo` con nombre normalizado | Alergias como texto libre | El acta exige comparar por principio activo; el texto libre falla con tildes, mayúsculas y nombres comerciales |
| 3 | FORMULA 1─N FORMULA_ITEM | Un medicamento por fórmula | Así son las fórmulas reales y cuesta poco; la regla se aplica por ítem |
| 4 | Lo entregado en el legado se migra como cantidad agregada por ítem | Crear entregas históricas sin lote | El legado no dice de qué lote salió cada entrega; inventarlo falsearía la traza |
| 5 | Bloqueo pesimista (ítem → lote, en ese orden) al entregar | Bloqueo optimista con `@Version` | Dos ventanillas sobre la misma fórmula no deben superar lo formulado; el bloqueo pesimista evita reintentos en el frontend. Orden fijo para evitar deadlocks |
| 6 | Las fórmulas no se editan, se anulan | Editar los ítems | Lo dice el acta ("le cambié el tratamiento" → anular); conserva la trazabilidad |
| 7 | Las existencias del lote solo cambian por entregas | PUT libre de existencias | Un ajuste manual rompería la traza; los ajustes de inventario quedan como mejora |
| 8 | JWT con `oauth2-resource-server` (Nimbus, HS256) | Librería jjwt | Viene con Spring, sin dependencia de terceros |
| 9 | Usuarios de demo creados por un seeder con perfil `dev` y contraseña desde `.env` | Insertar usuarios en una migración | No dejar credenciales en el código |
| 10 | `Clock` como bean (America/Bogota) | `LocalDate.now()` directo | Para probar los bordes de vencimiento |
| 11 | Login sin enumeración de usuarios: el mismo 401 `CREDENCIALES_INVALIDAS` y una comparación BCrypt contra un hash ficticio aunque el usuario no exista | Responder "usuario no existe" | Ni el mensaje ni el tiempo de respuesta revelan qué usuarios existen |
| 12 | `GlobalExceptionHandler` extiende `ResponseEntityExceptionHandler` | Manejar solo las excepciones propias | Los cuerpos mal formados, los métodos no soportados, etc. también responden `ProblemDetail` y no 500 |
| 13 | Entidades sin setters (`@Getter` + `@Builder`); los cambios de estado son métodos de dominio | `@Data` de Lombok | Evita entidades anémicas y que hashCode/equals rompan los Set de Hibernate |
| 14 | `open-in-view=false` | Dejar el valor por defecto | Obliga a cargar lo necesario dentro de la transacción (JOIN FETCH) y evita N+1 ocultos en la serialización |
| 15 | Trabajo en la rama `feat/dispensacion` con un commit por fase o funcionalidad | Commits directos a `main` / un solo commit al final | Queda la traza de versiones de cada fase y se integra a `main` con todo verificado |

## 6. Validaciones y reglas de negocio

Orden de evaluación al entregar: RN1 → RN7 (primero la seguridad del paciente, después el inventario). Las mismas reglas calculan el estado de los lotes que muestra el detalle, así que el frontend no decide nada por su cuenta.

| Regla | Frontend (UX) | Backend (fuente de verdad) | BD |
|---|---|---|---|
| RN1 Solo se entrega contra una fórmula ACTIVA | Deshabilita la entrega y muestra el estado | 409 `FORMULA_ANULADA` | CHECK estado |
| RN2 Alergia al principio activo → bloqueo duro | Alerta roja en el ítem, sin botón de entregar | 422 `ALERGIA_PRINCIPIO_ACTIVO` | — |
| RN3 El lote debe ser del medicamento del ítem | Solo lista los lotes de ese medicamento | 422 `LOTE_NO_CORRESPONDE` | FK |
| RN4 Lote vencido | Lote deshabilitado con el motivo | 422 `LOTE_VENCIDO` | — |
| RN5 Lote con menos de 15 días de vigencia | Lote deshabilitado con el motivo y los días que le quedan | 422 `LOTE_PROXIMO_A_VENCER` | — |
| RN6 legado + Σ entregas + cantidad ≤ formulada | `max = pendiente` en el formulario | 422 `CANTIDAD_EXCEDE_PENDIENTE` | CHECK cantidad > 0 |
| RN7 Cantidad ≤ existencias del lote | `max = existencias` | 422 `EXISTENCIAS_INSUFICIENTES` | CHECK existencias ≥ 0 |
| RN8 La anulación es irreversible | Botón oculto si ya está anulada | 409 | CHECK de coherencia |
| RN9 No se borra lo que está en uso | Mensaje del backend | 409 | FK |
| RN10 Unicidad (documento, medicamento, lote, número, ítem repetido) | Validador de duplicados en el formulario de fórmula | 409 / 400 | UNIQUE |

## 7. Seguridad

- JWT HS256 stateless con `spring-boot-starter-oauth2-resource-server` y expiración de 8 h. El claim `rol` se mapea a `ROLE_<rol>`; la autorización va con `@PreAuthorize` en el backend.
- Contraseñas con BCrypt. El login no revela si un usuario existe (decisión 11).
- Los secretos van en `backend/.env`, que está en `.gitignore`: `DB_*`, `JWT_SECRET` (≥ 32 bytes; la app no arranca si es más corto) y `APP_SEED_PASSWORD`. `.env.example` documenta las variables sin valores.
- Los errores 401, 403, 404, 409, 422 y 500 salen como `ProblemDetail` sin stack traces ni mensajes internos. `DataIntegrityViolationException` se responde con un 409 genérico.
- CORS restringido a `http://localhost:4200`. CSRF deshabilitado porque la API usa Bearer y no hay cookies.
- `show-sql=false` y no se registran contraseñas ni datos clínicos en el log.
- Frontend:
  - el token se guarda en `sessionStorage` y se pierde al cerrar la pestaña;
  - el interceptor solo envía el token hacia `apiUrl`;
  - el `returnUrl` se valida para evitar redirecciones abiertas;
  - los guards son UX: la autorización real la hace el backend.

## 8. Pruebas

- **Backend:**
  - Pruebas unitarias de `VigenciaLote` (bordes 0, 14 y 15 días) y de `EntregaService` (cada RN y el camino feliz).
  - Verificación de punta a punta con curl sobre la BD real, con más de 30 casos: cada código de error, 403 por rol y el lock entre anulación y entrega. Después se revirtieron los datos.
- **Frontend:** 56 pruebas Vitest en 14 archivos:
  - interceptores y guards;
  - servicios HTTP con `HttpTestingController`;
  - formularios (entrega, fórmula, paciente, lote);
  - render de alergia y lotes bloqueados;
  - diálogo con motivo.
- **Resultado:** frontend en verde (`ng test` + `ng build`). El resultado del backend está en `registro-chat.md`.

### Integración continua (GitLab CI — `.gitlab-ci.yml`)

| Job | Etapa | Qué hace |
|---|---|---|
| `backend:test` | test | `mvnw verify` en `eclipse-temurin:25-jdk` con un servicio `docker:dind` para que Testcontainers levante PostgreSQL. Publica los reportes JUnit en el MR. |
| `frontend:test` | test | `npm ci` + `ng test --watch=false` (Vitest con jsdom, sin navegador) en `node:24`. |
| `backend:build` | build | `mvnw package` → artefacto `.jar` (1 semana). |
| `frontend:build` | build | `ng build` → artefacto `dist/` (1 semana). |

- Un solo pipeline por cambio: en los MR, o en los push a ramas sin MR abierto (`workflow:rules`).
- Caché de `.m2` por `pom.xml` y de `.npm` por `package-lock.json`.
- No hay secretos en el pipeline. El `JWT_SECRET` de las pruebas es efímero (aleatorio en cada job), la BD es un contenedor desechable y los usuarios de prueba los crea cada test.
- Los jobs de build dependen (`needs`) de las pruebas de su propio componente, así backend y frontend avanzan en paralelo.

## 9. Uso de IA en el desarrollo

- El contexto del proyecto está en `CLAUDE.md` (convenciones, flujo, criterios de calidad).
- Orquestación: la sesión principal (Opus) planifica y decide. Los subagentes `explorador` (Haiku) leen, `backend-dev`/`frontend-dev`/`tester` (Sonnet) implementan y `revisor` (Opus) audita.
- Todo el código generado se revisó, compiló y probó antes de aceptarlo.
- **Qué hizo la IA / qué decidí yo:**
  - La IA contrastó mi análisis con el acta y la data. Corrigió las relaciones (lote, ítems de fórmula, entrega) y encontró los problemas del legado.
  - Yo decidí el alcance, la autenticación, los datos del paciente y la auditoría, y corregí el umbral de vencimiento a 15 días.
  - El detalle está en `registro-chat.md`.

## 10. Mejoras con más tiempo

- **Pruebas backend completas:**
  - `@WebMvcTest` de contrato (400/401/403/404/409/422 con `codigo`);
  - integración con Testcontainers (migraciones V1+V2 y seed);
  - una prueba de concurrencia: dos entregas simultáneas no superan lo formulado.
  - Las reglas sí se verificaron de punta a punta con curl (ver `registro-chat.md`).
- **Revisión final** con el subagente `revisor` (seguridad, N+1, transacciones).
- **Inventario:** ajustes y entradas con traza; auditoría genérica de cambios de catálogo.
- **Medicamentos combinados** (varios principios activos por medicamento: relación N:M).
- **Docker y Kubernetes:** Dockerfiles, `docker-compose` con PostgreSQL y despliegue desde el pipeline.
- **Module Federation:** convertir cada feature en un remote. Ya no hay imports entre features.
- **Seguridad:**
  - limitar intentos de login (rate limiting);
  - refresh tokens;
  - token en cookie `HttpOnly` en lugar de `sessionStorage`.
- **Pendiente del acta:** confirmar por escrito con la regente el umbral de 15 días.
