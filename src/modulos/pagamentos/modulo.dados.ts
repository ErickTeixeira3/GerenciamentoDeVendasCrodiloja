// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { DOCUMENTO_DAS_FORMAS, FORMAS_DE_PAGAMENTO } from './colecoes';
import type { Inicializador } from '@plataforma/registros/inicializadores';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

const AJUSTE_ZERO = { ativo: false, modo: 'percentual' as const, bp: 0 };
const FORMA_PADRAO = { habilitado: true, taxa: AJUSTE_ZERO, desconto: AJUSTE_ZERO };

const INICIALIZADORES_DE_PAGAMENTOS: readonly Inicializador[] = [
  {
    modulo: 'pagamentos',
    escopo: 'loja',
    criar: (ctx) => [
      {
        modulo: 'pagamentos',
        colecao: FORMAS_DE_PAGAMENTO,
        id: ctx.lojaId ?? 'principal',
        entidade: 'FormasPagamento',
        porDocumento: true,
        versionada: true,
        dados: {
          metodos: {
            pix: { ...FORMA_PADRAO },
            dinheiro: { ...FORMA_PADRAO },
            debito: { ...FORMA_PADRAO },
            credito: { ...FORMA_PADRAO },
          },
        },
      },
    ],
  },
];

export const DADOS_DE_PAGAMENTOS: ModuloDadosDef = {
  id: 'pagamentos',
  dependeDe: [],
  // `Configuracoes` é declarada por documento, cada um pelo seu dono (D-73).
  colecoes: [DOCUMENTO_DAS_FORMAS],
  acoes: {
    'pagamento.configurar': { grupo: 'loja.configurar' },
  },
  inicializadores: INICIALIZADORES_DE_PAGAMENTOS,
};
