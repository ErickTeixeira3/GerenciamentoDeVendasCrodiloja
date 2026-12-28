// Formas de pagamento v2 (F6-T02.d): um documento só, versionado (M5). Desde a F13-T04, a aba grava a configuração
// em centavos e bp (`ConfigDePagamentos`); desde a F13-T05, o PDV também lê as formas gravadas, pela configuração da
// venda (`configDePagamentosDasFormas`), sem o formato de tela v1.
import { describe, expect, it } from 'vitest';

import {
  criarContextoV2EmMemoria,
  DA_EMPRESA,
  DA_LOJA,
  erroDoEsquema,
  primeiraLista,
  valoresDe,
} from '../../../../tests/suporte/contextoV2';
import { configDeTeste, pct, reais } from '../../../../tests/suporte/entidades';
import { DOCUMENTO_DAS_FORMAS, FORMAS_DE_PAGAMENTO } from '../colecoes';
import { configDePagamentosDasFormas } from '../dominio/configuracao';
import { ESQUEMAS_DE_PAGAMENTOS } from '../modulo.esquemas';
import { criarRepositoriosDePagamentosV2 } from './repositoriosV2';
import { REGISTROS } from '../../../../tests/suporte/registros';

const CAMINHO = `${DA_LOJA}/Configuracoes/formasPagamento`;

function preparar() {
  const tudo = criarContextoV2EmMemoria([DOCUMENTO_DAS_FORMAS]);
  return { ...tudo, repos: criarRepositoriosDePagamentosV2(tudo.ctx, REGISTROS.formasDePagamento) };
}

// F13-T01: o listener entrega as formas gravadas (ou `null`); a configuração da venda sai delas (F13-T05).
const configDaVenda = async () =>
  configDePagamentosDasFormas(
    await primeiraLista(valoresDe(preparado.repos.formas.ouvir)),
    REGISTROS.formasDePagamento,
  );
let preparado = preparar();

describe('formas de pagamento v2', () => {
  it('sem documento, a venda recebe o padrão de hoje; salvar cria a versão 1 e depois edita', async () => {
    preparado = preparar();
    const { banco, repos } = preparado;
    expect(await primeiraLista(valoresDe(repos.formas.ouvir))).toBeNull();
    // O padrão de hoje: as 4 formas desligadas.
    expect(await configDaVenda()).toEqual(configDeTeste());

    // A mesma configuração de antes: 5% de desconto no Pix e 2,5% de taxa no débito; as outras, desligadas.
    const config = configDeTeste({
      pix: { desconto: { ativo: true, ajuste: pct(5) } },
      debito: { taxa: { ativo: true, ajuste: pct(2.5) } },
    });
    expect(await repos.formas.salvar(config)).toEqual({ ok: true, valor: undefined });
    expect(banco.ler(CAMINHO)).toMatchObject({
      versao: 1,
      metodos: {
        pix: { habilitado: true, desconto: { ativo: true, modo: 'percentual', bp: 500 } },
        debito: { taxa: { ativo: true, modo: 'percentual', bp: 250 } },
        dinheiro: { taxa: { ativo: false } },
      },
    });
    expect(erroDoEsquema(ESQUEMAS_DE_PAGAMENTOS, FORMAS_DE_PAGAMENTO, banco.ler(CAMINHO))).toBeNull();
    expect(await configDaVenda()).toEqual(config);

    await repos.formas.salvar({
      ...config,
      dinheiro: { ...config['dinheiro']!, desconto: { ativo: true, ajuste: reais(3) } },
    });
    expect(banco.ler(CAMINHO)).toMatchObject({
      versao: 2,
      metodos: { dinheiro: { desconto: { ativo: true, modo: 'valor', centavos: 300 } } },
    });
    expect(banco.ler(`${CAMINHO}/Versoes/2`)).toMatchObject({ versao: 2 });
    expect(banco.ler(`${DA_EMPRESA}/Auditoria/FormasPagamento-loja1-2`)).toMatchObject({ lojaId: 'loja1' });
  });
});
