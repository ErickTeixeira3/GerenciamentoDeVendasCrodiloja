// De quais módulos cada módulo pode depender (plano §4.3). Um módulo fora da lista é futuro e pode depender dos que
// existem. Usado pelo dependency-cruiser (`check:dependencias`) e pelo teste de `src/app/modulos.ts` (F3-T08).
module.exports = {
  GRAFO: {
    catalogo: [],
    pagamentos: [],
    equipe: [],
    empresa: [],
    estoque: ['catalogo'],
    origens: ['estoque'],
    promocoes: ['catalogo', 'origens'],
    precificacao: ['catalogo', 'origens'],
    vendas: ['catalogo', 'estoque', 'precificacao', 'promocoes', 'pagamentos', 'origens'],
    relatorios: ['vendas', 'catalogo', 'estoque', 'origens'],
    admin: ['empresa', 'equipe'],
  },
};
