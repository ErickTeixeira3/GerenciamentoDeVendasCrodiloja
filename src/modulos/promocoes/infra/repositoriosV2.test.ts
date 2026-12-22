// Promoções v2 (F6-T02.d): desconto como Ajuste, escopo sem o sentinela e a tela com o formato de hoje.
import { describe, expect, it } from 'vitest';

import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { COLECAO_DE_PROMOCOES, PROMOCOES } from '../colecoes';
import { ESQUEMAS_DAS_PROMOCOES } from '../modulo.esquemas';
import { promocoesParaTelaV1 } from '../ui/listasDaTelaV1';
import { criarRepositoriosDePromocoesV2 } from './repositoriosV2';

const PROMO_DA_TELA = {
  nome: 'Leve 3',
  ativo: true,
  tipoAlvo: 'categoria',
  alvoIds: ['c1'],
  quantidadeMinima: 3,
  modoAplicacao: 'lote',
  tipoDesconto: 'pct',
  valorDesconto: 10,
  origemIds: ['todas'],
};

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_PROMOCOES]);
  return { ...tudo, repos: criarRepositoriosDePromocoesV2(tudo.ctx) };
}

describe('promoções v2', () => {
  it('grava o desconto como Ajuste e "todas" como escopo nulo; a tela recebe o formato de hoje', async () => {
    const { banco, repos, relogio } = preparar();
    const r = await repos.promocoes.criar(PROMO_DA_TELA);
    if (!r.ok) throw new Error(r.erro.codigo);
    const gravada = banco.ler(`${DA_EMPRESA}/Promocoes/${r.valor.id}`);
    expect(gravada).toMatchObject({
      tipo: 'quantidade',
      desconto: { modo: 'percentual', bp: 1000 },
      escopo: { lojaIds: null, origemIds: null },
      ordem: relogio.agora().getTime(),
    });
    expect(erroDoEsquema(ESQUEMAS_DAS_PROMOCOES, PROMOCOES, gravada)).toBeNull();
    // F13-T01: o listener entrega as entidades; a lista da tela sai do conversor da `ui`.
    const promocoes = await primeiraLista(valoresDe(repos.promocoes.ouvir));
    expect(promocoes).toMatchObject([{ id: r.valor.id, nome: 'Leve 3', origemIds: null, excluido: false }]);
    const [tela] = promocoesParaTelaV1(promocoes);
    expect(tela).toMatchObject(PROMO_DA_TELA);
  });

  it('origens escolhidas, desconto em reais; pausar e excluir', async () => {
    const { banco, repos } = preparar();
    const r = await repos.promocoes.criar({
      ...PROMO_DA_TELA,
      origemIds: ['o1'],
      tipoDesconto: 'val',
      valorDesconto: 5,
    });
    if (!r.ok) throw new Error(r.erro.codigo);
    const caminho = `${DA_EMPRESA}/Promocoes/${r.valor.id}`;
    expect(banco.ler(caminho)).toMatchObject({
      desconto: { modo: 'valor', centavos: 500 },
      escopo: { origemIds: ['o1'] },
    });
    await repos.promocoes.atualizar(r.valor.id, { ...PROMO_DA_TELA, nome: 'Leve 4' });
    await repos.promocoes.alternarAtivo(r.valor.id, true);
    await repos.promocoes.excluir(r.valor.id);
    expect(banco.ler(caminho)).toMatchObject({ nome: 'Leve 4', ativo: false, excluido: true, versao: 4 });
    expect(erroDoEsquema(ESQUEMAS_DAS_PROMOCOES, PROMOCOES, banco.ler(caminho))).toBeNull();
  });
});
