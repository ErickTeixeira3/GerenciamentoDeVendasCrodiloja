// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
// Na v1, o estoque fica dentro de `Produtos` (`estoque` e `estoquePorDeposito`); `Estoques`, `MovimentosEstoque` e
// `Configuracoes/estoque` entram com o modelo v2 (F6-T01).
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DO_ESTOQUE: ModuloDadosDef = {
  id: 'estoque',
  dependeDe: ['catalogo'],
  colecoes: [declararColecao('empresa', 'Depositos', { dono: 'estoque' })],
};
