// A segunda empresa da semente (F15-T02.c; AF-36; plano §3.1, E1): fictícia, com duas lojas e um titular próprio, para
// conferir o isolamento entre empresas e entre lojas no emulador e na homologação. É a criação do app
// (`criarCriadorDeEmpresaV2` e `criarLoja`), e não documentos escritos à mão: muda junto com ela.
import { COLECOES_DECLARADAS } from '@app/modulos';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRepositorioDeUsuario } from '@plataforma/infra/usuario/repositorio';
import { COLECAO_DE_USUARIOS } from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { documentoParaRest, planejarCriacaoDeEmpresa } from '../../admin/lib/criacaoDeEmpresa';
import { colecaoDe } from '../../ops/lib/documentos.mjs';
import { DOMINIO_DE_TESTE } from './semente.mjs';

// Os mesmos formatos do `semente.mjs`, que o TypeScript lê sem tipos.
interface ContaDaSemente {
  readonly uid: string;
  readonly email: string;
  readonly desabilitada: boolean;
}
interface DocumentoDaSemente {
  readonly caminho: string;
  readonly fields: Record<string, unknown>;
}

export const EMPRESA_FICTICIA = Object.freeze({
  empresaId: 'empresa-ficticia',
  nome: 'Empresa Fictícia',
  titularUid: 'titular-da-empresa-ficticia',
  titularNome: 'Titular Fictício',
  lojaId: 'loja-1',
  nomeDaLoja: 'Loja 1',
  outrasLojas: [{ lojaId: 'loja-2', nome: 'Loja 2' }],
});

const CONTA_DO_TITULAR: ContaDaSemente = Object.freeze({
  uid: EMPRESA_FICTICIA.titularUid,
  email: `titular.ficticio@${DOMINIO_DE_TESTE}`,
  desabilitada: false,
});

export interface Semente {
  readonly contas: readonly ContaDaSemente[];
  readonly documentos: readonly DocumentoDaSemente[];
  readonly contagens: Readonly<Record<string, number>>;
}

/** O `Usuarios/{uid}` do titular, como fica depois que ele entra na primeira loja: gravado pelo repositório do app. */
async function perfilDoTitular(agora: Date) {
  const banco = criarBancoEmMemoria({ agora: () => agora });
  const fonte = criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS));
  const chave = chaveDaColecao(COLECAO_DE_USUARIOS);
  const { empresaId, lojaId, titularUid } = EMPRESA_FICTICIA;
  const usuarios = criarRepositorioDeUsuario(chave, fonte.leitorGlobal(), fonte.unidadeGlobal());
  const r = await usuarios.salvarUltimoContexto(titularUid, { empresaId, lojaId });
  if (!r.ok) throw new Error(`Perfil do titular recusado: ${r.erro.codigo}`);
  return banco.caminhos().map((caminho) => ({ caminho, dados: banco.ler(caminho) ?? {} }));
}

/** A semente com a empresa fictícia e a conta do titular dela. Recusa um backup que já tenha a empresa ou a conta. */
export async function comEmpresaFicticia(semente: Semente, agora: Date) {
  const raiz = `Empresas/${EMPRESA_FICTICIA.empresaId}`;
  if (
    semente.documentos.some((d) => d.caminho === raiz || d.caminho.startsWith(`${raiz}/`)) ||
    semente.contas.some((c) => c.uid === CONTA_DO_TITULAR.uid)
  )
    throw new Error(`O backup já tem a empresa ${EMPRESA_FICTICIA.empresaId} ou a conta do titular dela.`);
  const planejados = [
    ...(await planejarCriacaoDeEmpresa(EMPRESA_FICTICIA, undefined, agora)),
    ...(await perfilDoTitular(agora)),
  ];
  const novos = planejados.map(({ caminho, dados }) => ({ caminho, fields: documentoParaRest(dados) }));
  const contagens = { ...semente.contagens };
  for (const { caminho } of novos) contagens[colecaoDe(caminho)] = (contagens[colecaoDe(caminho)] ?? 0) + 1;
  return {
    contas: [...semente.contas, CONTA_DO_TITULAR],
    documentos: [...semente.documentos, ...novos],
    contagens,
  };
}
