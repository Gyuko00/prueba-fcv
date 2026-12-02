/** Error del API ya normalizado a partir del ProblemDetail (RFC 9457). */
export interface ApiError {
  status: number;
  /** Código de negocio del backend, p. ej. ALERGIA_PRINCIPIO_ACTIVO. */
  codigo?: string;
  titulo: string;
  detalle: string;
  /** Errores de validación por campo. */
  errores?: Record<string, string>;
}
