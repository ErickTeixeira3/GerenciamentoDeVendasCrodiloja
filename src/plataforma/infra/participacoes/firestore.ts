// Leitura das participações v2 no Firestore (F6-T02.b). O `collectionGroup` filtra pelo `uid` que o membro guarda
// (igual ao id), e a empresa vem do caminho do documento. Com o cache do aparelho, sem rede, o `getDocs` devolve o
// que está no cache. O índice do grupo (`uid`) entra no `firestore.indexes.json` na T06.b.
import { collection, collectionGroup, doc, getDoc, getDocs, query, where, type Firestore } from 'firebase/firestore';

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

export function criarLeituraDasParticipacoesFirestore(
  db: Firestore,
  caminhos: CaminhosGlobais,
  chaves: ChavesDasParticipacoes,
): LeituraDasParticipacoesV2 {
  return {
    async membrosDaConta(uid) {
      const grupo = collectionGroup(db, caminhos.grupoDeColecoes(chaves.membros));
      const snap = await traduzido(getDocs(query(grupo, where('uid', '==', uid))));
      medirLeitura(chaves.membros, snap);
      return snap.docs.flatMap((d) => {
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
      const snap = await traduzido(getDocs(collection(db, caminhos.colecao(chaves.empresas))));
      medirLeitura(chaves.empresas, snap);
      return snap.docs.map((d) => ({ id: d.id, dados: d.data() }));
    },
  };
}
