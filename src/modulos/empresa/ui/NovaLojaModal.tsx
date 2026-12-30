// Janela "Nova loja" (F8-T09; saiu da TelaDaEmpresa na F15-T03.b). Fica montada com a tela: o nome digitado e a
// tentativa que falhou continuam quando ela fecha e abre de novo.
import { useRef, useState, type FormEvent } from 'react';

import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';
import { UsoDoPlano } from '@plataforma/ui/sessao/UsoDoPlano';
import { useLimitesDoCadastro } from '@plataforma/ui/sessao/useLimitesDoCadastro';

import { useDependenciasDaEmpresa } from './dependencias';
import css from './TelaDaEmpresa.module.css';

interface Props {
  readonly aberta: boolean;
  readonly aoFechar: () => void;
  /** Lê de novo os dados da tela; o "Criar loja" fica desligado até terminar. */
  readonly aoCriar: () => Promise<void>;
}

export function NovaLojaModal({ aberta, aoFechar, aoCriar }: Props) {
  const { repositorio } = useDependenciasDaEmpresa();
  const [nomeLoja, setNomeLoja] = useState('');
  const campoDoNome = useRef<HTMLInputElement>(null);
  // A loja de uma tentativa que falhou (F11-T07.b, AF-09): com o mesmo nome, a nova tentativa termina a mesma loja.
  const [tentativa, setTentativa] = useState<{ readonly nome: string; readonly lojaId: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  // A loja nova conta no plano: o "N de M" e, com limite, só com conexão (F14-T03.c; plano §4.6).
  const limitesDaLoja = useLimitesDoCadastro(['lojas']);

  const criarLoja = async (e: FormEvent) => {
    e.preventDefault();
    if (!nomeLoja.trim()) return;
    setSalvando(true);
    const nome = nomeLoja.trim();
    const lojaId = tentativa?.nome === nome ? tentativa.lojaId : repositorio.novoIdDeLoja();
    try {
      const r = await repositorio.criarLoja({ nome, lojaId });
      if (!r.ok) {
        setTentativa({ nome, lojaId });
        toast.error(mensagemDoErro(r.erro));
        return;
      }
      setTentativa(null);
      toast.success(t('empresa.lojaCriada', { nome: r.valor.nome }));
      setNomeLoja('');
      aoFechar();
      await aoCriar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela aberta={aberta} aoFechar={aoFechar} titulo={t('empresa.novaLoja')} focoInicial={campoDoNome}>
      <form onSubmit={(e) => void criarLoja(e)} className={css.formulario}>
        <Field rotulo={t('empresa.campo.nomeLoja')} className={css.campo} classeDoRotulo={css.rotuloUso}>
          {(campo) => (
            <input
              {...campo}
              ref={campoDoNome}
              value={nomeLoja}
              onChange={(e) => setNomeLoja(e.target.value)}
              required
              className={css.entrada}
            />
          )}
        </Field>
        <UsoDoPlano limites={limitesDaLoja} />
        <div className={css.acoes}>
          <button type="button" onClick={aoFechar} className={css.secundario}>
            {t('equipe.cancelar')}
          </button>
          <button type="submit" disabled={salvando || !limitesDaLoja.podeSalvar} className={css.primario}>
            {t('empresa.criarLoja')}
          </button>
        </div>
      </form>
    </Janela>
  );
}
