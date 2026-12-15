// O que a situação da empresa e da loja deixa fazer (F6-T02.b; D-59, D-83; plano §5.5, "Situação"). As regras
// aplicam o mesmo no servidor; aqui o app decide se entra, se fica só na leitura e que avisos mostra.
// - empresa `ativa` ou `em_teste`: uso normal; `em_teste` depois do `testeAte` só ganha um aviso, nunca bloqueia (D-83);
// - empresa `suspensa`: só leitura;
// - empresa `encerrada`: só o admin da plataforma entra;
// - loja `encerrada` (ou fora de `situacaoLojas`): só leitura.
// A situação é um enum aberto (D-64): um valor que este app não conhece vale como só leitura, com aviso.

export interface SituacaoDaEmpresa {
  readonly situacao: string;
  readonly testeAte: Date | null;
  /** A cópia da situação de cada loja (`Empresas/{id}.situacaoLojas`). */
  readonly situacaoLojas: Readonly<Record<string, string>>;
}

export type AvisoDaSituacao =
  | 'empresa.testeVencido'
  | 'empresa.suspensa'
  | 'empresa.situacaoDesconhecida'
  | 'loja.encerrada'
  | 'loja.situacaoDesconhecida';

export type AcessoPelaSituacao =
  | { readonly entra: false; readonly motivo: 'empresa.encerrada' }
  | { readonly entra: true; readonly soLeitura: boolean; readonly avisos: readonly AvisoDaSituacao[] };

export function acessoPelaSituacao(
  empresa: SituacaoDaEmpresa,
  lojaId: string,
  admin: boolean,
  agora: Date,
): AcessoPelaSituacao {
  const avisos: AvisoDaSituacao[] = [];
  let soLeitura = false;
  switch (empresa.situacao) {
    case 'ativa':
      break;
    case 'em_teste':
      if (empresa.testeAte !== null && agora.getTime() > empresa.testeAte.getTime())
        avisos.push('empresa.testeVencido');
      break;
    case 'suspensa':
      soLeitura = true;
      avisos.push('empresa.suspensa');
      break;
    case 'encerrada':
      if (!admin) return { entra: false, motivo: 'empresa.encerrada' };
      break;
    default:
      soLeitura = true;
      avisos.push('empresa.situacaoDesconhecida');
  }
  const loja = empresa.situacaoLojas[lojaId];
  if (loja === 'encerrada') {
    soLeitura = true;
    avisos.push('loja.encerrada');
  } else if (loja !== 'ativa') {
    soLeitura = true;
    avisos.push('loja.situacaoDesconhecida');
  }
  return { entra: true, soLeitura: soLeitura && !admin, avisos };
}
