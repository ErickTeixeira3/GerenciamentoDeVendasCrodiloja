// Contrato das participações e das portas-base (F15-T01): os mesmos documentos nos dois adaptadores.
import { beforeEach, describe, expect, it } from 'vitest';

import type { AutoriaV2 } from '@plataforma/aplicacao/documentosV2';
import type { Lote } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso } from '@plataforma/dominio/erros';
import { criarGeradorSequencial } from '@plataforma/infra/adaptadores';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import type { DadosDaSessao } from '@plataforma/infra/fonteDeDados';
import { criarLimitesV2 } from '@plataforma/infra/limites';
import { criarContadoresV2, criarEntidadesV2, criarRegistrosV2 } from '@plataforma/infra/repositorioBaseV2';

import { CONTEXTO, DA_EMPRESA, enviarTudo, PRODUTOS, type AmbienteDoContrato, type CriarAmbiente } from './ambiente';

const HORA = expect.any(Date) as Date;

export function contratoDasParticipacoes(criar: CriarAmbiente): void {
  describe('LeituraDasParticipacoesV2', () => {
    it('os membros da conta em todas as empresas (também os inativos), uma empresa pelo id e todas elas', async () => {
      const amb = await criar();
      const membro = (uid: string, ativo = true) => ({ uid, ativo });
      await amb.semear('Empresas/emp1', { nome: 'Um' });
      await amb.semear('Empresas/emp2', { nome: 'Dois' });
      await amb.semear('Empresas/emp1/Membros/u1', membro('u1'));
      await amb.semear('Empresas/emp1/Membros/u2', membro('u2'));
      await amb.semear('Empresas/emp2/Membros/u1', membro('u1', false));
      const leitura = amb.fonte.leitorDeParticipacoes({ membros: 'empresa/Membros', empresas: 'global/Empresas' });
      const porEmpresa = [...(await leitura.membrosDaConta('u1'))].sort((a, b) =>
        a.empresaId.localeCompare(b.empresaId),
      );
      expect(porEmpresa).toEqual([
        { empresaId: 'emp1', dados: membro('u1') },
        { empresaId: 'emp2', dados: membro('u1', false) },
      ]);
      expect(await leitura.membrosDaConta('u9')).toEqual([]);
      expect(await leitura.empresa('emp2')).toEqual({ id: 'emp2', dados: { nome: 'Dois' } });
      expect(await leitura.empresa('emp9')).toBeNull();
      expect((await leitura.empresas()).map((e) => e.id)).toEqual(['emp1', 'emp2']);
    });
  });
}

