// API pública da interface do módulo (D-72): só o app e os módulos de cima importam daqui.
export * from '../../ui/stores';
export * from '../../ui/listasDaTelaV1';
// As dependências da seção Regras de Preço (F5-T06.a): o `app/` dá o valor; a tela vem sob demanda.
export * from '../../ui/precos/dependencias';
export * from '../../ui/precos/ProvedorDaPrecificacao';
