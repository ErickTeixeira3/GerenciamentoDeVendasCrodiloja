// M001 e M002 (F6-T04; plano §6.3; D-44, D-56, D-57, D-59, D-61, D-67, D-70, D-71): a plataforma, a empresa, a loja e
// a equipe da Crodiloja. Não há nada disso na raiz: os dados vêm da configuração da empresa (`lib/empresas.ts`).
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { DOCUMENTO_DO_APP } from '@plataforma/modulo.dados';
import { caminhoDaVersao } from '../../modelo/caminhosV2';
import {
  contagemDaColecao,
  documentosDaEntidade,
  ehInstante,
  metadadosMigrados,
  type ClaimAGravar,
  type DocV2,
  type Migracao,
} from '../lib/comuns';
import type { ContextoDaMigracao } from '../lib/contexto';
import type { Documento } from '../lib/valores';

/** Dias de antecedência do aviso de validade, desligado até o aviso existir (D-61). */
export const DIAS_DO_AVISO_DE_VALIDADE = 30;

export function depositoPadrao(ctx: ContextoDaMigracao, avisos: string[]): string | null {
  const depositos = ctx.docs('empresa/Depositos').filter((d) => !d.dados['excluido']);
  const padroes = depositos.filter((d) => d.dados['padrao'] === true);
  const instanteDe = (d: (typeof depositos)[number]) => {
    const c = d.dados['criadoEm'];
    return ehInstante(c) ? c.ms() : Number.POSITIVE_INFINITY;
  };
  padroes.sort((a, b) => instanteDe(a) - instanteDe(b) || a.id.localeCompare(b.id));
  if (padroes.length > 1) avisos.push(`${padroes.length} depósitos marcados como padrão; vale o mais antigo.`);
  if (padroes[0]) return padroes[0].id;
  avisos.push('Nenhum depósito marcado como padrão: `depositoPadraoId` fica nulo.');
  return null;
}

export const M001: Migracao = {
  id: 'M001',
  descricao: 'Sistema/app, Planos/interno, a empresa, a loja e as configurações de estoque e de alertas',
  dependeDe: [],
  gerar(ctx) {
    const avisos: string[] = [];
    const { empresa } = ctx;
    const meta = metadadosMigrados(ctx, {});
    const documentos: DocV2[] = [];

    // Sistema/app (global): mantém a versão mínima e a manutenção, se o documento já existir na raiz.
    const sistema = ctx.docs('global/Sistema').find((d) => d.id === DOCUMENTO_DO_APP)?.dados ?? {};
    const versaoMinima = sistema['versaoMinimaApp'];
    const manutencao = sistema['manutencao'] as Documento | undefined;
    documentos.push({
      caminho: ctx.v2.documento('global/Sistema', DOCUMENTO_DO_APP),
      dados: {
        ...meta,
        versaoMinimaApp: typeof versaoMinima === 'string' && versaoMinima.trim() ? versaoMinima.trim() : null,
        manutencao: {
          ativa: manutencao?.['ativa'] === true,
          mensagem: typeof manutencao?.['mensagem'] === 'string' ? manutencao['mensagem'].slice(0, 500) : '',
        },
      },
    });

    // Planos/{planoId} (global e versionado), sem limites (D-59).
    const plano = {
      ...meta,
      nome: PLANO_INTERNO.nome,
      publico: PLANO_INTERNO.publico,
      limites: { ...PLANO_INTERNO.limites } as Documento,
      recursos: { ...PLANO_INTERNO.recursos } as Documento,
      testeDias: PLANO_INTERNO.testeDias,
      ordem: PLANO_INTERNO.ordem,
    };
    const caminhoDoPlano = ctx.v2.documento('global/Planos', empresa.planoId);
    documentos.push(
      { caminho: caminhoDoPlano, dados: plano },
      { caminho: caminhoDaVersao(caminhoDoPlano, 1), dados: { ...plano, vigenteDesde: meta['criadoEm'] ?? null } },
    );

    const entidade = (chave: string, id: string, dados: Documento, origemNaRaiz = 'configuração da empresa') =>
      documentos.push(...documentosDaEntidade(ctx, { chave, id, dados: { ...meta, ...dados }, origemNaRaiz }));
    entidade('global/Empresas', empresa.empresaId, {
      nome: empresa.nome,
      documento: null,
      situacao: 'ativa',
      assinatura: {
        planoId: empresa.planoId,
        planoVersao: 1,
        limites: plano.limites,
        recursos: plano.recursos,
        testeAte: null,
        desde: ctx.raiz.lidaEm,
      },
      titularUid: empresa.titularUid,
      situacaoLojas: { [empresa.lojaId]: 'ativa' },
      formatoDosDados: 2,
    });
    entidade('empresa/Lojas', empresa.lojaId, {
      nome: empresa.nomeDaLoja,
      situacao: 'ativa',
      localizacao: { pais: 'BR', moeda: 'BRL', idioma: 'pt-BR', fusoHorario: empresa.fusoHorario },
      marca: { logo: null, tema: 'padrao' },
    });
    entidade('loja/Configuracoes/estoque', 'estoque', { depositoPadraoId: depositoPadrao(ctx, avisos) });
    entidade('empresa/Configuracoes/alertas', 'alertas', {
      validade: { ativo: false, diasAntecedencia: DIAS_DO_AVISO_DE_VALIDADE },
    });
    return { documentos, avisos };
  },
};

