// Quem lê o uso do plano (D-102, F14-T03; AF-49): o `Uso/atual` também é lido por quem cria um cadastro com limite,
// para a tela mostrar "N de M" antes de salvar; o `Uso/{AAAA-MM}` continua só com quem vê o plano. Um membro de outra
// empresa, um vendedor de outra loja e um membro de empresa encerrada são negados.
import { afterAll, beforeAll, describe, it } from 'vitest';

import {
  A,
  B,
  conferir,
  empresa,
  encerrarAmbiente,
  GERENTE_LOJA,
  iniciarAmbiente,
  ler,
  semear,
  TITULAR_B,
  VENDEDOR,
  VENDEDOR_B,
  VENDEDOR_L2,
} from './suporte';

const USO_ATUAL = `Empresas/${A}/Uso/atual`;
const USO_DO_MES = `Empresas/${A}/Uso/2026-12`;

beforeAll(() => iniciarAmbiente('uso-do-plano'));
afterAll(() => encerrarAmbiente());

describe('uso do plano (D-102)', () => {
  it('o gerente de uma loja, que cria vendedores, lê o uso atual, mas não o uso do mês', async () => {
    await semear();
    await conferir('gerente da loja 1 lê Uso/atual', true, ler(GERENTE_LOJA, USO_ATUAL));
    await conferir('gerente da loja 1 lê Uso/{mes}', false, ler(GERENTE_LOJA, USO_DO_MES));
  });

  it('o vendedor, de qualquer loja, e os membros de outra empresa não leem o uso atual', async () => {
    await semear();
    await conferir('vendedor da loja 1', false, ler(VENDEDOR, USO_ATUAL));
    await conferir('vendedor da loja 2', false, ler(VENDEDOR_L2, USO_ATUAL));
    await conferir('titular da empresa B', false, ler(TITULAR_B, USO_ATUAL));
    await conferir('vendedor da empresa B', false, ler(VENDEDOR_B, USO_ATUAL));
    await conferir('titular da empresa B lê o da própria', true, ler(TITULAR_B, `Empresas/${B}/Uso/atual`));
  });

  it('com a empresa encerrada, o gerente da loja não lê o uso atual', async () => {
    await semear({ [`Empresas/${A}`]: empresa({ situacao: 'encerrada' }) });
    await conferir('gerente da loja 1', false, ler(GERENTE_LOJA, USO_ATUAL));
  });
});
