export interface PrincipioActivo {
  id: number;
  nombre: string;
}

export interface MedicamentoRequest {
  /** 2..150 */
  nombre: string;
  /** Nombre del principio activo; el backend lo normaliza y lo crea si no existe. */
  principioActivo: string;
}

export interface MedicamentoResponse {
  id: number;
  nombre: string;
  principioActivo: PrincipioActivo;
}

export type EstadoLote = 'DISPONIBLE' | 'PROXIMO_A_VENCER' | 'VENCIDO';

export interface LoteResponse {
  id: number;
  codigo: string;
  medicamentoId: number;
  medicamentoNombre: string;
  /** LocalDate ISO (yyyy-MM-dd). */
  fechaVencimiento: string;
  existencias: number;
  estado: EstadoLote;
  diasParaVencer: number;
}

export interface LoteRequest {
  /** ^[A-Z0-9-]{3,30}$ */
  codigo: string;
  medicamentoId: number;
  fechaVencimiento: string;
  /** >= 0 */
  existencias: number;
}

export interface LoteUpdateRequest {
  fechaVencimiento: string;
}

export interface FiltroMedicamentos {
  q?: string;
  page?: number;
  size?: number;
}
