// Repositório v2 do módulo empresa (F8-T09, F8-T10, F8-T12): leitura de uso/assinatura, criação e encerramento de
// lojas dentro do limite do plano; a exportação fica no `exportacaoV2.ts` (F15-T02.b). Desde a F14-T05 (AF-31, AF-51),
// uma leitura que falha volta com o motivo, e não como "não existe" ou vazio. Desde a F14-T07.d (AF-53), o documento da
// empresa é lido pelo `empresaDoDocumento` da plataforma.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { diaNoFuso } from '@plataforma/dominio/datas';
import { erroApp, exigirExistente, falha, resultadoDe, sucesso } from '@plataforma/dominio/erros';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import { empresaDoDocumento } from '@plataforma/infra/empresaGravada';
import type { FonteDeDados } from '@plataforma/infra/fonteDeDados';
import { criarEntidadesV2, gravarEConfirmar } from '@plataforma/infra/repositorioBaseV2';
import type { ContextoDoRepositorioV2 } from '@plataforma/infra/repositorioDeTelaV2';

import type { DadosDaEmpresaParaTela, RepositorioDaEmpresa } from '../aplicacao/empresa';
import {
  documentosIniciais,
  FUSO_BRASIL_PADRAO,
  montarDadosNovaLoja,
  podeEncerrarLoja,
  type DeclaracaoDeColecao,
  type EntradaDeNovaLoja,
  type Inicializador,
  type LojaResumo,
  type Registro,
  type UsoDaEmpresa,
} from '../aplicacao/empresaRegras';
import { aplicarInicializadores, lerSeExiste, type ChavesDaEmpresa } from './criadorDeEmpresaV2';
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
  const empresaEnt = criarEntidadesV2(chaves.empresas, ctx, { entidade: 'Empresa', versionada: false, lojaId: null });
  const lojasEnt = criarEntidadesV2(chaves.lojas, ctx, { entidade: 'Loja', versionada: false, lojaId: null });
  const lerEmpresaDoc = () => resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.empresas, id: ctx.empresaId }));

  /** O primeiro passo da loja nova: a loja, a situação dela na empresa e o uso (+1), num lote. */
  async function criarSoALoja(lojaId: string, dadosLoja: ReturnType<typeof montarDadosNovaLoja>) {
    if (ctx.limites) {
      const lim = await ctx.limites.conferir('lojas', 1);
      if (!lim.ok) return lim;
    }
    const empLida = exigirExistente(await lerEmpresaDoc());
    if (!empLida.ok) return empLida;
    const empDoc = empLida.valor;
    const situacaoLojas = { ...empresaDoDocumento(ctx.empresaId, empDoc).situacaoLojas, [lojaId]: 'ativa' };
    return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
      const gravLoja = lojasEnt.criar(
        lote,
        dadosLoja,
        { acao: 'criar', evento: 'LojaCriada', resumo: `Loja ${dadosLoja.nome}` },
        lojaId,
      );
      empresaEnt.editar(
        lote,
        ctx.empresaId,
        empDoc,
        { situacaoLojas },
        { acao: 'criar_loja', evento: 'LojaCriada', resumo: `Loja ${dadosLoja.nome} adicionada` },
      );
      ctx.contadorDeUso.contar(lote, {
        recurso: 'lojas',
        quantidade: 1,
        em: ctx.relogio.agora(),
        operacao: gravLoja.auditoriaId,
      });
    });
  }

  return {
    async carregar() {
      const empLida = exigirExistente(await lerEmpresaDoc());
      if (!empLida.ok) return empLida;
      const empresa = empresaDoDocumento(ctx.empresaId, empLida.valor);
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

    /**
     * Cria a loja (com a situação na empresa e o uso, num lote) e as configurações dela (os inicializadores). Retomável
     * (F11-T07.b, AF-09): com o `lojaId` de uma tentativa que falhou no meio, a loja que já existe não é criada nem
     * contada de novo, e só o que faltou é gravado.
     */
    async criarLoja(entrada: EntradaDeNovaLoja) {
      if (!entrada.nome.trim()) return falha(erroApp('dados.invalidos'));
      const lojaId = entrada.lojaId?.trim() || ctx.geradorDeId.novoId();
      if (!ehIdDeDocumento(lojaId)) return falha(erroApp('dados.invalidos'));
      const lida = entrada.lojaId ? await lerSeExiste(ctx, { colecao: chaves.lojas, id: lojaId }) : sucesso(null);
      if (!lida.ok) return lida;
      const jaCriada = lida.valor;
      const dadosLoja = montarDadosNovaLoja(entrada);
      if (!jaCriada) {
        const criada = await criarSoALoja(lojaId, dadosLoja);
        if (!criada.ok) return criada;
      }

      const sessaoLoja = deps.fonteDeDados.abrirSessao({ empresaId: ctx.empresaId, lojaId });
      const docsLoja = documentosIniciais(deps.inicializadores, 'loja', { empresaId: ctx.empresaId, lojaId });
      const init = await aplicarInicializadores(
        docsLoja,
        'loja',
        sessaoLoja,
        { ...ctx, leitor: sessaoLoja.leitor },
        ctx.contadorDeUso,
        ctx.relogio.agora(),
        lojaId,
      );
      if (!init.ok) return init;

      // A loja que já existia volta como está (nome, fuso, situação e versão do documento).
      if (jaCriada) return sucesso(lojaDeDoc(lojaId, jaCriada));
      return sucesso({
        id: lojaId,
        nome: dadosLoja.nome,
        situacao: 'ativa',
        fusoHorario: dadosLoja.localizacao.fusoHorario,
        versao: 1,
      });
    },

    async encerrarLoja(lojaId: string) {
      const empLida = exigirExistente(await lerEmpresaDoc());
      if (!empLida.ok) return empLida;
      const empDoc = empLida.valor;
      const situacaoAtual = empresaDoDocumento(ctx.empresaId, empDoc).situacaoLojas;
      if (!podeEncerrarLoja(situacaoAtual, lojaId)) {
        return falha(erroApp('dados.invalidos', { detalhes: { motivo: 'ultimaLojaAtiva' } }));
      }
      const lojaLida = exigirExistente(
        await resultadoDe(ctx.leitor.lerDocumento({ colecao: chaves.lojas, id: lojaId })),
      );
      if (!lojaLida.ok) return lojaLida;
      const lojaDoc = lojaLida.valor;

      return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        const gravLoja = lojasEnt.editar(
          lote,
          lojaId,
          lojaDoc,
          { situacao: 'encerrada' },
          { acao: 'encerrar', evento: 'LojaEncerrada', resumo: `Loja ${String(lojaDoc['nome'] ?? lojaId)} encerrada` },
        );
        empresaEnt.editar(
          lote,
          ctx.empresaId,
          empDoc,
          { situacaoLojas: { ...situacaoAtual, [lojaId]: 'encerrada' } },
          { acao: 'encerrar_loja', evento: 'LojaEncerrada', resumo: `Loja ${lojaId} encerrada` },
        );
        ctx.contadorDeUso.contar(lote, {
          recurso: 'lojas',
          quantidade: -1,
          em: ctx.relogio.agora(),
          operacao: gravLoja.auditoriaId,
        });
      });
    },

    ...criarExportacaoV2(ctx, deps),
  };
}
