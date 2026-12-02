export type Consulta = { tipo: 'formula'; numero: string } | { tipo: 'documento'; documento: string };

/**
 * Clasifica lo que escribió la persona: número de fórmula (F-21755, f21755) o
 * documento de paciente (5 a 15 dígitos, igual que la validación del backend).
 */
export function interpretarConsulta(texto: string): Consulta | null {
  const limpio = texto.trim();
  const formula = /^F-?(\d+)$/i.exec(limpio);
  if (formula) return { tipo: 'formula', numero: `F-${formula[1]}` };
  if (/^\d{5,15}$/.test(limpio)) return { tipo: 'documento', documento: limpio };
  return null;
}
