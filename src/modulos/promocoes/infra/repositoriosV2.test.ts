// Promoções v2 (F6-T02.d): desconto como Ajuste e escopo sem o sentinela. Desde a F13-T04, a tela grava
// `DadosDaPromocao` (o desconto em centavos ou bp e `null` para "todas as origens"), e a edição mantém as lojas do
// escopo (AF-32). Desde a F13-T05, o PDV lê as entidades (`promocoesDaVenda`), sem o formato de tela v1.
import { describe, expect, it } from 'vitest';

import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { dadosDaPromocao, reais } from '../../../../tests/suporte/entidades';
import { COLECAO_DE_PROMOCOES, PROMOCOES } from '../colecoes';
import { promocoesDaVenda } from '../dominio/promocao';
import { ESQUEMAS_DAS_PROMOCOES } from '../modulo.esquemas';
import { criarRepositoriosDePromocoesV2 } from './repositoriosV2';

/** A mesma promoção de antes: "Leve 3" da categoria c1, 10% em todas as origens. */
const PROMO_DA_TELA = dadosDaPromocao();

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_PROMOCOES]);
  return { ...tudo, repos: criarRepositoriosDePromocoesV2(tudo.ctx) };
}

describe('promoções v2', () => {
  it('grava o desconto como Ajuste e "todas" como escopo nulo; a sessão recebe o que a tela enviou', async () => {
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
    expect(promocoes).toEqual([
      { ...PROMO_DA_TELA, id: r.valor.id, ordem: relogio.agora().getTime(), excluido: false },
    ]);
    // O PDV lê as entidades desde a F13-T05: o desconto em bp e "todas" como `null`, sem o sentinela.
    const [daVenda] = promocoesDaVenda(promocoes);
    expect(daVenda).toMatchObject({ desconto: { modo: 'percentual', bp: 1000 }, origemIds: null });
  });

  it('origens escolhidas, desconto em reais; pausar e excluir', async () => {
    const { banco, repos } = preparar();
    const r = await repos.promocoes.criar(dadosDaPromocao({ origemIds: ['o1'], desconto: reais(5) }));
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

  it('F13-T04 (AF-32): a edição mantém as lojas do escopo, que a tela não edita, e troca as origens', async () => {
    const { banco, repos } = preparar();
    const r = await repos.promocoes.criar(PROMO_DA_TELA);
    if (!r.ok) throw new Error(r.erro.codigo);
    const caminho = `${DA_EMPRESA}/Promocoes/${r.valor.id}`;
    // Outra ferramenta (ou uma versão futura) restringiu a promoção a uma loja.
    banco.semear(caminho, { ...banco.ler(caminho), escopo: { lojaIds: ['loja2'], origemIds: null } });
    await repos.promocoes.atualizar(r.valor.id, dadosDaPromocao({ nome: 'Leve 4', origemIds: ['o1'] }));
    expect(banco.ler(caminho)).toMatchObject({ nome: 'Leve 4', escopo: { lojaIds: ['loja2'], origemIds: ['o1'] } });
    expect(erroDoEsquema(ESQUEMAS_DAS_PROMOCOES, PROMOCOES, banco.ler(caminho))).toBeNull();
    // Sem lojas gravadas, continua valendo em todas.
    banco.semear(caminho, { ...banco.ler(caminho), escopo: { lojaIds: null, origemIds: ['o1'] } });
    await repos.promocoes.atualizar(r.valor.id, PROMO_DA_TELA);
    expect(banco.ler(caminho)).toMatchObject({ escopo: { lojaIds: null, origemIds: null } });
  });

  it('a venda recebe as ativas e não excluídas, com a versão, em ordem de id (F14-T07.a, D-104)', async () => {
    const { banco, repos } = preparar();
    const semear = (id: string, extra: Record<string, unknown>) =>
      banco.semear(`${DA_EMPRESA}/Promocoes/${id}`, { ativo: true, excluido: false, versao: 1, ...extra });
    semear('pr2', { versao: 3 });
    semear('pr1', {});
    semear('inativa', { ativo: false });
    semear('excluida', { excluido: true });
    semear('sem-versao', { versao: 0 });
    expect(await repos.paraAVenda.promocoesAtivas()).toEqual([
      { id: 'pr1', versao: 1 },
      { id: 'pr2', versao: 3 },
    ]);
  });
});
