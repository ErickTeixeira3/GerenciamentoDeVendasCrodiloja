import { describe, expect, it } from 'vitest';

import { configDePagamentosDeV1, formasPadraoParaTelaV1 } from './mapperV1';

describe('mapper v1 das formas de pagamento', () => {
  it('formato antigo (só desconto), novo e ausente', () => {
    const config = configDePagamentosDeV1({
      pix: { ativo: true, tipo: 'pct', valor: 5 },
      credito: { taxa: { ativo: true, tipo: 'pct', valor: 3 }, desconto: { ativo: false, tipo: 'pct', valor: 0 } },
    });
    expect(config['pix']?.desconto).toEqual({ ativo: true, ajuste: { modo: 'percentual', bp: 500 } });
    expect(config['credito']?.taxa).toEqual({ ativo: true, ajuste: { modo: 'percentual', bp: 300 } });
    expect(configDePagamentosDeV1('x')['dinheiro']?.desconto.ativo).toBe(false);
  });

  it('o padrão das telas quando o documento não existe', () => {
    expect(Object.keys(formasPadraoParaTelaV1())).toEqual(['pix', 'dinheiro', 'debito', 'credito']);
  });
});
