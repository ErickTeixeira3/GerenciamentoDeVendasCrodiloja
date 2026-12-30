// Tela de Empresa: assinatura e uso (F8-T12), gestão de lojas (F8-T09; a janela "Nova loja" fica no NovaLojaModal) e
// exportação JSON/CSV (F8-T10). Desde a F14-T05 (AF-31, AF-51), os dados que não puderam ser lidos mostram o motivo, com
// "Tentar de novo", e a exportação que não saiu diz a coleção que não pôde ser lida.
import { Download, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { AvisoDeFalha } from '@plataforma/ui/componentes/AvisoDeFalha';
import { useLeituras } from '@plataforma/ui/dados/useLeituras';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { PermissaoGate } from '@plataforma/ui/sessao/PermissaoGate';

import type { DadosDaEmpresaParaTela } from '../aplicacao/empresa';
import { podeEncerrarLoja } from '../aplicacao/empresaRegras';
import { exportarParaJson, type EscopoDaExportacao } from '../dominio/exportacao';
import { useDependenciasDaEmpresa } from './dependencias';
import { erroDaExportacao } from './erroDaExportacao';
import { NovaLojaModal } from './NovaLojaModal';
import css from './TelaDaEmpresa.module.css';

function baixarArquivo(nome: string, conteudo: string, tipo: string): void {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

const SEM_DADOS = { dados: null };

export function TelaDaEmpresa() {
  const { repositorio } = useDependenciasDaEmpresa();

  const ler = useCallback(async () => ({ dados: await repositorio.carregar() }), [repositorio]);
  // Os dados que não puderam ser lidos dão o motivo, com "Tentar de novo" (F14-T05, AF-51).
  const leituras = useLeituras<{ readonly dados: DadosDaEmpresaParaTela | null }>(ler, SEM_DADOS);
  const { dados } = leituras.dados;
  const { recarregar, erro: erroAoCarregar } = leituras;
  const [modalLoja, setModalLoja] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const encerrar = async (lojaId: string, nome: string) => {
    const ok = await confirmDialog({
      title: t('empresa.encerrarConfirmarTitulo'),
      message: t('empresa.encerrarConfirmarMensagem', { nome }),
      confirmText: t('empresa.encerrarLoja'),
      cancelText: t('equipe.cancelar'),
      danger: true,
    });
    if (!ok) return;
    const r = await repositorio.encerrarLoja(lojaId);
    if (!r.ok) {
      toast.error(mensagemDoErro(r.erro));
      return;
    }
    toast.success(t('empresa.lojaEncerrada'));
    await recarregar();
  };

  const exportar = async (escopo: EscopoDaExportacao, formato: 'json' | 'csv') => {
    setOcupado(true);
    try {
      if (formato === 'json') {
        const r = await repositorio.exportarJson(escopo);
        if (!r.ok) {
          toast.error(erroDaExportacao(r.erro, dados?.lojas ?? []));
          return;
        }
        baixarArquivo(
          `${r.valor.empresaId}-${escopo}.json`,
          exportarParaJson(r.valor),
          'application/json;charset=utf-8',
        );
      } else {
        const r = await repositorio.exportarPlanilhas(escopo);
        if (!r.ok) {
          toast.error(erroDaExportacao(r.erro, dados?.lojas ?? []));
          return;
        }
        for (const p of r.valor) baixarArquivo(p.nomeArquivo, p.csv, 'text/csv;charset=utf-8');
      }
      toast.success(t('empresa.exportado'));
    } finally {
      setOcupado(false);
    }
  };

  const formatarLimite = (usado: number, limite: number | null | undefined) =>
    limite === null || limite === undefined ? `${usado} / ${t('empresa.uso.ilimitado')}` : `${usado} / ${limite}`;

  return (
    <div className={css.pagina}>
      <div className={css.topo}>
        <h1 className={css.titulo}>{dados?.empresa.nome ?? t('empresa.titulo')}</h1>
      </div>

      {erroAoCarregar !== null && (
        <AvisoDeFalha
          texto={t('empresa.erroAoCarregar', { mensagem: erroAoCarregar })}
          aoTentarDeNovo={() => void recarregar()}
        />
      )}

      {dados?.uso && (
        <PermissaoGate acao="assinatura.ver">
          <section className={css.bloco}>
            <div className={css.blocoTopo}>
              <h2 className={css.subtitulo}>{t('empresa.assinatura')}</h2>
              <span className={css.badge}>
                {dados.empresa.assinatura.planoId} · {t(`empresa.situacao.${dados.empresa.situacao}`)}
              </span>
            </div>
            <div className={css.gradeUso}>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.lojas')}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.lojas, dados.empresa.assinatura.limites.lojas)}
                </strong>
              </div>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.produtos')}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.produtos, dados.empresa.assinatura.limites.produtos)}
                </strong>
              </div>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.depositos')}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.depositos, dados.empresa.assinatura.limites.depositos)}
                </strong>
              </div>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.membros')}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.membros, dados.empresa.assinatura.limites.membros)}
                </strong>
              </div>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.fotos')}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.fotos, dados.empresa.assinatura.limites.fotos)}
                </strong>
              </div>
              <div className={css.cartaoUso}>
                <span className={css.rotuloUso}>{t('empresa.uso.vendasMes', { mes: dados.uso.mesReferencia })}</span>
                <strong className={css.valorUso}>
                  {formatarLimite(dados.uso.vendasMes, dados.empresa.assinatura.limites.vendasMes)}
                </strong>
              </div>
            </div>
          </section>
        </PermissaoGate>
      )}

      {dados && (
        <section className={css.bloco}>
          <div className={css.blocoTopo}>
            <h2 className={css.subtitulo}>{t('empresa.lojas')}</h2>
            <PermissaoGate acao="loja.criar" escrita>
              <button type="button" onClick={() => setModalLoja(true)} className={css.primario}>
                <Plus size={15} />
                <span>{t('empresa.novaLoja')}</span>
              </button>
            </PermissaoGate>
          </div>
          <div className={css.lista}>
            {dados.lojas.map((l) => (
              <div key={l.id} className={css.linha}>
                <div>
                  <strong>{l.nome}</strong>{' '}
                  <span className={`${css.badge} ${l.situacao === 'encerrada' ? css.badgeEncerrada : ''}`}>
                    {t(`empresa.situacao.${l.situacao}`)}
                  </span>
                </div>
                {podeEncerrarLoja(dados.empresa.situacaoLojas, l.id) && (
                  <PermissaoGate acao="loja.encerrar" escrita>
                    <button
                      type="button"
                      onClick={() => void encerrar(l.id, l.nome)}
                      aria-label={acaoDoItem(t('empresa.encerrarLoja'), l.nome)}
                      className={css.perigo}
                    >
                      {t('empresa.encerrarLoja')}
                    </button>
                  </PermissaoGate>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <PermissaoGate acao={['auditoria.exportarEmpresa', 'auditoria.exportarLoja']}>
        <section className={css.bloco}>
          <h2 className={css.subtitulo}>{t('empresa.exportacao')}</h2>
          <div className={css.acoes}>
            <PermissaoGate acao="auditoria.exportarEmpresa">
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void exportar('empresa', 'json')}
                className={css.secundario}
              >
                <Download size={14} />
                <span>{t('empresa.exportarEmpresaJson')}</span>
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void exportar('empresa', 'csv')}
                className={css.secundario}
              >
                <Download size={14} />
                <span>{t('empresa.exportarEmpresaCsv')}</span>
              </button>
            </PermissaoGate>
            <PermissaoGate acao="auditoria.exportarLoja">
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void exportar('loja', 'json')}
                className={css.secundario}
              >
                <Download size={14} />
                <span>{t('empresa.exportarLojaJson')}</span>
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void exportar('loja', 'csv')}
                className={css.secundario}
              >
                <Download size={14} />
                <span>{t('empresa.exportarLojaCsv')}</span>
              </button>
            </PermissaoGate>
          </div>
        </section>
      </PermissaoGate>

      <NovaLojaModal aberta={modalLoja} aoFechar={() => setModalLoja(false)} aoCriar={recarregar} />
    </div>
  );
}
