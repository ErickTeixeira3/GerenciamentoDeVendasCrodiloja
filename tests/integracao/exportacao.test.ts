// A exportação com `firestore.rules` de verdade (F15-T02.b; F8-T10, D-49, AF-31, AF-36): cada papel que a tela deixa
// exportar consegue, e sai tudo o que o Firestore guarda da empresa (ou da loja), conferido contra a árvore lida como o
// backup a lê. Sem o servidor, nada sai: o cache do aparelho não tem tudo. Dados sintéticos.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { resolverPermissoes, type PapelDaEmpresa, type PapelDaLoja } from '@plataforma/acesso/acesso';
import { centavos } from '@plataforma/dominio/dinheiro';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { criarLeituraDaArvore, lerArvoreDoBackup } from '../../scripts/ops/lib/arvore.mjs';
import { configDeTeste, dadosDaPromocao, dadosDaRegra, pct } from '../suporte/entidades';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';
import { CONTA, EMPRESA, LOJA, criarAparelho, limparEmulador, metaV2, type Aparelho } from './suporte';

const emulador = emuladorDaInstancia(process.env);
const GERENTE = { uid: 'u-gerente', email: 'gerente@teste.local' };
const DA_LOJA = { uid: 'u-gerente-da-loja', email: 'gerente-da-loja@teste.local' };

let titular: Aparelho;
let gerente: Aparelho;
let gerenteDaLoja: Aparelho;
afterAll(() => Promise.all([titular, gerente, gerenteDaLoja].map((a) => a.encerrar())));

const membro = (uid: string, papelEmpresa: PapelDaEmpresa | null, lojas: Record<string, PapelDaLoja>) =>
  titular.semear(`${EMPRESA}/Membros/${uid}`, {
    ...metaV2(),
    uid,
    nome: uid,
    papelEmpresa,
    lojas,
    permissoes: resolverPermissoes(papelEmpresa, lojas),
    ativo: true,
  });

/** Uma empresa com duas lojas e um pouco de tudo, gravado pelo app. Os testes só leem. */
beforeAll(async () => {
  titular = criarAparelho(undefined, { conta: CONTA });
  gerente = criarAparelho(undefined, { conta: GERENTE });
  gerenteDaLoja = criarAparelho(undefined, { conta: DA_LOJA });
  await limparEmulador();
  await membro(GERENTE.uid, 'gerente', {});
  await membro(DA_LOJA.uid, null, { principal: 'gerente' });
  const { repositorios: repos, casosDeUso } = titular.sessao;
  const gravar = async <T>(r: Promise<{ ok: true; valor: T } | { ok: false; erro: { codigo: string } }>) => {
    const feito = await r;
    if (!feito.ok) throw new Error(feito.erro.codigo);
    return feito.valor;
  };
  const { id } = await gravar(repos.produtos.criar({ nome: 'Botton', precoCentavos: centavos(500) }));
  await gravar(
    repos.produtos.atualizar(id, { nome: 'Botton', precoCentavos: centavos(700), custoCentavos: centavos(200) }),
  );
  await gravar(repos.origens.criar('Feira', null));
  await gravar(repos.regras.criar(dadosDaRegra('o1', { nome: 'Regra - Feira' })));
  await gravar(repos.promocoes.criar(dadosDaPromocao({ alvoIds: [], desconto: pct(10) })));
  await gravar(repos.formas.salvar(configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(5) } } })));
  await gravar(repos.empresa.criarLoja({ nome: 'Filial' }));
  await titular.semear(`${EMPRESA}/Depositos/d1`, {
    ...metaV2(),
    nome: 'Loja',
    descricao: '',
    lojaIds: ['principal'],
  });
  await titular.semear(`${EMPRESA}/Estoques/d1`, {
    atualizadoEm: new Date(),
    ultimaOperacao: 'semente',
    schemaVersao: 2,
    lojaIds: ['principal'],
    porVariante: { [id]: 20 },
    porLote: {},
  });
  await titular.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd1' });
  const envio = await gravar(
    casosDeUso.vendas.registrar(
      vendaDoPdvDeTeste({
        origem: { id: 'o1', nome: 'Feira' },
        deposito: { depositoId: 'd1', depositoNome: null },
        formaId: 'pix',
        linhas: [{ produtoId: id, nome: 'Botton', quantidade: 1, precoCentavos: 700 }],
      }),
    ),
  );
  await gravar(envio.noServidor);
});

