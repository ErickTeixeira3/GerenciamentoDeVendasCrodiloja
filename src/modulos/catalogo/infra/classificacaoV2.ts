// Repositório v2 das classificações do catálogo (Categorias e Colecoes), extraído de `repositoriosV2.ts` para manter
// cada arquivo dentro do limite de linhas.
import { nomeDeBusca } from '@plataforma/dominio/texto';
import { ouvirComEstado, type AoFalhar, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { compararPorNome, listaComExcluidos, type RegistroDeTela } from '@plataforma/infra/listasDeTela';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { AoMudarTelaV1, ObjetoDaTelaV1 } from '@plataforma/infra/telaV1';
import type { ClassificacaoDoCatalogo } from '../dominio/entidades';

const nomeClassificacao = (dados: RegistroDeTela): string =>
  typeof dados['nome'] === 'string' && dados['nome'] ? dados['nome'] : 'Sem Nome';

const classificacaoDeV2 = (id: string, dados: RegistroDeTela): ClassificacaoDoCatalogo => ({
  id,
  nome: nomeClassificacao(dados),
  excluido: Boolean(dados['excluido']),
});

const classificacaoParaTela = (id: string, dados: RegistroDeTela): ObjetoDaTelaV1 => ({
  id,
  ...dados,
  nome: nomeClassificacao(dados),
});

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
          aoMudar(listaComExcluidos(docs.map((d) => classificacaoParaTela(d.id, d.dados)).sort(compararPorNome))),
        aoFalhar,
      ),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<ClassificacaoDoCatalogo[]>) => void) =>
      ouvirComEstado<ClassificacaoDoCatalogo[]>(
        (pronto, falhou) =>
          base.ouvirDocumentos((docs) => pronto(docs.map((d) => classificacaoDeV2(d.id, d.dados))), falhou),
        aoMudar,
      ),
    criar: (nome: string) =>
      base.criar({ nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'criar', resumo: `${rotulo} "${nome}" criada` }),
    renomear: (id: string, nome: string, _nomeAntigo: string | null = null) =>
      base.atualizar(id, { nome, nomeBusca: nomeDeBusca(nome) }, { acao: 'renomear' }),
    excluir: (id: string) => base.excluir(id, { acao: 'excluir' }),
  };
}
