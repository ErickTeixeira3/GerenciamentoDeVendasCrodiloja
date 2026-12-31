// Repositório v2 do módulo empresa (F8-T09, F8-T10, F8-T12): leitura de uso, assinatura e lojas. Criar e encerrar loja
// são os casos de uso de `aplicacao/lojas.ts` (F15-T05.h, AF-75), com as portas ligadas aqui; a exportação fica no
// `exportacaoV2.ts` (F15-T02.b). Desde a F14-T05 (AF-31, AF-51), uma leitura que falha volta com o motivo, e não como
// "não existe" ou vazio. Desde a F14-T07.d (AF-53), o documento da empresa é lido pelo `empresaDoDocumento`.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { diaNoFuso } from '@plataforma/dominio/datas';
import { exigirExistente, resultadoDe, sucesso } from '@plataforma/dominio/erros';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';

import type { DadosDaEmpresaParaTela, RepositorioDaEmpresa } from '../aplicacao/empresa';
import {
  documentosIniciais,
  FUSO_BRASIL_PADRAO,
  type DeclaracaoDeColecao,
  type Inicializador,
  type LojaResumo,
  type Registro,
  type UsoDaEmpresa,
} from '../aplicacao/empresaRegras';
import { gravarIniciais } from '../aplicacao/inicializacao';
import { criarLoja, encerrarLoja, type DependenciasDasLojas } from '../aplicacao/lojas';
import { gravacaoDosIniciaisV2, lerEmpresaV2, type ChavesDaEmpresa } from './criadorDeEmpresaV2';
import { criarExportacaoV2 } from './exportacaoV2';

function lojaDeDoc(id: string, d: Dados): LojaResumo {
  const loc = (d['localizacao'] ?? {}) as Dados;
  return {
    id,
    nome: String(d['nome'] ?? id),
    situacao: String(d['situacao'] ?? 'ativa'),
    fusoHorario: typeof loc['fusoHorario'] === 'string' && loc['fusoHorario'] ? loc['fusoHorario'] : FUSO_BRASIL_PADRAO,
    versao: Number(d['versao']) || 1,
  };
}

export function criarRepositorioDaEmpresaV2(
  ctx: ContextoDoRepositorioV2,
  deps: {
    readonly fonteDeDados: FonteDeDados;
    readonly chaves: ChavesDaEmpresa;
    readonly declaracoes: readonly DeclaracaoDeColecao[];
    readonly inicializadores: Registro<Inicializador>;
    readonly fusoHorario: string;
  },
): RepositorioDaEmpresa {
  const { chaves } = deps;
  const lerEmpresa = () => lerEmpresaV2(ctx, chaves.empresas, ctx.empresaId);
  const entidades = (colecao: string, entidade: string) =>
    criarEntidadesV2(colecao, ctx, { entidade, versionada: false, lojaId: null });
  const lojas: DependenciasDasLojas = {
    empresaId: ctx.empresaId,
    unidadeDeTrabalho: ctx.unidadeDeTrabalho,
    relogio: ctx.relogio,
    geradorDeId: ctx.geradorDeId,
    contadorDeUso: ctx.contadorDeUso,
    limites: ctx.limites,
    empresas: entidades(chaves.empresas, 'Empresa'),
    lojas: entidades(chaves.lojas, 'Loja'),
    lerEmpresa,
    async lerLoja(id) {
      const lida = await resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.lojas, id }));
      if (!lida.ok) return lida;
      return sucesso(lida.valor ? { documento: lida.valor, loja: lojaDeDoc(id, lida.valor) } : null);
    },
    inicializarLoja(lojaId) {
      const onde = { empresaId: ctx.empresaId, lojaId };
      const sessao = deps.fonteDeDados.abrirSessao(onde);
      const uso = { contadorDeUso: ctx.contadorDeUso, agora: ctx.relogio.agora() };
      return gravarIniciais(
        gravacaoDosIniciaisV2(sessao, { ...ctx, leitor: sessao.leitor }, uso, lojaId),
        documentosIniciais(deps.inicializadores, 'loja', onde),
      );
    },
  };

  return {
    async carregar() {
      const lida = exigirExistente(await lerEmpresa());
      if (!lida.ok) return lida;
      const { empresa } = lida.valor;
      let lojasDocs;
      const todas = await resultadoDe(ctx.leitor.consultarColecao(chaves.lojas, []));
      if (todas.ok) lojasDocs = todas.valor;
      else if (todas.erro.codigo !== 'acesso.negado') return todas;
      else {
        // Gerente de loja em empresa multi-loja só lê a própria loja.
        const atual = await resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.lojas, id: ctx.lojaId }));
        if (!atual.ok) return atual;
        lojasDocs = atual.valor ? [{ id: ctx.lojaId, dados: atual.valor }] : [];
      }
      const lojas = lojasDocs
        .filter((d) => d.dados['excluido'] !== true)
        .map((d) => lojaDeDoc(d.id, d.dados))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

      const mes = diaNoFuso(ctx.relogio.agora(), deps.fusoHorario).slice(0, 7);
      // O uso só é lido por quem vê o plano (`assinatura.ver`, como nas regras): para os outros, `null`, e a tela não o
      // mostra. Qualquer outra falha volta com o motivo (F14-T05; antes, virava 0).
      const usoLido = await resultadoDe(
        Promise.all([
          ctx.leitor.lerDocumento({ colecao: chaves.usoAtual }),
          ctx.leitor.lerDocumento({ colecao: chaves.usoDoMes, id: mes }),
        ]),
      );
      if (!usoLido.ok && usoLido.erro.codigo !== 'acesso.negado') return usoLido;
      if (!usoLido.ok) return sucesso({ empresa, lojas, uso: null });
      const [usoAtualDoc, usoMesDoc] = usoLido.valor;
      const uso: UsoDaEmpresa = {
        lojas: Number(usoAtualDoc?.['lojas']) || 0,
        produtos: Number(usoAtualDoc?.['produtos']) || 0,
        depositos: Number(usoAtualDoc?.['depositos']) || 0,
        membros: Number(usoAtualDoc?.['membros']) || 0,
        fotos: Number(usoAtualDoc?.['fotos']) || 0,
        vendasMes: Number(usoMesDoc?.['vendas']) || 0,
        mesReferencia: mes,
      };
      const saida: DadosDaEmpresaParaTela = { empresa, lojas, uso };
      return sucesso(saida);
    },

    /** O id da loja nova, que a tela guarda para repetir a mesma criação depois de uma falha (F11-T07.b). */
    novoIdDeLoja: () => ctx.geradorDeId.novoId(),

    criarLoja: (entrada) => criarLoja(lojas, entrada),
    encerrarLoja: (lojaId) => encerrarLoja(lojas, lojaId),

    ...criarExportacaoV2(ctx, deps),
  };
}
