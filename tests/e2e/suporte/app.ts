// Base da caracterização E2E (F0-T12). Antes de cada teste, o emulador da execução é apagado e recebe a
// conta de teste e os dados sintéticos de `dados.ts`. O navegador começa sem localStorage.
//
// Os testes descrevem o app como ele é hoje (código `e08771e` mais a F0), inclusive os bugs. Um teste
// marcado com [BUG xx] registra o comportamento errado: o hotfix correspondente o inverte (plano F1), e o
// título passa a dizer [xx corrigido].
import { expect, test as base, type Page } from '@playwright/test';
import { emuladorDaInstancia, SENHA_DO_EMULADOR } from '../../../scripts/seed/lib/carga.mjs';
import { CONTA, D, documentos, EMPRESA, LOJA, type Opcoes, simples } from './dados';

type Emulador = ReturnType<typeof emuladorDaInstancia>;
type Registro = Record<string, unknown> & { id: string };

export class Banco {
  constructor(readonly emulador: Emulador) {}

  /** Documentos de uma coleção da raiz, em JS simples, com o `id`. */
  async colecao(nome: string): Promise<Registro[]> {
    const r = (await this.emulador.chamar('GET', `${this.emulador.documentos}/${nome}?pageSize=500`, undefined)) as {
      documents?: { name: string; fields?: Record<string, Record<string, unknown>> }[];
    } | null;
    return (r?.documents ?? []).map((d) => ({
      id: d.name.split('/').pop() ?? '',
      ...(simples({ mapValue: { fields: d.fields ?? {} } }) as Record<string, unknown>),
    }));
  }

  async documento(caminho: string): Promise<Registro> {
    const r = (await this.emulador.chamar('GET', `${this.emulador.documentos}/${caminho}`, undefined)) as {
      name: string;
      fields?: Record<string, Record<string, unknown>>;
    };
    return {
      id: r.name.split('/').pop() ?? '',
      ...(simples({ mapValue: { fields: r.fields ?? {} } }) as Record<string, unknown>),
    };
  }

  async existe(caminho: string): Promise<boolean> {
    try {
      await this.documento(caminho);
      return true;
    } catch {
      return false;
    }
  }

  /** Grava campos num documento, como faria outro aparelho. */
  async alterar(caminho: string, fields: Record<string, unknown>) {
    const mascara = Object.keys(fields)
      .map((c) => `updateMask.fieldPaths=${encodeURIComponent(c)}`)
      .join('&');
    await this.emulador.chamar('PATCH', `${this.emulador.documentos}/${caminho}?${mascara}`, { fields });
  }
}

export const test = base.extend<{ banco: Banco; dados: Opcoes }>({
  dados: [{}, { option: true }],
  // Automático: todo teste começa com o emulador recarregado, mesmo sem usar o `banco`.
  banco: [
    async ({ dados }, usar) => {
      const emulador = emuladorDaInstancia(process.env);
      await emulador.limpar();
      await emulador.criarConta(CONTA, SENHA_DO_EMULADOR);
      await emulador.gravar(documentos(new Date(), dados));
      await usar(new Banco(emulador));
    },
    { auto: true },
  ],
});
export { EMPRESA, expect, LOJA };

/** A chave do aparelho na sessão da conta de teste (F4-T01.b): `{area}:{uid}:{empresa}:{loja}:{nome}`. */
export const chaveDaSessao = (area: string, nome: string) => `${area}:${CONTA.uid}:crodiloja:principal:${nome}`;

/** O valor guardado na chave da sessão (JSON), ou `null`. */
export const lerDaSessao = (page: Page, area: string, nome: string): Promise<unknown> =>
  page.evaluate(
    (chave) => {
      const texto = localStorage.getItem(chave);
      return texto === null ? null : (JSON.parse(texto) as unknown);
    },
    chaveDaSessao(area, nome),
  );

/** Faz o login com a conta de teste e espera o app autenticado. */
/** Abre o app e envia o login, sem esperar nada depois. */
export async function preencherLogin(page: Page, email = CONTA.email, senha = SENHA_DO_EMULADOR) {
  await page.goto('/');
  await page.getByPlaceholder('seu.email@exemplo.com').fill(email);
  await page.locator('input[type="password"]').fill(senha);
  await page.getByRole('button', { name: /Entrar no Sistema/ }).click();
}

export async function entrar(page: Page) {
  await preencherLogin(page);
  await expect(page.getByRole('button', { name: 'Vendas', exact: true })).toBeVisible({ timeout: 15_000 });
  // As origens chegam depois do login, e a tela de Vendas lê a origem atual só ao abrir: sem esta espera,
  // abrir Vendas cedo demais começa em "Todas as Origens". A 1ª origem em A-Z vira a atual (SHELL-04).
  // Desde a F4-T01.b, a origem atual fica na chave da sessão.
  await expect.poll(() => lerDaSessao(page, 'origens', 'atual')).toBe(D.origemAlpha.id);
}

/** Login e espera o catálogo do PDV carregar (o app não tem estado de carregamento: bug M8). */
export async function abrirPdv(page: Page, produtoVisivel = 'Botton Grande Azul') {
  await entrar(page);
  await expect(page.getByTitle(produtoVisivel, { exact: true })).toBeVisible();
}

export const seletorDeOrigem = (page: Page) => page.locator('span:text-is("Origem:") + select');

export async function irPara(
  page: Page,
  aba: 'PDV' | 'Vendas' | 'Produtos' | 'Regras de Preço' | 'Equipe' | 'Empresa' | 'Plataforma',
) {
  await page.getByRole('button', { name: aba, exact: true }).click();
}

/** Valor em reais como o app escreve: "R$ 12,50". */
export const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
