import { describe, expect, it } from 'vitest';

import { DOCUMENTOS_LEGAIS_ATUAIS, registrarAceites, termosPendentes } from './termos';

describe('plataforma/dominio/termos (F8-T13)', () => {
  it('identifica documentos pendentes quando não aceitos ou com versão antiga', () => {
    expect(termosPendentes([])).toEqual(DOCUMENTOS_LEGAIS_ATUAIS);

    const antigos = [
      { documento: 'termos_uso', versao: '0.9', em: new Date('2026-01-01T00:00:00Z') },
      { documento: 'politica_privacidade', versao: '1.0', em: new Date('2026-01-01T00:00:00Z') },
    ];
    expect(termosPendentes(antigos).map((d) => d.documento)).toEqual(['termos_uso']);

    const completos = DOCUMENTOS_LEGAIS_ATUAIS.map((d) => ({
      documento: d.documento,
      versao: d.versao,
      em: new Date('2026-12-01T00:00:00Z'),
    }));
    expect(termosPendentes(completos)).toEqual([]);
  });

  it('registra novos aceites preservando histórico anterior e evitando duplicatas', () => {
    const t1 = new Date('2026-01-01T00:00:00Z');
    const t2 = new Date('2026-12-17T12:00:00Z');
    const anteriores = [{ documento: 'termos_uso', versao: '0.9', em: t1 }];
    const atualizados = registrarAceites(anteriores, DOCUMENTOS_LEGAIS_ATUAIS, t2);
    expect(atualizados).toHaveLength(3);
    expect(termosPendentes(atualizados)).toEqual([]);

    const repetidos = registrarAceites(atualizados, DOCUMENTOS_LEGAIS_ATUAIS, t2);
    expect(repetidos).toHaveLength(3);
  });
});
