// A ordem das listas do modal de origens (F5-T07). Desde a F13-T04, o modal recebe as entidades: a leitura do formato
// das telas antigas (`origensDaTelaV1` e `depositosDaTelaV1`) saiu, e a lista das origens é a do domínio
// (`dominio/origem.test.ts`).
import { describe, expect, it } from 'vitest';

import { emOrdemDeNome } from './listas';

describe('listas do modal de origens', () => {
  it('ordena A-Z sem diferenciar maiúsculas e acentos, sem mexer na lista recebida', () => {
    const lista = [{ nome: 'beta' }, { nome: 'Évora' }, { nome: 'Alfa' }, { nome: 'eta' }];
    expect(emOrdemDeNome(lista).map((o) => o.nome)).toEqual(['Alfa', 'beta', 'eta', 'Évora']);
    expect(lista[0]!.nome).toBe('beta');
  });
});
