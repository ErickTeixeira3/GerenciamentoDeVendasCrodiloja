// Uma tela carregada sob demanda que pode ser pedida de novo (F15-T05.d, AF-67; antes `React.lazy` direto). O
// `React.lazy` guarda a falha para sempre: o "Tentar de novo" do `ErrorBoundary` mostrava o mesmo erro sem baixar nada.
// Aqui, a carga que falhou entra numa lista, e `refazerCargasQueFalharam` a troca por uma nova antes de a tela montar de
// novo. A troca não pode ser na hora da falha: o React monta a tela outra vez quando a carga termina, e ela pediria o
// arquivo sem parar.
import { type ComponentType, lazy } from 'react';

const falhas = new Set<() => void>();

export function telaSobDemanda<P extends object>(
  carregar: () => Promise<{ readonly default: ComponentType<P> }>,
): ComponentType<P> {
  const nova = () =>
    lazy(() =>
      carregar().catch((erro: unknown) => {
        falhas.add(trocar);
        throw erro;
      }),
    ) as unknown as ComponentType<P>;
  let Atual = nova();
  function trocar() {
    Atual = nova();
  }
  return function TelaSobDemanda(props: P) {
    const Tela = Atual;
    return <Tela {...props} />;
  };
}

/** As telas que não carregaram são baixadas de novo quando montarem; as que carregaram continuam como estão. */
export function refazerCargasQueFalharam(): void {
  for (const trocar of falhas) trocar();
  falhas.clear();
}
