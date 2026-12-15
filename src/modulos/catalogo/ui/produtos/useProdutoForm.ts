// O formulário do produto (F5-T05.b; antes `ProdutosManager.jsx` 96-113 e 231-336): nasce uma vez do produto (ou
// vazio, com a 1ª categoria e a 1ª coleção, como hoje: M13 fica para a F7-T09) e os snapshots não o reiniciam (M12).
// A foto é convertida para WebP no aparelho e vai no documento (D-82).
import { useState } from 'react';

import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1, lerCampoDeReaisV1, mascararCentavosV1 } from '@plataforma/dominio/dinheiroLegado';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { converterParaWebp } from '@plataforma/ui/imagem/converterParaWebp';
import type { AcoesDoCatalogo, ProdutoDoFormularioV1 } from '../dependencias';
import type { ClassificacaoDaTela, ProdutoDaTela } from './produtoDaTela';

const reaisDoCampo = (texto: string) => reaisDeCentavos(lerCampoDeReaisV1(texto));

export function useProdutoForm(
  produto: ProdutoDaTela | null,
  categorias: readonly ClassificacaoDaTela[],
  colecoes: readonly ClassificacaoDaTela[],
  acoes: AcoesDoCatalogo['produtos'],
  aoFechar: () => void,
) {
  const [nome, setNome] = useState(() => produto?.nome ?? '');
  const [preco, setPreco] = useState(() => (produto?.preco ? formatarReaisV1(produto.preco) : ''));
  const [precoCusto, setPrecoCusto] = useState(() => (produto?.precoCusto ? formatarReaisV1(produto.precoCusto) : ''));
  const [categoriaId, setCategoriaId] = useState(() => produto?.categoriaId || categorias[0]?.id || '');
  const [colecaoId, setColecaoId] = useState(() => produto?.colecaoId || colecoes[0]?.id || '');
  const [ativo, setAtivo] = useState(() => produto?.ativo ?? true);
  const [estoque, setEstoque] = useState(() => String(produto?.doc['estoque'] ?? 0));
  const [foto, setFoto] = useState(() => produto?.fotoUrl ?? '');
  const [miniatura, setMiniatura] = useState<string | null>(null);
  const [tamanhoDaFoto, setTamanhoDaFoto] = useState<string | null>(null);
  const [convertendo, setConvertendo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const escolherFoto = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setConvertendo(true);
    try {
      const [convertida, mini] = await Promise.all([
        converterParaWebp(arquivo, 600, 0.82),
        converterParaWebp(arquivo, 96, 0.75),
      ]);
      setFoto(convertida.dataUrl);
      setMiniatura(mini.dataUrl);
      setTamanhoDaFoto(convertida.tamanho);
      toast.info(t('catalogo.form.fotoAnexada'));
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : t('catalogo.form.erroDaFoto'));
    } finally {
      setConvertendo(false);
    }
  };

  const removerFoto = () => {
    setFoto('');
    setMiniatura(null);
    setTamanhoDaFoto(null);
  };

  const salvar = async () => {
    const valor = reaisDoCampo(preco);
    if (!nome.trim() || valor <= 0) {
      toast.warning(t('catalogo.form.invalido'));
      return;
    }
    const dados: ProdutoDoFormularioV1 = {
      nome: nome.trim(),
      preco: valor,
      precoCusto: reaisDoCampo(precoCusto),
      categoriaId: categoriaId || '',
      colecaoId: colecaoId || '',
      ativo,
      fotoUrl: foto || '',
      ...(miniatura ? { miniatura } : {}),
      estoque: Number(estoque) || 0,
    };
    setSalvando(true);
    try {
      const r = produto ? await acoes.atualizar(produto.id, dados, produto.doc) : await acoes.criar(dados);
      if (r.ok) {
        toast.success(t(produto ? 'catalogo.form.atualizado' : 'catalogo.form.cadastrado', { nome: dados.nome }));
        aoFechar();
      } else toast.error(t('catalogo.form.erro', { mensagem: mensagemDoErro(r.erro) }));
    } finally {
      setSalvando(false);
    }
  };

  return {
    editando: produto !== null,
    nome,
    setNome,
    preco,
    setPreco: (texto: string) => setPreco(mascararCentavosV1(texto)),
    precoCusto,
    setPrecoCusto: (texto: string) => setPrecoCusto(mascararCentavosV1(texto)),
    categoriaId,
    setCategoriaId,
    colecaoId,
    setColecaoId,
    ativo,
    setAtivo,
    estoque,
    setEstoque,
    foto,
    tamanhoDaFoto,
    convertendo,
    salvando,
    escolherFoto,
    removerFoto,
    salvar,
  };
}

export type FormularioDoProduto = ReturnType<typeof useProdutoForm>;
