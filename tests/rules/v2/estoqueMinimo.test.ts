// O estoque mínimo nas regras v2 (F14-T06, E-27; D-64, AGENTS §2.15): o depósito e a configuração dos alertas na
// `schemaVersao` 3, com o `estoqueMinimo` opcional, são aceitos antes do app que os grava (expand). A versão que as
// regras não conhecem e o campo fora do formato são negados; quem não gere os depósitos, um membro de outra loja da
// mesma empresa e um de outra empresa continuam negados (AGENTS §2.13).
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { documentoValido } from './documentos';
import {
  A,
  ADMIN,
  auditoria,
  banco,
  conferir,
  DEP1,
  deposito,
  encerrarAmbiente,
  GERENTE_EMPRESA,
  GERENTE_LOJA,
  gravarEntidade,
  iniciarAmbiente,
  L1,
  semear,
  TITULAR,
  TITULAR_B,
  VENDEDOR,
  VENDEDOR_L2,
} from './suporte';

const COM_MINIMO = { schemaVersao: 3, estoqueMinimo: { 'var-1': 5, 'var-2': 0 } };

const editarDeposito = (uid: string, dados: Record<string, unknown>) =>
  gravarEntidade({
    uid,
    caminho: `Empresas/${A}/Depositos/${DEP1}`,
    entidade: 'Deposito',
    id: DEP1,
    lojaId: null,
    anterior: deposito([L1]),
    dados: { ...dados, nome: 'Depósito da feira' },
  });

/**
 * A configuração dos alertas é criada com a empresa, pelo admin (F8-T09): aqui, já na versão 3. O campo `undefined`
 * sai do documento.
 */
function criarAlertas(uid: string, campos: Record<string, unknown>) {
  const db = banco(uid);
  const lote = writeBatch(db);
  const documento = documentoValido('empresa/Configuracoes/alertas', {
    criadoEm: serverTimestamp(),
    criadoPorUid: uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPorUid: uid,
    versao: 1,
    schemaVersao: 3,
    ...campos,
  });
  lote.set(
    doc(db, `Empresas/${A}/Configuracoes/alertas`),
    Object.fromEntries(Object.entries(documento).filter(([, valor]) => valor !== undefined)),
  );
  lote.set(
    doc(db, `Empresas/${A}/Auditoria/ConfiguracoesAlertas-alertas-1`),
    auditoria({ uid, entidade: 'ConfiguracoesAlertas', id: 'alertas', versao: 1, lojaId: null }),
  );
  return lote.commit();
}

beforeAll(() => iniciarAmbiente('estoque-minimo'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semear());

describe('estoque mínimo (F14-T06, E-27)', () => {
  it('o depósito na versão 3, com o mínimo de cada variante, é aceito de quem gere os depósitos', async () => {
    await conferir('titular', true, editarDeposito(TITULAR, COM_MINIMO));
    await semear();
    await conferir('gerente da empresa', true, editarDeposito(GERENTE_EMPRESA, COM_MINIMO));
  });

  it('a versão desconhecida, o mínimo fora do formato e quem não gere os depósitos são negados', async () => {
    await conferir('versão 4', false, editarDeposito(TITULAR, { ...COM_MINIMO, schemaVersao: 4 }));
    await conferir('mínimo que não é mapa', false, editarDeposito(TITULAR, { schemaVersao: 3, estoqueMinimo: 5 }));
    await conferir('gerente da loja (sem catalogo.gerir)', false, editarDeposito(GERENTE_LOJA, COM_MINIMO));
    await conferir('vendedor', false, editarDeposito(VENDEDOR, COM_MINIMO));
    await conferir('vendedor de outra loja da mesma empresa', false, editarDeposito(VENDEDOR_L2, COM_MINIMO));
    await conferir('titular de outra empresa', false, editarDeposito(TITULAR_B, COM_MINIMO));
  });

  it('a configuração dos alertas na versão 3 liga o aviso de reposição pelo mesmo campo da validade', async () => {
    await conferir('admin, desligado', true, criarAlertas(ADMIN, { estoqueMinimo: { ativo: false } }));
    await semear();
    await conferir('admin, sem o campo', true, criarAlertas(ADMIN, { estoqueMinimo: undefined }));
    await semear();
    await conferir('campo a mais', false, criarAlertas(ADMIN, { estoqueMinimo: { ativo: true, dias: 3 } }));
    await conferir('versão 4', false, criarAlertas(ADMIN, { schemaVersao: 4 }));
    await conferir('titular', false, criarAlertas(TITULAR, { estoqueMinimo: { ativo: true } }));
  });
});
