/** Respuesta paginada del backend (Spring `PagedModel`). */
export interface PagedModel<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export type EstadoFormula ='ACTIVA' | 'ANULADA';
export type EstadoLote = 'DISPONIBLE' | 'PROXIMO_A_VENCER' | 'VENCIDO';

export interface PrincipioActivo {
  id: number;
  nombre: string;
}

export interface FormulaResumen {
  numero: string;
  documentoPaciente: string;
  nombrePaciente: string;
  estado: EstadoFormula;
  /** Instant ISO. */
  creadaEn: string;
  totalItems: number;
}

export interface LoteResponse {
  id: number;
  codigo: string;
  medicamentoId: number;
  medicamentoNombre: string;
  /** LocalDate ISO (yyyy-MM-dd). */
  fechaVencimiento: string;
  existencias: number;
  /** Calculado por el backend; el frontend no recalcula la vigencia. */
  estado: EstadoLote;
  diasParaVencer: number;
}

export interface ItemFormula {
  id: number;
  medicamentoId: number;
  medicamentoNombre: string;
  principioActivo: PrincipioActivo;
  cantidadFormulada: number;
  cantidadEntregada: number;
  cantidadPendiente: number;
  alergia: boolean;
  lotes: LoteResponse[];
}

export interface PacienteFormula {
  documento: string;
  nombre: string;
  alergias: PrincipioActivo[];
}

export interface FormulaDetalle {
  numero: string;
  estado: EstadoFormula;
  creadaEn: string;
  creadaPor: string;
  anuladaEn: string | null;
  anuladaPor: string | null;
  motivoAnulacion: string | null;
  paciente: PacienteFormula;
  items: ItemFormula[];
  /** La fórmula está ACTIVA. */
  entregable: boolean;
}

export interface EntregaRequest {
  itemId: number;
  loteId: number;
  cantidad: number;
}

export interface EntregaResponse {
  id: number;
  itemId: number;
  medicamentoNombre: string;
  loteCodigo: string;
  cantidad: number;
  entregadaEn: string;
  usuario: string;
  /** Pendiente del ítem después de la entrega. */
  cantidadPendiente: number;
  /** Existencias del lote después de la entrega. */
  existenciasLote: number;
}

export interface FiltroFormulas {
  numero?: string;
  documento?: string;
  estado?: EstadoFormula;
  page?: number;
  size?: number;
}
