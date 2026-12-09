// Pré-carregamento de teste: bloqueia todo acesso à rede do processo (fetch, http, https, net e tls).
// Uso: node --import <URL deste arquivo> script.mjs
//
// Os testes dos scripts de operação rodam com ele (R-0017): se uma trava falhar, o script para aqui,
// em vez de alcançar a produção ou o emulador.
import http from 'node:http';
import https from 'node:https';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import tls from 'node:tls';

const bloquear = () => {
  throw new Error('REDE BLOQUEADA NO TESTE');
};
globalThis.fetch = async () => bloquear();
for (const modulo of [http, https]) {
  modulo.request = bloquear;
  modulo.get = bloquear;
}
net.connect = bloquear;
net.createConnection = bloquear;
tls.connect = bloquear;
// Sem isto, `import { request } from 'node:https'` continuaria recebendo a função original.
syncBuiltinESMExports();
