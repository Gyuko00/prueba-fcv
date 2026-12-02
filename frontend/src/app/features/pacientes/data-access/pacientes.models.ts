export interface PrincipioActivo {
  id: number;
  nombre: string;
}

export interface PacienteRequest {
  /** ^[0-9]{5,15}$ */
  documento: string;
  /** 2..150 */
  nombre: string;
  /** Nombres de principio activo; el backend los normaliza y crea los nuevos. */
  alergias: string[];
}

export interface PacienteResponse {
  id: number;
  documento: string;
  nombre: string;
  alergias: PrincipioActivo[];
}

export interface FiltroPacientes {
  q?: string;
  page?: number;
  size?: number;
}
