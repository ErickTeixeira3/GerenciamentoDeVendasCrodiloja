// Parte de dados do módulo admin (F8-T12; D-72; plano §4.3).
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DO_ADMIN: ModuloDadosDef = {
  id: 'admin',
  dependeDe: ['empresa', 'equipe'],
  colecoes: [],
};
