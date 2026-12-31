// Autor e hora nas regras v2 (F15-T05.i, AF-80; DoD-06, DoD-10; plano §5.1 e §5.5): o app grava com a conta logada e a
// hora do servidor. Um aparelho adulterado que mande outra conta, outra hora ou outra versão é negado, na entidade e na
// auditoria dela. As funções das regras são as mesmas em todas as coleções: aqui, uma da empresa e uma da loja.
import { doc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { documentoValido, ONTEM } from './documentos';
import {
  A,
  auditoria,
  banco,
  conferir,
  encerrarAmbiente,
  GERENTE_EMPRESA,
  iniciarAmbiente,
  L1,
  semear,
  TITULAR,
} from './suporte';

type Campos = Readonly<Record<string, unknown>>;

const ENTIDADES = [
  {
    nome: 'da empresa',
    chave: 'empresa/Categorias',
    entidade: 'Categoria',
    base: `Empresas/${A}/Categorias`,
    id: 'cat-1',
    lojaId: null,
  },
  {
    nome: 'da loja',
    chave: 'loja/Origens',
    entidade: 'Origem',
    base: `Empresas/${A}/Lojas/${L1}/Origens`,
    id: 'orig-1',
    lojaId: L1,
  },
] as const;

/** Uma hora do relógio do aparelho, e não a do servidor. */
const HORA_DO_APARELHO = Timestamp.fromMillis(Date.now() - 60_000);
/** Outra conta da mesma empresa, que também poderia gravar. */
const OUTRA_CONTA = GERENTE_EMPRESA;

beforeAll(() => iniciarAmbiente('autoria'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semear());

for (const e of ENTIDADES) {
  /** Grava como o titular: a entidade e a auditoria dela, com o que o teste adultera. */
  const gravar = (editar: boolean, adulterar: { entidade?: Campos; auditoria?: Campos } = {}) => {
    const db = banco(TITULAR);
    const lote = writeBatch(db);
    const id = editar ? e.id : 'nova';
    const versao = editar ? 2 : 1;
    const ref = doc(db, `${e.base}/${id}`);
    const autoria = { atualizadoEm: serverTimestamp(), atualizadoPorUid: TITULAR, versao };
    if (editar) lote.update(ref, { nome: 'Outro nome', ...autoria, ...adulterar.entidade });
    else {
      lote.set(ref, {
        ...documentoValido(e.chave),
        nome: 'Nova',
        criadoEm: serverTimestamp(),
        criadoPorUid: TITULAR,
        ...autoria,
        ...adulterar.entidade,
      });
    }
    lote.set(doc(db, `Empresas/${A}/Auditoria/${e.entidade}-${id}-${versao}`), {
      ...auditoria({ uid: TITULAR, entidade: e.entidade, id, versao, lojaId: e.lojaId }),
      ...adulterar.auditoria,
    });
    return lote.commit();
  };

  describe(`autor e hora: entidade ${e.nome} (${e.entidade})`, () => {
    it('criar: só com a conta logada, a hora do servidor, a versão 1 e sem a marca de exclusão', async () => {
      const negados: readonly (readonly [string, Campos])[] = [
        ['criado por outra conta', { criadoPorUid: OUTRA_CONTA }],
        ['atualizado por outra conta', { atualizadoPorUid: OUTRA_CONTA }],
        ['criado na hora do aparelho', { criadoEm: HORA_DO_APARELHO }],
        ['atualizado na hora do aparelho', { atualizadoEm: HORA_DO_APARELHO }],
        ['já excluído', { excluido: true, excluidoEm: serverTimestamp(), excluidoPorUid: TITULAR }],
      ];
      for (const [caso, entidade] of negados) await conferir(caso, false, gravar(false, { entidade }));
      await conferir('como o app grava', true, gravar(false));
    });

    it('editar: a autoria é a de agora, a da criação não muda, e excluir é da conta logada', async () => {
      const negados: readonly (readonly [string, Campos])[] = [
        ['atualizado por outra conta', { atualizadoPorUid: OUTRA_CONTA }],
        ['atualizado na hora do aparelho', { atualizadoEm: HORA_DO_APARELHO }],
        ['trocar quem criou', { criadoPorUid: TITULAR }],
        ['trocar quando foi criado', { criadoEm: HORA_DO_APARELHO }],
        ['excluído por outra conta', { excluido: true, excluidoEm: serverTimestamp(), excluidoPorUid: OUTRA_CONTA }],
        ['excluído na hora do aparelho', { excluido: true, excluidoEm: HORA_DO_APARELHO, excluidoPorUid: TITULAR }],
      ];
      for (const [caso, entidade] of negados) await conferir(caso, false, gravar(true, { entidade }));
      await conferir('como o app grava', true, gravar(true));
    });

    it('auditoria: com outra conta ou outra hora, o lote inteiro é negado', async () => {
      for (const editar of [false, true]) {
        await conferir('uid de outra conta', false, gravar(editar, { auditoria: { uid: OUTRA_CONTA } }));
        await conferir('hora do aparelho', false, gravar(editar, { auditoria: { em: ONTEM } }));
      }
    });
  });
}
