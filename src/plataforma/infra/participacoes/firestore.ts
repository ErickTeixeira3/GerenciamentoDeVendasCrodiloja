// Leitura das participações v2 no Firestore (F6-T02.b). O `collectionGroup` filtra pelo `uid` que o membro guarda
// (igual ao id), e a empresa vem do caminho do documento. Sem rede, o `getDocs` devolve o que está no cache do aparelho,
// e a conta entra com ele; o vazio, que ali não quer dizer "nenhuma", falha com `rede.indisponivel` (F15-T05.c, AF-62).
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  type Firestore,
  type Query,
} from 'firebase/firestore';

import { erroApp } from '../../dominio/erros';
import type { CaminhosGlobais } from '../../tenancy/caminhos';
import { erroDoFirebase } from '../firebase/erros';
import { medirLeitura } from '../firebase/medidorDeCusto';
import type { ChavesDasParticipacoes, LeituraDasParticipacoesV2 } from './v2';

async function traduzido<T>(promessa: Promise<T>): Promise<T> {
  try {
    return await promessa;
  } catch (erro) {
    throw erroDoFirebase(erro);
  }
}

async function consultar(q: Query, origem: string) {
  const snap = await traduzido(getDocs(q));
  if (snap.empty && snap.metadata.fromCache) throw erroApp('rede.indisponivel');
  medirLeitura(origem, snap);
  return snap.docs;
}

export function criarLeituraDasParticipacoesFirestore(
  db: Firestore,
  caminhos: CaminhosGlobais,
  chaves: ChavesDasParticipacoes,
): LeituraDasParticipacoesV2 {
  return {
    async membrosDaConta(uid) {
      const grupo = collectionGroup(db, caminhos.grupoDeColecoes(chaves.membros));
      const docs = await consultar(query(grupo, where('uid', '==', uid)), chaves.membros);
      return docs.flatMap((d) => {
        const empresa = d.ref.parent.parent;
        return empresa ? [{ empresaId: empresa.id, dados: d.data() }] : [];
      });
    },
    async empresa(empresaId) {
      const snap = await traduzido(getDoc(doc(db, caminhos.documento(chaves.empresas, empresaId))));
      medirLeitura(chaves.empresas, snap);
      return snap.exists() ? { id: snap.id, dados: snap.data() } : null;
    },
    async empresas() {
      const docs = await consultar(collection(db, caminhos.colecao(chaves.empresas)), chaves.empresas);
      return docs.map((d) => ({ id: d.id, dados: d.data() }));
    },
  };
}
