# Decisiones técnicas del caso

> Se actualiza al cerrar cada paso. Sirve para sustentar el caso ante el equipo evaluador.

## 1. El caso

- **Enunciado (resumen):**
- **Supuestos tomados:**
- **Fuera de alcance:**

## 2. Arquitectura

- **Backend:** módulos por funcionalidad con capas `api → application → domain ← infrastructure`.
- **Frontend:** `core / shared / features` con rutas lazy por feature; cada feature es candidata a remote de Module Federation.
- **Base de datos:** PostgreSQL.
- **Diagrama / flujo principal:**

## 3. Modelo de datos

| Tabla | Campos clave | Restricciones / índices | Por qué |
|---|---|---|---|

## 4. API

| Método | Ruta | Respuestas | Notas |
|---|---|---|---|

## 5. Decisiones

| # | Decisión | Alternativas consideradas | Por qué |
|---|---|---|---|

## 6. Validaciones y reglas de negocio

| Regla | Frontend (UX) | Backend (fuente de verdad) | BD |
|---|---|---|---|

## 7. Seguridad

-

## 8. Pruebas

- **Backend:**
- **Frontend:**
- **Resultado:**

## 9. Uso de IA en el desarrollo

- Contexto del proyecto en `CLAUDE.md` (convenciones, flujo, criterios de calidad).
- Orquestación: la sesión principal (Opus) planifica y decide; subagentes `explorador` (Haiku) leen, `backend-dev`/`frontend-dev`/`tester` (Sonnet) implementan, `revisor` (Opus) audita.
- Todo código generado fue revisado, compilado y probado antes de aceptarse.
- **Qué hizo la IA / qué decidí yo:**

## 10. Mejoras con más tiempo

-
