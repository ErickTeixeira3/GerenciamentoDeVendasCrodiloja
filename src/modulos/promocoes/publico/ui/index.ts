// API pública da interface do módulo (D-72): só o app e os módulos de cima importam daqui.
export * from '../../ui/stores';
export * from '../../ui/listasDaTelaV1';
// As dependências da aba de promoções (F5-T06.c): o `app/` dá o valor; a aba vem sob demanda.
export * from '../../ui/promocoes/dependencias';
export * from '../../ui/promocoes/ProvedorDasPromocoes';
