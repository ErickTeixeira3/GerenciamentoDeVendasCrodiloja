// Repositório v2 das classificações do catálogo (Categorias e Colecoes), extraído de `repositoriosV2.ts` para manter
// cada arquivo dentro do limite de linhas.
import { nomeDeBusca } from '@plataforma/dominio/texto';
import { ouvirComEstado, type AoFalhar, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { compararNomeV1, listaComExcluidosV1 } from '@plataforma/infra/v1';
import type { ClassificacaoDoCatalogo } from '../dominio/entidades';
import { classificacaoDeV1, classificacaoParaTelaV1 } from './mapperV1';

export function criarRepositorioDeClassificacaoV2(
  colecao: string,
  entidade: 'Categoria' | 'Colecao',
  rotulo: string,
  ctx: ContextoDoRepositorioV2,
) {
  const base = criarRepositorioDeTelaV2(colecao, ctx, { entidade, versionada: false, daLoja: false });
  return {
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      base.ouvirDocumentos(
        (docs) =>
          aoMudar(listaComExcluidosV1(docs.map((d) => classificacaoParaTelaV1(d.id, d.dados)).sort(compararNomeV1))),
        aoFalhar,
      ),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<ClassificacaoDoCatalogo[]>) => void) =>
      ouvirComEstado<ClassificacaoDoCatalogo[]>(
        (pronto, falhou) =>
          base.ouvirDocumentos((docs) => pronto(docs.map((d) => classificacaoDeV1(d.id, d.dados))), falhou),
        aoMudar,
      ),
    criar: (nome: string) =>
      base.criar({ nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'criar', resumo: `${rotulo} "${nome}" criada` }),
    /** O nome antigo vem do documento anterior, na auditoria; o parâmetro do v1 fica só pela assinatura. */
    renomear: (id: string, nome: string, _nomeAntigo: string | null = null) =>
      base.atualizar(id, { nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'renomear' }),
    excluir: (id: string) => base.excluir(id, { acao: 'excluir' }),
  };
}
