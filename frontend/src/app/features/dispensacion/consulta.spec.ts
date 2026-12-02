import { interpretarConsulta } from './consulta';

describe('interpretarConsulta', () => {
  it('reconoce números de fórmula y los normaliza', () => {
    expect(interpretarConsulta('F-21755')).toEqual({ tipo: 'formula', numero: 'F-21755' });
    expect(interpretarConsulta(' f21755 ')).toEqual({ tipo: 'formula', numero: 'F-21755' });
  });

  it('reconoce documentos de 5 a 15 dígitos', () => {
    expect(interpretarConsulta('1032456789')).toEqual({ tipo: 'documento', documento: '1032456789' });
  });

  it('rechaza lo demás', () => {
    expect(interpretarConsulta('1234')).toBeNull();
    expect(interpretarConsulta('Gladys')).toBeNull();
  });
});
