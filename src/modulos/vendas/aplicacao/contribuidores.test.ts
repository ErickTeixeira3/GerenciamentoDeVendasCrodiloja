import { describe, expect, it } from 'vitest';

import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { VENDA_CANCELADA, VENDA_REGISTRADA } from '../dominio/eventos';
import { aplicarContribuidores, criarRegistroDeContribuidoresDoLote } from './contribuidores';

function loteFalso() {
  const chamadas: string[] = [];
  const lote: Escritas = {
    criar: (a) => chamadas.push(`criar ${a.colecao}/${a.id ?? ''}`),
    mesclar: (a) => chamadas.push(`mesclar ${a.colecao}`),
    atualizarParcial: (a) => chamadas.push(`atualizar ${a.colecao}`),
    incrementar: (a, d) => chamadas.push(`incrementar ${a.colecao}/${a.id ?? ''} ${JSON.stringify(d)}`),
  };
  return { lote, chamadas };
}

const REGISTRADA = VENDA_REGISTRADA.criar('v1', {
  valorTotal: 10,
  subtotal: 10,
  desconto: 0,
  naturezaDesconto: 'NENHUM',
  formaPagamento: 'pix',
  eventoNome: 'Feira',
});

describe('contribuidores do lote de venda', () => {
  it('cada contribuidor de teste, na ordem de registro, acrescenta criações e incrementos ao lote', () => {
    const contribuidores = criarRegistroDeContribuidoresDoLote()
      .registrar('resumoDeTeste', {
        contribuir: (evento, escritas) => {
          const sinal = evento.tipo === 'VendaCancelada' ? -1 : 1;
          escritas.incrementar({ colecao: 'loja/Resumos', id: 'dia' }, { vendas: sinal });
        },
      })
      .registrar('caixaDeTeste', {
        contribuir: (evento, escritas) => {
          if (evento.tipo === 'VendaRegistrada') escritas.criar({ colecao: 'loja/Caixa', id: evento.agregadoId }, {});
        },
      })
      .congelar();
    const { lote, chamadas } = loteFalso();
    aplicarContribuidores(contribuidores, REGISTRADA, lote);
    aplicarContribuidores(contribuidores, VENDA_CANCELADA.criar('v1', {}), lote);
    expect(chamadas).toEqual([
      'incrementar loja/Resumos/dia {"vendas":1}',
      'criar loja/Caixa/v1',
      'incrementar loja/Resumos/dia {"vendas":-1}',
    ]);
  });

  it('o contribuidor só recebe criar e incrementar, nunca as escritas que sobrescrevem', () => {
    let recebidas: string[] = [];
    const contribuidores = criarRegistroDeContribuidoresDoLote().registrar('espiao', {
      contribuir: (_evento, escritas) => {
        recebidas = Object.keys(escritas);
      },
    });
    aplicarContribuidores(contribuidores, REGISTRADA, loteFalso().lote);
    expect(recebidas.sort()).toEqual(['criar', 'incrementar']);
  });

  it('sem contribuidores, o lote não muda', () => {
    const { lote, chamadas } = loteFalso();
    aplicarContribuidores(criarRegistroDeContribuidoresDoLote(), REGISTRADA, lote);
    expect(chamadas).toEqual([]);
  });
});