export const M002: Migracao = {
  id: 'M002',
  descricao: 'Membros da empresa, Usuarios das contas e a claim plataformaAdmin',
  dependeDe: ['M001'],
  gerar(ctx) {
    const avisos: string[] = [];
    const { empresa } = ctx;
    const meta = metadadosMigrados(ctx, {});
    const documentos: DocV2[] = [];
    const contas = new Map(ctx.raiz.contas.map((c) => [c.uid, c]));
    const exigirConta = (uid: string, papel: string) => {
      if (!contas.has(uid)) avisos.push(`A conta do ${papel} (${uid.slice(0, 4)}…) não está entre as contas lidas.`);
    };

    const membros: [string, 'titular' | 'gerente'][] = [
      [empresa.titularUid, 'titular'],
      ...empresa.gerentesUids.map((uid): [string, 'gerente'] => [uid, 'gerente']),
    ];
    for (const [uid, papel] of membros) {
      exigirConta(uid, papel);
      const permissoes = resolverPermissoes(papel, {});
      documentos.push(
        ...documentosDaEntidade(ctx, {
          chave: 'empresa/Membros',
          id: uid,
          origemNaRaiz: 'configuração da empresa (D-70)',
          dados: {
            ...meta,
            uid,
            nome: (ctx.nomeDaConta(uid) ?? '').slice(0, 200),
            papelEmpresa: papel,
            lojas: {},
            permissoes: { empresa: [...permissoes.empresa], lojas: {} },
            ativo: true,
          },
        }),
      );
    }

    const claims: ClaimAGravar[] = [];
    const todas = [...membros.map(([uid]) => uid), ...empresa.adminsUids];
    for (const uid of todas) {
      const membro = membros.some(([m]) => m === uid);
      documentos.push({
        caminho: ctx.v2.documento('global/Usuarios', uid),
        dados: {
          ...meta,
          nome: (ctx.nomeDaConta(uid) ?? '').slice(0, 200),
          ultimoContexto: membro ? { empresaId: empresa.empresaId, lojaId: empresa.lojaId } : null,
          preferencias: {},
          aceites: [],
        },
      });
    }
    for (const uid of empresa.adminsUids) {
      exigirConta(uid, 'admin da plataforma');
      claims.push({ uid, claims: { ...contas.get(uid)?.claims, plataformaAdmin: true } });
    }
    return {
      documentos,
      avisos,
      claims,
      contagens: [contagemDaColecao(ctx, 'Membros', membros.length, documentos, 'empresa/Membros')],
    };
  },
};
