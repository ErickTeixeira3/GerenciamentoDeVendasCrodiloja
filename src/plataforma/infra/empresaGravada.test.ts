// O documento `Empresas/{empresaId}` lido num lugar só (F14-T07.d; AF-53): os campos gravados e os padrões dos que
// faltam, que são os que os cinco leitores à mão usavam.
import { describe, expect, it } from 'vitest';

import { PLANO_INTERNO } from '../assinatura/assinatura';
import { empresaDoDocumento } from './empresaGravada';

describe('empresaDoDocumento (F14-T07.d)', () => {
  it('lê os campos gravados, com as datas da assinatura em Date', () => {
    const testeAte = new Date('2027-01-05T00:00:00Z');
    const desde = new Date('2026-12-22T00:00:00Z');
    expect(
      empresaDoDocumento('emp1', {
        nome: 'Crodiloja',
        documento: '00.000.000/0001-00',
        situacao: 'em_teste',
        titularUid: 'u1',
        situacaoLojas: { loja1: 'ativa', loja2: 'encerrada' },
        assinatura: {
          planoId: 'basico',
          planoVersao: 3,
          limites: { lojas: 2 },
          recursos: { lotes: true },
          testeAte: { seconds: testeAte.getTime() / 1000, nanoseconds: 0 },
          desde,
        },
        versao: 7,
      }),
    ).toEqual({
      id: 'emp1',
      nome: 'Crodiloja',
      documento: '00.000.000/0001-00',
      situacao: 'em_teste',
      titularUid: 'u1',
      situacaoLojas: { loja1: 'ativa', loja2: 'encerrada' },
      assinatura: {
        planoId: 'basico',
        planoVersao: 3,
        limites: { lojas: 2 },
        recursos: { lotes: true },
        testeAte,
        desde,
      },
      versao: 7,
    });
  });

  it('sem os campos: o nome é o id, ativa, sem titular nem lojas, plano interno desde 1970, versão 1', () => {
    expect(empresaDoDocumento('emp2', {})).toEqual({
      id: 'emp2',
      nome: 'emp2',
      documento: null,
      situacao: 'ativa',
      titularUid: '',
      situacaoLojas: {},
      assinatura: {
        planoId: 'interno',
        planoVersao: 1,
        limites: PLANO_INTERNO.limites,
        recursos: PLANO_INTERNO.recursos,
        testeAte: null,
        desde: new Date(0),
      },
      versao: 1,
    });
  });

  it('a situação das lojas e a assinatura que não são mapas valem como ausentes', () => {
    const empresa = empresaDoDocumento('emp3', { situacaoLojas: ['loja1'], assinatura: 'basico', documento: 12 });
    expect(empresa.situacaoLojas).toEqual({});
    expect(empresa.assinatura.planoId).toBe('interno');
    expect(empresa.documento).toBeNull();
  });
});
