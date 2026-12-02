export type EstadoFormula = 'ACTIVA' | 'ANULADA';

export interface PrincipioActivo {
  id: number;
  nombre: string;
}

export interface FormulaResumen {
  numero: string;
  documentoPaciente: string;
  nombrePaciente: string;
  estado: EstadoFormula;
  creadaEn: string;
  totalItems: number;
}

export interface FiltroFormulas {
  documento?: string;
  estado?: EstadoFormula;
  page?: number;
  size?: number;
}

/** Paciente tal como lo devuelve `GET /pacientes`. */
export interface PacienteBusqueda {
  id: number;
  documento: string;
  nombre: string;
  alergias: PrincipioActivo[];
}

/** Medicamento tal como lo devuelve `GET /medicamentos`. */
export interface MedicamentoOpcion {
  id: number;
  nombre: string;
  principioActivo: PrincipioActivo;
}

export interface FormulaItemRequest {
  medicamentoId: number;
  cantidad: number;
}

export interface FormulaRequest {
  documentoPaciente: string;
  items: FormulaItemRequest[];
}

/** De la respuesta 201 solo se necesita el número para navegar al detalle. */
export interface FormulaCreada {
  numero: string;
}