/** Os caminhos de todos os documentos da empresa, lidos como o backup os lê. */
async function caminhosNoServidor(): Promise<string[]> {
  const falhas: string[] = [];
  const leitura = criarLeituraDaArvore({
    raiz: emulador.documentos.replace(/\/documents$/, ''),
    falhas,
    ler: async (metodo: string, url: string, corpo?: unknown) => ({
      status: 200,
      json: await emulador.chamar(metodo, url, corpo),
    }),
  });
  const { colecoes } = await lerArvoreDoBackup(leitura);
  expect(falhas).toEqual([]);
  return [...colecoes.values()]
    .flat()
    .map((d) => d.name.split('/documents/')[1] ?? '')
    .filter((c) => c.startsWith(EMPRESA))
    .sort();
}

type Pacote = Extract<
  Awaited<ReturnType<Aparelho['sessao']['repositorios']['empresa']['exportarJson']>>,
  { ok: true }
>['valor'];

/** O caminho no Firestore de cada documento do pacote. */
const caminhosDoPacote = (pacote: Pacote) =>
  pacote.colecoes
    .flatMap(({ chave, lojaId, documentos }) => {
      const [escopo, nome] = chave.split('/');
      const daEmpresa = lojaId === null || nome === 'Lojas' ? EMPRESA : `${EMPRESA}/Lojas/${lojaId}`;
      const pasta = escopo === 'global' ? String(nome) : `${daEmpresa}/${nome}`;
      return documentos.map(({ id }) =>
        chave.endsWith('/Versoes') ? `${pasta}/${id.replace('/', '/Versoes/')}` : `${pasta}/${id}`,
      );
    })
    .sort();

async function exportar(aparelho: Aparelho, escopo: 'empresa' | 'loja'): Promise<Pacote> {
  const r = await aparelho.sessao.repositorios.empresa.exportarJson(escopo);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return r.valor;
}

describe('exportação com as regras do Firestore (F8-T10)', () => {
  it('o titular e o gerente da empresa exportam todos os documentos dela, uma vez cada', async () => {
    const noServidor = await caminhosNoServidor();
    expect(noServidor).toContain(EMPRESA);
    expect(noServidor.filter((c) => c.includes('/Versoes/')).length).toBeGreaterThanOrEqual(5);
    expect(caminhosDoPacote(await exportar(titular, 'empresa'))).toEqual(noServidor);
    expect(caminhosDoPacote(await exportar(gerente, 'empresa'))).toEqual(noServidor);
  });

  it('o gerente da loja exporta tudo o que é da loja dele, e nada além', async () => {
    const daLoja = (await caminhosNoServidor()).filter((c) => c === LOJA || c.startsWith(`${LOJA}/`));
    expect(daLoja.length).toBeGreaterThan(5);
    expect(caminhosDoPacote(await exportar(gerenteDaLoja, 'loja'))).toEqual(daLoja);
  });

  it('sem o servidor, a exportação falha com o motivo, em vez de sair só com o que está no cache', async () => {
    const aparelho = criarAparelho();
    try {
      await exportar(aparelho, 'loja');
      await aparelho.semRede();
      for (const escopo of ['empresa', 'loja'] as const) {
        expect(await aparelho.sessao.repositorios.empresa.exportarJson(escopo)).toMatchObject({
          ok: false,
          erro: { codigo: 'rede.indisponivel' },
        });
      }
    } finally {
      await aparelho.encerrar();
    }
  });
});
