// Repositório v2 das classificações do catálogo (Categorias e Colecoes), extraído de `repositoriosV2.ts` para manter
// cada arquivo dentro do limite de linhas. A sessão recebe as entidades (F13-T01), excluídas inclusive.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { nomeDeBusca } from '@plataforma/dominio/texto';
import { ouvirComEstado, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioDeTelaV2, type ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';
import type { ClassificacaoDoCatalogo } from '../dominio/entidades';

const classificacaoDeV2 = (id: string, dados: Dados): ClassificacaoDoCatalogo => ({
  id,
  nome: typeof dados['nome'] === 'string' && dados['nome'] ? dados['nome'] : 'Sem Nome',
  excluido: Boolean(dados['excluido']),
});

export function criarRepositorioDeClassificacaoV2(
  colecao: string,
  entidade: 'Categoria' | 'Colecao',
  rotulo: string,
  ctx: ContextoDoRepositorioV2,
) {
  const base = criarRepositorioDeTelaV2(colecao, ctx, { entidade, versionada: false, daLoja: false });
  return {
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
