# Prueba técnica fullstack

Monorepo con dos componentes independientes:

- `backend/` — Java 25, Spring Boot 4.2 (Web MVC, Data JPA, Validation, Lombok), PostgreSQL 18 local (`prueba_bd`).
- `frontend/` — Angular 22 standalone, TypeScript 6, pruebas con Vitest.

Objetivo: resolver el caso con calidad de producción, sin código de relleno, y poder justificar cada decisión.

## Flujo de trabajo (obligatorio)

1. **Entender** el enunciado. Si algo es ambiguo, preguntar al usuario antes de asumir; si se asume, registrarlo en `docs/DECISIONES.md`.
2. **Planificar** (plan mode): modelo de datos, endpoints, pantallas, validaciones y pruebas. Esperar aprobación del usuario.
3. **Implementar** por capas y por funcionalidad, delegando en subagentes (ver abajo). Compilar después de cada paso.
4. **Probar**: `cd backend; .\mvnw test` y `cd frontend; npx ng test --watch=false`. No dar algo por terminado con pruebas fallando.
5. **Revisar** con el subagente `revisor` (seguridad, validaciones, rendimiento).
6. **Documentar**: actualizar `docs/DECISIONES.md` al cerrar cada paso, no al final.

Cambios pequeños y verificables. No crear archivos, abstracciones ni dependencias que el caso no necesite.

## Orquestación de subagentes (`.claude/agents/`)

| Agente | Modelo | Uso |
|---|---|---|
| `explorador` | haiku | Leer y resumir código/archivos existentes. Solo lectura. |
| `backend-dev` | sonnet | Implementar en `backend/` según el plan aprobado. |
| `frontend-dev` | sonnet | Implementar en `frontend/` según el plan aprobado (usa el skill frontend-design). |
| `tester` | sonnet | Diseñar y escribir pruebas backend y frontend. |
| `revisor` | opus | Revisión final de seguridad, validaciones y calidad. Solo lectura. |

La sesión principal razona, diseña y decide; los subagentes ejecutan con instrucciones concretas (archivos, contrato del API, criterios de aceptación). Backend y frontend pueden ir en paralelo una vez fijado el contrato del API.

## Backend — convenciones

- **Paquetes por funcionalidad**, capas dentro de cada una:
  `com.prueba.backend.<feature>.{api, application, domain, infrastructure}` + `com.prueba.backend.shared` (excepciones, config).
  - `api`: `@RestController` + DTOs de request/response como `record`. Nunca exponer entidades JPA.
  - `application`: servicios con la lógica y reglas de negocio. `@Transactional` aquí (`readOnly = true` en consultas).
  - `domain`: entidades JPA y excepciones de dominio.
  - `infrastructure`: repositorios Spring Data.
- Mapeo DTO↔entidad explícito (métodos estáticos o mapper simple); sin MapStruct salvo que el caso lo justifique.
- REST: sustantivos en plural (`/api/v1/pacientes`), códigos correctos (201 + `Location` al crear, 204 al borrar, 404, 409 en conflicto), paginación con `Pageable` en listados.
- Errores: un `@RestControllerAdvice` global que responde `ProblemDetail` (RFC 9457). Sin stack traces ni mensajes internos al cliente.
- SQL: restricciones en BD (NOT NULL, UNIQUE, FK, CHECK) como última línea de defensa; índices en columnas de búsqueda/FK. Si hay tiempo, migraciones con Flyway y `ddl-auto=validate`. Evitar N+1 (`JOIN FETCH` / `@EntityGraph`), consultas con proyecciones cuando solo se lean pocos campos.
- Configuración y secretos vía variables (`backend/.env`, ignorado por Git). Nunca escribir credenciales en código ni en `application.properties`.
- CORS restringido a `http://localhost:4200`.

## Validaciones (las dos capas, con distinto propósito)

- **Backend = fuente de verdad.** Bean Validation en DTOs (`@Valid`, `@NotBlank`, `@Size`, `@Email`, `@Past`...) para forma; reglas de negocio (unicidad, estados, cruces entre campos) en `application` lanzando excepciones de dominio → 400/409/422.
- **Frontend = experiencia de usuario.** Validadores en formularios reactivos tipados para dar feedback inmediato, y mostrar los errores que devuelve el backend. Nunca confiar solo en el frontend; ninguna regla de negocio vive solo en Angular.

## Seguridad

- Validar toda entrada; consultas parametrizadas (JPA / `@Query` con parámetros, nunca concatenar SQL).
- No filtrar información en errores; no loguear datos sensibles (datos clínicos, documentos, contraseñas).
- Si el caso pide autenticación: Spring Security, contraseñas con BCrypt, JWT stateless, autorización por rol en el backend.
- Angular: no usar `bypassSecurityTrust*` ni `innerHTML` con datos del usuario; manejo de errores HTTP centralizado en un interceptor.

## Frontend — convenciones

- Arquitectura modular por funcionalidad, preparada para Module Federation (cada feature podría ser un remote):
  - `core/` — servicios singleton, interceptores, guards, config.
  - `shared/` — componentes UI reutilizables, pipes, utilidades sin estado.
  - `features/<feature>/` — páginas, componentes, `data-access` (servicio HTTP + modelos), rutas propias cargadas con lazy loading.
- Componentes standalone, `ChangeDetectionStrategy.OnPush`, signals para estado (`signal`, `computed`), `inject()` en lugar de constructor, control flow nativo (`@if`, `@for` con `track`).
- Formularios reactivos tipados. URL del API en `environment`, no hardcodeada.
- Diseño: usar el skill **frontend-design**; interfaz limpia, accesible (labels, contraste, foco visible) y responsive.

## Pruebas

- Backend: unitarias de servicios (JUnit 5 + Mockito) para reglas de negocio; `@WebMvcTest` + MockMvc para contratos y validaciones (400/404/409); `@DataJpaTest` para consultas propias. Docker está disponible si se quiere Testcontainers con PostgreSQL.
- Frontend: Vitest para servicios (con `HttpTestingController`) y componentes clave (validaciones de formulario, render de estados).
- Priorizar pruebas de reglas de negocio y casos de error sobre cobertura de getters.

## Comandos

- Backend: `cd backend; .\mvnw spring-boot:run` (puerto 8080) · `.\mvnw test`
- Frontend: `cd frontend; npx ng serve` (puerto 4200) · `npx ng test --watch=false` · `npx ng build`
- No hay Maven global: usar siempre `mvnw`. `psql` está en `C:\Program Files\PostgreSQL\18\bin`.
