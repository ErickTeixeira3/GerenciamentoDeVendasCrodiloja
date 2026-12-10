// Repositório de vendas no formato de hoje (F3-T03): a leitura. As gravações são casos de uso (F3-T04).
// A escuta ordenada por `criadoEm` tem a reserva sem ordenação de hoje, cancelada junto com a principal (M8).
import { ouvirComEstado, type AoFalhar, type EstadoDaLeitura } from '@plataforma/infra/leitura';
import { criarRepositorioBaseV1, type ContextoDoRepositorio } from '@plataforma/infra/repositorioBaseV1';
import type { AoMudarTelaV1 } from '@plataforma/infra/telaV1';
import { listaComExcluidosV1 } from '@plataforma/infra/v1';
import type { VendaGravada } from '../dominio/venda';
import { VENDAS } from '../colecoes';
import { vendaDeV1 } from './mapperV1';
import type { DocumentoLido } from '@plataforma/infra/leitura';

export function criarRepositoriosDeVendas(ctx: ContextoDoRepositorio) {
  const base = criarRepositorioBaseV1(VENDAS, ctx);

  /** Ordenada pela mais recente; se a consulta ordenada falhar, escuta sem ordem (a reserva de hoje). */
  const ouvirDocumentos = (aoMudar: (docs: readonly DocumentoLido[]) => void, aoFalhar: AoFalhar) => {
    let cancelarReserva: (() => void) | null = null;
    const cancelar = base.ouvirDocumentos(
      aoMudar,
      (erro) => {
        console.warn('Fallback ao escutar Vendas:', erro.causa ?? erro);
        cancelarReserva = base.ouvirDocumentos(aoMudar, aoFalhar);
      },
      { campo: 'criadoEm', direcao: 'desc' },
    );
    return () => {
      cancelar();
      cancelarReserva?.();
    };
  };

  const vendas = {
    base,
    ouvirParaTelaV1: (aoMudar: AoMudarTelaV1, aoFalhar: AoFalhar) =>
      ouvirDocumentos((docs) => aoMudar(listaComExcluidosV1(docs.map((d) => ({ id: d.id, ...d.dados })))), aoFalhar),
    ouvir: (aoMudar: (estado: EstadoDaLeitura<VendaGravada[]>) => void) =>
      ouvirComEstado<VendaGravada[]>(
        (pronto, falhou) => ouvirDocumentos((docs) => pronto(docs.map((d) => vendaDeV1(d.id, d.dados))), falhou),
        aoMudar,
      ),
  };
  return { vendas };
}

export type RepositoriosDeVendas = ReturnType<typeof criarRepositoriosDeVendas>;