export function contratoDasPortasBase(criar: CriarAmbiente): void {
  describe('portas-base (EntidadesV2, RegistrosV2, ContadoresV2, ContadorDeUso e LimitesDoPlano)', () => {
    let amb: AmbienteDoContrato;
    let sessao: DadosDaSessao;
    beforeEach(async () => {
      amb = await criar();
      sessao = amb.fonte.abrirSessao(CONTEXTO);
    });
    const gravar = async (montar: (lote: Lote) => void) => {
      const lote = sessao.unidadeDeTrabalho.lote();
      montar(lote);
      expect(await enviarTudo(lote)).toEqual(sucesso(undefined));
    };
    const autoria = (acao: string): AutoriaV2 => ({ acao });

    it('EntidadesV2: criar, editar e excluir gravam os metadados, a versão, o histórico e a auditoria', async () => {
      const entidades = criarEntidadesV2(
        PRODUTOS,
        {
          leitor: sessao.leitor,
          geradorDeId: criarGeradorSequencial(),
          uid: () => 'u1',
          appVersao: '0.0.0+contrato',
          auditoria: 'empresa/Auditoria',
        },
        { entidade: 'Produto', versionada: true, lojaId: null },
      );
      await gravar((l) => entidades.criar(l, { nome: 'Botton' }, autoria('criar'), 'p1'));
      for (const mudar of ['editar', 'excluir'] as const) {
        const anterior = await entidades.lerDoCache('p1');
        if (!anterior) throw new Error('fora do cache');
        await gravar((l) =>
          mudar === 'editar'
            ? entidades.editar(l, 'p1', anterior, { nome: 'Pin' }, autoria('editar'))
            : entidades.excluir(l, 'p1', anterior, autoria('excluir')),
        );
      }
      const metadados = {
        criadoEm: HORA,
        criadoPorUid: 'u1',
        atualizadoEm: HORA,
        atualizadoPorUid: 'u1',
        schemaVersao: 2,
      };
      const ativo = { ...metadados, excluido: false, excluidoEm: null, excluidoPorUid: null };
      const excluido = { ...metadados, excluido: true, excluidoEm: HORA, excluidoPorUid: 'u1' };
      const P1 = `${DA_EMPRESA}/Produtos/p1`;
      expect(await amb.ler(P1)).toEqual({ ...excluido, nome: 'Pin', versao: 3 });
      expect(await amb.ler(`${P1}/Versoes/1`)).toEqual({ ...ativo, nome: 'Botton', versao: 1, vigenteDesde: HORA });
      expect(await amb.ler(`${P1}/Versoes/2`)).toEqual({ ...ativo, nome: 'Pin', versao: 2, vigenteDesde: HORA });
      expect(await amb.ler(`${P1}/Versoes/3`)).toEqual({ ...excluido, nome: 'Pin', versao: 3, vigenteDesde: HORA });
      expect(await amb.ler(`${DA_EMPRESA}/Auditoria/Produto-p1-2`)).toMatchObject({
        acao: 'editar',
        versao: 2,
        uid: 'u1',
        em: HORA,
        alteracoes: { nome: { antes: 'Botton', depois: 'Pin' } },
      });
    });

    it('RegistrosV2 e ContadoresV2: o registro com autor e hora; o contador soma e cria o documento que falta', async () => {
      const registros = criarRegistrosV2('empresa/Auditoria', {
        geradorDeId: criarGeradorSequencial(),
        uid: () => 'u1',
      });
      const contadores = criarContadoresV2(PRODUTOS);
      let id = '';
      await gravar((l) => {
        id = registros.registrar(l, { motivo: 'teste' });
        contadores.incrementar(l, 'd1', { porVariante: { p1: 5 } }, 'op-1', { lojaIds: ['loja1'] });
      });
      await gravar((l) => contadores.incrementar(l, 'd1', { porVariante: { p1: -2, p2: 1 } }, 'op-2'));
      expect(await amb.ler(`${DA_EMPRESA}/Auditoria/${id}`)).toEqual({
        motivo: 'teste',
        uid: 'u1',
        em: HORA,
        schemaVersao: 2,
      });
      expect(await amb.ler(`${DA_EMPRESA}/Produtos/d1`)).toEqual({
        porVariante: { p1: 3, p2: 1 },
        lojaIds: ['loja1'],
        atualizadoEm: HORA,
        ultimaOperacao: 'op-2',
        schemaVersao: 2,
      });
    });

    it('ContadorDeUso e LimitesDoPlano: o uso somado no lote é o que o limite confere no servidor', async () => {
      const contador = criarContadorDeUsoV2({
        usoAtual: criarContadoresV2('empresa/Uso/atual'),
        usoDoMes: criarContadoresV2('empresa/Uso'),
        fusoHorario: 'America/Sao_Paulo',
      });
      const limites = criarLimitesV2({
        leitor: sessao.leitor,
        usoAtual: 'empresa/Uso/atual',
        assinatura: () => ({ limites: { produtos: 1 } }),
      });
      expect(await limites.conferir('produtos')).toMatchObject({ ok: true });
      // 02:00 UTC do dia 1º ainda é novembro na loja: a venda conta no mês anterior.
      const em = new Date('2026-12-01T02:00:00Z');
      await gravar((l) => {
        contador.contar(l, { recurso: 'produtos', quantidade: 1, extras: { fotos: 1 }, em, operacao: 'op-1' });
        contador.contar(l, { recurso: 'vendasMes', quantidade: 1, em, operacao: 'op-1' });
      });
      expect(await amb.ler(`${DA_EMPRESA}/Uso/atual`)).toMatchObject({ produtos: 1, fotos: 1, ultimaOperacao: 'op-1' });
      expect(await amb.ler(`${DA_EMPRESA}/Uso/2026-11`)).toMatchObject({ vendas: 1 });
      expect(await limites.conferir('produtos')).toMatchObject({
        ok: false,
        erro: { codigo: 'limite.excedido', detalhes: { recurso: 'produtos', limite: 1, uso: 1 } },
      });
      expect(await limites.conferir('depositos')).toMatchObject({ ok: true, valor: { situacao: 'sem_limite' } });
    });
  });
}
