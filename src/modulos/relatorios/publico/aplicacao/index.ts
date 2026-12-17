// API pública da aplicação de relatorios (D-72): contribuidor do resumo e serviços de KPIs/ranking (F9-T02, F9-T03).
export { criarContribuidorDoResumo, type OpcoesDoContribuidorDoResumo } from '../../aplicacao/contribuidorDoResumo';
export {
  criarServicosDeRelatorios,
  type DependenciasDeRelatorios,
  type RepositorioDeResumos,
} from '../../aplicacao/relatoriosV2';
