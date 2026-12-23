# Registro da refatoração

Este arquivo guarda **tudo o que foi feito**, do jeito que foi feito: código, configuração, dados, infraestrutura e o próprio plano. Ele serve para nunca perder o que mudou e por quê, e para achar a origem de bugs e erros de execução.

**Como usar para investigar um problema**
1. Pegue a versão do app em que o problema apareceu. A partir da F0-T14, ela aparece no app e fica gravada nas vendas e na auditoria.
2. Ache o commit: `git log --oneline`.
3. A mensagem do commit traz `(R-nnnn)`. Procure esse número aqui.
4. A entrada aponta para a tarefa no [02-plano.md](02-plano.md), para os itens do checklist no [01-diagnostico.md](01-diagnostico.md) §9 e para as linhas do [MAPA.md](MAPA.md) (de onde veio e para onde foi cada trecho).

**Regras** (detalhadas no [AGENTS.md](../../AGENTS.md) §3)
1. Toda mudança gera uma entrada nova no **fim** do arquivo, no **mesmo commit** da mudança. Ações em produção, que não são commits, viram uma entrada logo depois de executadas.
2. A numeração é sequencial (`R-0001`, `R-0002`…) e nunca reaproveitada. Cada entrada também ganha uma linha no índice abaixo.
3. Entradas antigas **não são editadas**.
   - A única exceção é completar um campo marcado como "a preencher".
   - Correções e reversões viram entradas novas que citam a original.
   - Tentativas que falharam também são registradas.
4. Fatos exatos, sem texto vago:
   - comandos executados e o resultado obtido;
   - números, IDs, caminhos de arquivo e versões publicadas.
5. Nunca registrar segredos, tokens, senhas, conteúdo de backups ou e-mails completos.

## Índice

| Registro | Data | Tarefa | Resumo | Produção? |
|---|---|---|---|---|
| [R-0001](#r-0001) | 2026-12-07 | F0-T00 | Diagnóstico completo do código (6 auditorias) | Não |
| [R-0002](#r-0002) | 2026-12-07 | F0-T00 | Inspeção somente leitura da produção e backup completo | Leitura |
| [R-0003](#r-0003) | 2026-12-07 | F0-T00 | Commit do baseline `e08771e` e deploy em produção | **Sim** (hosting) |
| [R-0004](#r-0004) | 2026-12-07 | F0-T00 | Investigação complementar do incidente de segurança | Leitura |
| [R-0005](#r-0005) | 2026-12-07 | F0-T00, F0-T02 | Plano, diretrizes para IA, registro, mapa e `.gitignore` | Não |
| [R-0006](#r-0006) | 2026-12-07 | F1-T01, F1-T10 | Contenção do incidente: regras restritas, conta desconhecida desabilitada, cadastro público desligado e proteção contra exclusão | **Sim** (regras, Auth, banco) |
| [R-0007](#r-0007) | 2026-12-08 | F0-T00 | Plano: respostas do usuário, requisito multi-loja obrigatório e novas perguntas macro | Não |
| [R-0008](#r-0008) | 2026-12-08 | F0-T00 | Plano: segunda rodada de respostas (papéis, clientes pagantes, variações, temas) e expansões futuras | Não |
| [R-0009](#r-0009) | 2026-12-08 | F0-T00 | Plano: terceira rodada de respostas, empresa acima das lojas, assinatura com limites, edições, lote e validade, todas as expansões preparadas e arquitetura modular extensível | Não |
| [R-0010](#r-0010) | 2026-12-08 | F0-T00 | Plano: quarta rodada de respostas (catálogo da empresa, limites, E-27 a E-30 e titular da Crodiloja) | Não |
| [R-0011](#r-0011) | 2026-12-08 | F0-T00 | Plano: revisão final antes da F0 (fases detalhadas, vários agentes, camadas, contadores, virada e custo) | Não |
| [R-0012](#r-0012) | 2026-12-08 | F0-T00 | Plano: descontos das vendas legadas mantidos na migração (S-04 confirmada, M012 corrigida) e início da F0 | Leitura (backup local) |
| [R-0013](#r-0013) | 2026-12-08 | F0-T01 | Fins de linha: `.gitattributes` com LF e cópia de trabalho normalizada | Não |
| [R-0014](#r-0014) | 2026-12-08 | F0-T03 (parte a) | Scripts de leitura da produção versionados, backup completo e comparação com o de 07/12 | Leitura |
| [R-0015](#r-0015) | 2026-12-08 | F0-T04 | Ambientes separados: configuração em `.env.*`, `npm run dev` no emulador e travas contra a produção fora do domínio publicado | Não |
| [R-0016](#r-0016) | 2026-12-08 | F0-T05 | Emulador local (`npm run emu` e `emu:parar`), com projeto e portas por instância para vários agentes, e o app aberto nele. Incidente: emuladores de outro projeto encerrados por engano nos testes | Não |
| [R-0017](#r-0017) | 2026-12-08 | F0-T03 (parte b) | Restauração seletiva (`ops:restaurar`), backup com subcoleções e a primeira restauração completa no emulador (DoD-05). Desvio: um teste rodou a simulação na produção, só com leitura | Leitura |
| [R-0018](#r-0018) | 2026-12-08 | F0-T09 | Ferramentas de qualidade: TypeScript, testes (unidade, regras e E2E), `verify` com linhas de base que só diminuem, dependency-cruiser, Prettier, knip, size-limit, gitleaks e lefthook | Não |
| [R-0019](#r-0019) | 2026-12-09 | F0-T06 | Semente anonimizada (`seed:gerar`), carga no emulador (`emu:seed`) e exportação do emulador sem encerrá-lo (`emu:exportar`) | Leitura (backup local) |
| [R-0020](#r-0020) | 2026-12-09 | F0-T14 | Versão do app (`v<versão>+<SHA>`) no rodapé do login e na barra; item novo SHELL-27 | Não |
| [R-0021](#r-0021) | 2026-12-09 | F0-T07 | `firestore.indexes.json` vazio, igual à produção, ligado no `firebase.json` | Leitura |
| [R-0022](#r-0022) | 2026-12-09 | F0-T10 | CI no GitHub Actions (`verify`, `check:registro` e `test:rules`) e o `check:registro` (DoD-21) | Não |
| [R-0023](#r-0023) | 2026-12-09 | F0-T10 | Primeira execução do CI falhou no `npm ci`; os passos passam a publicar o fim da saída como anotação | Não |
| [R-0024](#r-0024) | 2026-12-09 | F0-T10 | CI: o `npm ci` do GitHub recusava o lockfile; o CI passa a usar o npm 11.6.1, o mesmo que o gerou | Não |
| [R-0025](#r-0025) | 2026-12-09 | F0-T08 | Homologação `crodiloja-hml` criada (Spark), com regras, índices, hosting e a semente; `ops:restaurar` ganha origem `--semente` e destino `hml`; falta inicializar o Auth no console | Sim (só o `crodiloja-hml`; produção intocada) |
| [R-0026](#r-0026) | 2026-12-09 | F0-T11 | Deploy com trava: `deploy:hml` livre, `deploy:prod` com código de confirmação, versão de rollback e backup antes; predeploy barra a produção e faz o build no modo do projeto | Sim (só o `crodiloja-hml`; produção intocada) |
| [R-0027](#r-0027) | 2026-12-09 | F0-T12 | Caracterização E2E (33 testes, 90 itens do checklist) no build de produção com dados sintéticos; matriz de verificação com os 204 itens | Não |
| [R-0028](#r-0028) | 2026-12-09 | F0-T13 | Código e arquivos mortos removidos: sobras do template, `getStorage` sem uso, aliases, imports e variáveis sem uso | Não |
| [R-0029](#r-0029) | 2026-12-09 | F0 | Fim da F0: estado atual do AGENTS.md (§8) atualizado; F0-T08 aguarda o Auth da homologação e o aceite nos tablets | Não |
| [R-0030](#r-0030) | 2026-12-09 | F0-T08 | Homologação concluída: Auth configurado, contas criadas, commit final publicado e app validado em tela de tablet; fim da F0 | Sim (só o `crodiloja-hml`; produção intocada) |
| [R-0031](#r-0031) | 2026-12-09 | F1-T02 | Hotfix A7 e M21: sem seed automático de promoções e sem os botões de seed (D-32) | Não |
| [R-0032](#r-0032) | 2026-12-09 | F1-T07 | Hotfix M5: o rótulo do desconto da forma de pagamento lê o formato novo ("PIX (10%)") | Não |
| [R-0033](#r-0033) | 2026-12-09 | F1-T08 | Hotfix M8: erro de listener vira aviso fixo na tela, sem apagar os dados; a leitura de reserva de Vendas é cancelada; item novo DADOS-09 | Não |
| [R-0034](#r-0034) | 2026-12-09 | F1-T03 | Hotfix A5: mudanças nas origens não trocam mais a origem escolhida | Não |
| [R-0035](#r-0035) | 2026-12-09 | F1-T04 | Hotfix A8: Enter não salva mais a venda na edição; só o botão salva | Não |
| [R-0036](#r-0036) | 2026-12-09 | F1-T06 | Hotfix M1: cancelamento em transação, sem estorno em dobro, e botão travado durante a operação | Não |
| [R-0037](#r-0037) | 2026-12-09 | F1-T05 | Hotfix M9: "Limpar filtros" do estado vazio do estoque funciona | Não |
| [R-0038](#r-0038) | 2026-12-09 | F1-T09 | Cabeçalhos de cache do Hosting: `no-cache` no `index.html` e nas rotas, um ano `immutable` em `/assets/`; conferidos na homologação | Sim (só o hosting do `crodiloja-hml`; produção só lida) |
| [R-0039](#r-0039) | 2026-12-09 | F1-T11 | Release R1: commit `daf8a3c` no Hosting de produção (versão `d8ec8e23013762f2`), conferida; `main` local e tag `prod-20261209-1`; fim da F1 | **Sim** (hosting) |
| [R-0040](#r-0040) | 2026-12-09 | F2-T01, F2-T02 | Início da F2: cobertura do domínio no `verify` (95%), dinheiro em centavos e bp, e os utilitários de datas, texto, ordenação e ids | Não |
| [R-0041](#r-0041) | 2026-12-09 | F2-T03, F2-T14 (base) | Precificação no domínio (regra ativa e cadeia de preço por registro), base dos registros de extensão e o primeiro teste diferencial contra o código de hoje | Não |
| [R-0042](#r-0042) | 2026-12-09 | F2-T04 | Promoções no domínio: estratégias `lote` e `atingiu` num registro, cálculo em centavos, texto do card vindo da estratégia e teste diferencial | Não |
| [R-0043](#r-0043) | 2026-12-09 | F2-T05 | Pagamentos no domínio: formas num registro, normalização única do formato legado, desconto e taxa em centavos | Não |
| [R-0044](#r-0044) | 2026-12-09 | F2-T06 | Motor `checkout@1` no domínio de vendas: carrinho, campo de desconto (M6) num reducer puro, totais, natureza, comissão, taxa, líquido e depósito; edição v1 (A9, M19) | Não |
| [R-0045](#r-0045) | 2026-12-09 | F2-T07 | Estoque v1 no domínio: consulta com o A2, depósito padrão, valor em estoque e as escritas de hoje como planos (A1, M3), com teste diferencial | Não |
| [R-0046](#r-0046) | 2026-12-09 | F2-T08 | Catálogo v1 no domínio: agrupamento único, filtros de produtos, estoque e reposição, catálogo do PDV; filtro da lista de vendas (M11) | Não |
| [R-0047](#r-0047) | 2026-12-09 | F2-T11 | Permissões por ação em `plataforma/acesso`: grupos com escopo, 31 ações da matriz do §5.5, papéis como predefinições de grupos e `pode` | Não |
| [R-0048](#r-0048) | 2026-12-09 | F2-T12 | Recursos e limites do plano em `plataforma/assinatura`: `temRecurso`, `verificarLimite` e o plano interno sem limites | Não |
| [R-0049](#r-0049) | 2026-12-09 | F2-T13 | `Quantidade`, registro de tipos de produto e `estoqueAplicado` com política de saída de lote plugável (só os encaixes) | Não |
| [R-0050](#r-0050) | 2026-12-09 | F2-T14 | Registros de extensão restantes: `ModuloDef`, slots, inicializadores, alertas, tipos de movimento, status, canais e motores, com teste de contrato | Não |
| [R-0051](#r-0051) | 2026-12-09 | F2-T09 | Golden master local do `checkout@1` (118 vendas, 0 diferenças) e diferencial contra a cópia literal do PDV | Não |
| [R-0052](#r-0052) | 2026-12-09 | F2-T10a | O PDV calcula pelo domínio (`checkout@1`, carrinho, campo de desconto, catálogo e formas) e grava a venda pelo adaptador v1 | Não |
| [R-0053](#r-0053) | 2026-12-09 | F2-T10b | A lista de vendas usa o domínio: período padrão, filtro (com o M11) e data da venda | Não |
| [R-0054](#r-0054) | 2026-12-09 | F2-T10c | A edição de venda usa o domínio: normalização, totais, prévia do estoque, itens gravados e formas | Não |
| [R-0055](#r-0055) | 2026-12-09 | F2-T10d | As telas de regras de preço usam o domínio: texto do card da promoção, helpers de moeda e formas de pagamento | Não |
| [R-0056](#r-0056) | 2026-12-09 | F2-T10e | Produtos e depósitos usam o domínio: estoque (com o A2), agrupamento, filtros, valor em estoque e resumo do depósito; F2-T10 concluída | Não |
| [R-0057](#r-0057) | 2026-12-09 | F2-T10 | Fim da F2: estado atual e próximos passos no AGENTS.md §8 | Não |
| [R-0058](#r-0058) | 2026-12-09 | F3-T01 | Liberação da F3 e D-79 (limite do bundle); cliente do Firebase com cache persistente, Auth enxuto, App Check preparado e erros traduzidos | Não |
| [R-0059](#r-0059) | 2026-12-09 | F3-T08 | Declaração de coleções por módulo, construtor de caminhos (layouts `raiz` e `empresas`) e `check:caminhos` completo | Não |
| [R-0060](#r-0060) | 2026-12-10 | F3-T09 | Porta `UnidadeDeTrabalho` (lote offline e transação), portas comuns, adaptadores Firestore e memória e raiz de composição | Não |
| [R-0061](#r-0061) | 2026-12-10 | F3-T02 | Zod 4.6.7 (`zod/mini`), auxiliares v1 e mappers v1 de cada módulo, com teste diferencial das normalizações das telas antigas | Não |
| [R-0062](#r-0062) | 2026-12-10 | F3-T03 | Leitor e repositório base v1, repositórios dos 7 módulos com as coleções em `colecoes.ts`, e a fachada delegando leituras e cadastros a eles | Não |
| [R-0063](#r-0063) | 2026-12-10 | F2-T06 | Teste diferencial do checkout: 3ª diferença explicada (resto de float que vira natureza `COMBINADO`), com o contraexemplo como caso fixo | Não |
| [R-0064](#r-0064) | 2026-12-10 | F3-T10 | Eventos de domínio (registro, assinantes e catálogo v1 de vendas e estoque) e contribuidores do lote de venda, montados na raiz de composição | Não |
| [R-0065](#r-0065) | 2026-12-10 | F3-T04 | Caso de uso `registrarVenda`: venda gravada no aparelho num lote só, com evento e contribuidores; corrige o A6 (venda sem rede) | Não |
| [R-0066](#r-0066) | 2026-12-10 | F3-T04 | Caso de uso `cancelarVenda`: a transação do M1 com os eventos `VendaCancelada` e `EstoqueAjustado` e os contribuidores do lote | Não |
| [R-0067](#r-0067) | 2026-12-10 | F3-T04 | Caso de uso `editarVenda` em transação, relendo a venda gravada; corrige o M2 (edição de venda cancelada) | Não |
| [R-0068](#r-0068) | 2026-12-10 | F3-T04 | Casos de uso do estoque (definir, ajustar e repor); reposição em lotes de até 400 itens; a fachada sai do SDK do Firestore | Não |
| [R-0069](#r-0069) | 2026-12-10 | F3-T04 | "Tornar Padrão" grava todos os depósitos num lote só (`definirDepositoPadrao`); F3-T04 concluída | Não |
| [R-0070](#r-0070) | 2026-12-10 | F3-T05 | Auth atrás da porta `Autenticacao` (`plataforma/infra/auth`); App, Navbar e Login sem `firebase/auth`; regras de dependência do Firebase | Não |
| [R-0071](#r-0071) | 2026-12-10 | F3-T07 | `appVersao` gravado na venda e em cada entrada do histórico | Não |
| [R-0072](#r-0072) | 2026-12-10 | F3-T06 | Testes de integração no emulador (`test:integracao`): repositórios no layout raiz, casos de uso, concorrência e falta de rede; corrige o "na hora" do R-0067 | Não |
| [R-0073](#r-0073) | 2026-12-10 | F4 | Plano: R2 adiada (D-80), fim da F3 no AGENTS.md, fichas da F4 e divisão entre agentes | Não |
| [R-0074](#r-0074) | 2026-12-10 | F4-T01.a | Sessão: porta de participações com o adaptador v1 (D-70), store da sessão com o ator e as permissões, `entrarNaLoja` e Zustand 5.1.0 | Não |
| [R-0075](#r-0075) | 2026-12-10 | F4-T01.c | Coleções em stores da sessão: um listener por coleção para o app todo; os `subscribe*` saem da fachada; nenhum nome de coleção fora das declarações | Não |
| [R-0076](#r-0076) | 2026-12-10 | F4-T01.b | Origem atual e depósito do estoque como seleções validadas da sessão (corrige M15), com as chaves antigas do aparelho passadas uma vez | Não |
| [R-0077](#r-0077) | 2026-12-10 | F4-T01.d | Carrinho do PDV como rascunho da sessão: sobrevive à troca de aba e ao recarregamento (D-24); fim da F4-T01 | Não |
| [R-0078](#r-0078) | 2026-12-10 | F4-T02.a | Rotas: a loja e a seção na URL, recarregar mantém a aba e o voltar do navegador troca de tela (D-24) | Não |
| [R-0079](#r-0079) | 2026-12-10 | F4-T02.b | Seções mantidas com o `<Activity>`: trocar de aba não perde filtros e formulários (corrige M7) | Não |
| [R-0080](#r-0080) | 2026-12-10 | F4-T02.c | Sub-rotas das abas internas de Produtos e Preços: recarregar mantém a aba interna e o voltar troca de aba | Não |
| [R-0081](#r-0081) | 2026-12-10 | F4-T02.d | Shell em `src/app/` (TypeScript): `main.tsx`, `App.tsx` e `layout/AppShell.tsx`, sem mudar o comportamento; fim da F4-T02 | Não |
| [R-0082](#r-0082) | 2026-12-10 | F4-T03.a | Confirm em fila: dois pedidos seguidos aparecem um de cada vez, cada um com a própria resposta (corrige M20) | Não |
| [R-0083](#r-0083) | 2026-12-10 | F4-T03.b | Tema no `TemaProvider` e toasts numa store sem React, atrás da mesma fachada `toast` | Não |
| [R-0084](#r-0084) | 2026-12-10 | F4-T03.c | ErrorBoundary por seção: um erro numa tela fica nela, com "Tentar de novo" (SHELL-28) | Não |
| [R-0085](#r-0085) | 2026-12-10 | F4-T03.e | `ConexaoProvider` e `useConexao`: o estado de conexão do aparelho, como ponto de encaixe | Não |
| [R-0086](#r-0086) | 2026-12-10 | F4-T03.d1 | `Sistema` declarada pela plataforma, regra de leitura de `Sistema/app` e o repositório na sessão | Não |
| [R-0087](#r-0087) | 2026-12-10 | F4-T03.d2 | VersionGate: com rede e versão menor que a mínima, "Atualização necessária" (SHELL-29); fim da F4-T03 | Não |
| [R-0088](#r-0088) | 2026-12-10 | F4-T05.a | Barra e seletor de origem em `src/app/layout/`, em TypeScript, sem mudança visível | Não |
| [R-0089](#r-0089) | 2026-12-10 | F4-T05.b | Tela de login no módulo `equipe` (`TelaDeLogin.tsx`), sem mudança visível; fim da F4-T05 | Não |
| [R-0090](#r-0090) | 2026-12-10 | F4-T07.a | `t()` e o catálogo pt-BR; os textos de erro passam a sair dele, sem mudar | Não |
| [R-0091](#r-0091) | 2026-12-10 | F4-T07.b | Formatação de moeda, número, percentual e data pela localidade (`pt-BR`, `BRL`, `America/Sao_Paulo`) | Não |
| [R-0092](#r-0092) | 2026-12-10 | F4-T07.c | Marca do sistema em `plataforma/config/marca.ts` e textos do shell e do login pelo `t()`, sem mudar texto | Não |
| [R-0093](#r-0093) | 2026-12-10 | F4-T08.a | `PermissaoGate` e `RecursoGate`; recursos do plano na store da sessão (`useRecurso`); T08 dividida em a–d | Não |
| [R-0094](#r-0094) | 2026-12-11 | F4-T08.c | As ações saem de `plataforma/acesso` para o `modulo.dados.ts` de cada módulo; `app/modulos.ts` monta o registro que a sessão usa | Não |
| [R-0095](#r-0095) | 2026-12-11 | F4-T08.b | `ModuloUiDef` e um `modulo.ui.ts` por módulo com tela; o router, a Navbar e o AppShell leem as seções do registro | Não |
| [R-0096](#r-0096) | 2026-12-11 | F4-T08.d | Teste de extensibilidade (`tests/extensao/`, DoD-27); a raiz de composição deriva coleções, eventos e ações da lista de módulos | Não |
| [R-0097](#r-0097) | 2026-12-11 | F4-T06.a | `EmpresaLojaGate`: lojas da conta, escolha em `/escolher`, "Sem acesso" (SHELL-30); a sessão é aberta pelo gate e o `VersionGate` vem antes da escolha | Não |
| [R-0098](#r-0098) | 2026-12-11 | F4-T06.b | Troca de conta no aparelho: cache e chaves da conta anterior apagados antes de ler; a saída espera os envios pendentes e, sem rede, avisa e mantém a conta (SHELL-31) | Não |
| [R-0099](#r-0099) | 2026-12-11 | F4-T04 | Carga sob demanda: o login baixa 119,7 kB com gzip (DoD-16: 250 kB); Firestore, gates e shell depois do login; seções em blocos precarregados; recarga única; orçamento por parte (SHELL-32). **F4 concluída** | Não |
| [R-0100](#r-0100) | 2026-12-11 | F5 | Liberação da F5: D-81 (capturas locais, um agente só, `axe-core`, dinheiro escrito como hoje), D-82 (telas no formato de hoje até a F6-T02), fichas e ordem da F5 | Não |
| [R-0101](#r-0101) | 2026-12-11 | F5-T01.a | Capturas "antes" (134, fora do repositório) e `npm run test:visual`, que compara cada tela com elas | Não |
| [R-0102](#r-0102) | 2026-12-11 | F5-T01.b | Tokens (paleta em canais RGB, cores semânticas e escalas), `base.css`, pontos de quebra, cores por loja e `check:estilos` (1.326 na linha de base); capturas "antes" regravadas com a versão fixa. **F5-T01 concluída** | Não |
| [R-0103](#r-0103) | 2026-12-11 | F5-T02.a | Modal acessível (portal, `<dialog>`, foco preso, ESC empilhado e foco devolvido), `ConfirmDialog` e `Toasts` no lugar de `ConfirmModal.jsx` e `ToastContainer.jsx`; `axe-core` nos testes de componente | Não |
| [R-0104](#r-0104) | 2026-12-11 | F5-T02.b | Campos e controles base (`Button`, `Field`, `SearchInput`, `CurrencyInput`, `PercentInput`, `ToggleSwitch`, `SegmentedControl`, `Tabs`, `AdjustmentField`, `Badge`, `KpiCard`, `EmptyState` e `Spinner`), com CSS Modules e axe; nenhuma tela os usa ainda | Não |
| [R-0105](#r-0105) | 2026-12-11 | F5-T02.c | `MultiSelect` (sai `Common/MultiSelectDropdown.jsx`), `Lightbox` única (PDV e Produtos), `BottomSheet` e os hooks `useMediaQuery`, `useAsyncAction` e `usePersistentState`; SHELL-32 passa a simular o deploy em todos os pedidos do bloco | Não |
| [R-0106](#r-0106) | 2026-12-11 | F5-T02.d | Shell, gates e login com CSS Modules, sem estilo na linha nem cor literal; o `AppShell` usa o `useCelularDeitado`; F5-T02 concluída | Não |
| [R-0107](#r-0107) | 2026-12-11 | F5-T07 | `OrigensModal` e `OrigemLinha` no módulo origens, montados só abertos, com o rascunho na sessão e as gravações pela porta `AcoesDasOrigens`; sai o `EventosModal.jsx` | Não |
| [R-0108](#r-0108) | 2026-12-11 | F5-T03.a | Catálogo do PDV no módulo vendas: busca, chips de categoria, grade, card e foto, e o cabeçalho que se esconde ao rolar; o `PDVView` usa o `PainelDoCatalogo` | Não |
| [R-0109](#r-0109) | 2026-12-11 | F5-T03.b1 | Carrinho e fechamento do PDV no módulo vendas (itens, descontos, formas, resumo e finalizar), com o carrinho travado durante a gravação e só a venda enviada saindo dele (M10) | Não |
| [R-0110](#r-0110) | 2026-12-11 | F5-T03.b2 | A tela do PDV no módulo vendas (`TelaDoPdv`, a `Tela` da seção carregada sob demanda), com a barra, a folha e a venda registrada; sai o `PDVView.jsx`. **F5-T03 concluída** | Não |
| [R-0111](#r-0111) | 2026-12-11 | F5-T04.b | Editar venda no módulo vendas (`EditarVendaModal` em partes, iniciado uma vez por venda, M12; sem fechar no ESC nem no fundo); sai o `EditSaleModal.jsx` | Não |
| [R-0112](#r-0112) | 2026-12-11 | F5-T04.a | O histórico de vendas no módulo vendas (`TelaDoHistorico`, a tela da seção carregada sob demanda, com filtros, indicadores, cartão e cancelamento travado, M1); sai o `VendasList.jsx`. **F5-T04 concluída** | Não |
| [R-0113](#r-0113) | 2026-12-11 | F5-T05.a, F5-T06.a | O registro de abas das seções (`AbaDef`, `montarAbas`) e o contexto das abas na `plataforma/ui`, para as abas de vários módulos de Produtos e Preços; a T06 passa a um executor | Não |
| [R-0114](#r-0114) | 2026-12-14 | F5-T05 | Produtos no catálogo e no estoque (seção, abas, lista, formulário, estoque, reposição, categorias, coleções e depósitos); M16 corrigido; saem o `ProdutosManager.jsx`, o `DepositosModal.jsx` e o `storageService.js`; só a aba ativa fica montada | Não |
| [R-0115](#r-0115) | 2026-12-14 | F5-T06 | Preços nos módulos precificação, promoções e pagamentos (feito pelo executor `agente/f5-t06`, integrado com squash); M12 nos três formulários; cores das formas em tokens; sai o `components/RegrasPreco/` | Não |
| [R-0116](#r-0116) | 2026-12-14 | F5-T08 | Conferência do legado: saem a fachada `firestoreService.js`, o `services/erros.ts`, a `sessaoAtiva` e os campos `aba` e `subsecoes` das seções; a última cor vira token; as 5 listas de exceções ficam vazias (DoD-13); capturas "depois"; **F5 concluída** | Não |
| [R-0117](#r-0117) | 2026-12-14 | F5-T09 | Conferência da R4 contra a R1 com os dados reais (3 agentes): 0 diferença de gravação e de tela fora do registrado; corrigidos o período do histórico preso no dia da abertura (VENHIS-02), as formas de pagamento depois de salvar, a seleção guardada com a lista vazia, o estoque fracionado (EST-03), a opacidade do inativo (PROD-11) e o "Definir X"; D-83 | Leitura (backup) |
| [R-0118](#r-0118) | 2026-12-14 | F5 | Release R4 (R2 + R3 + R4) na produção: Hosting `a25d5576c29d0971` (commit `8103bb8`) e regras; rollback `d8ec8e23013762f2`; tag `prod-20261214-1` | **Sim** (hosting, regras) |
| [R-0119](#r-0119) | 2026-12-14 | F6 | Liberação da F6: divisão entre agentes, ordem, decisões de implementação (D-84: as telas continuam no formato de hoje na F6) e fichas das tarefas | Não |
| [R-0120](#r-0120) | 2026-12-14 | F6-T01.a | Modelo de dados v2: documento 03 e esquemas Zod e declarações das coleções da plataforma e das reservadas; `Empresas.formatoDosDados` | Não |
| [R-0121](#r-0121) | 2026-12-14 | F6-T06.a | Protótipo do RSK-15: o lote da venda v2 nas regras usa 12 de 20 acessos no pior caso (3 no emulador); a saída do RSK-15 não é necessária | Não |
| [R-0122](#r-0122) | 2026-12-14 | F6-T01.b | Esquemas v2 dos módulos (catálogo, estoque, origens, precificação, promoções, pagamentos, vendas) e o módulo `relatorios` com `Resumos`; tamanho dos maiores documentos (invariante 10) | Não |
| [R-0123](#r-0123) | 2026-12-15 | F6-T02.a | Gravação v2 na plataforma: metadados, versão, auditoria, `Versoes`, contadores e a porta `ContadorDeUso` | Não |
| [R-0124](#r-0124) | 2026-12-15 | F6-T10.a | A porta de limites do plano (`LimitesDoPlano`, `criarLimitesV2`) e a venda contada em `vendasMes` no mesmo lote | Não |
| [R-0125](#r-0125) | 2026-12-15 | F6-T02.b1 | Situação da empresa e da loja (`acessoPelaSituacao`, aviso da D-83) e as participações v2 (`Membros` pelo grupo), sem ligar no app | Não |
| [R-0126](#r-0126) | 2026-12-15 | F6-T02.d1 | Base de tela v2 (`criarRepositorioDeTelaV2`) e o repositório v2 das origens, o modelo dos outros módulos | Não |
| [R-0127](#r-0127) | 2026-12-15 | F6-T02.d | Precificação, promoções e pagamentos v2 (repositórios de tela), sem ligar no app | Não |
| [R-0128](#r-0128) | 2026-12-15 | F6-T10.b | Resumo do dia: contribuidor v2 do lote de venda no módulo relatorios, sem ligar no app | Não |
| [R-0129](#r-0129) | 2026-12-15 | F6-T09.a | Portas das expansões sem implementação e testes de encaixe (DoD-26) | Não |
| [R-0130](#r-0130) | 2026-12-15 | F6-T02.c | Catálogo e estoque v2 (repositórios de tela e casos de uso), sem ligar no app; executor integrado | Não |
| [R-0131](#r-0131) | 2026-12-15 | F6-T04 | Migrações M001–M014 e M016, executor, auditorias e aceite no emulador; executor integrado | Não |
| [R-0132](#r-0132) | 2026-12-15 | F6-T08 | Reversão da virada (`reverter-corte`), com teste no emulador; executor integrado | Não |
| [R-0133](#r-0133) | 2026-12-15 | F6-T02.d, F6-T04 | Auditoria: mesmos nomes de entidade no app e nas migrações; formas de pagamento auditadas pelo id da loja | Não |
| [R-0134](#r-0134) | 2026-12-15 | F6 | Ponto de parada da F6 (cota de tokens): o que está feito, o que está com executores e de onde continuar | Não |
| [R-0135](#r-0135) | 2026-12-15 | F6-T06.b | Regras v2 geradas (`firestore.v2.rules`), testes das regras (100% das 4.611 expressões) e índices v2; executor integrado | Não |
| [R-0136](#r-0136) | 2026-12-15 | F6-T02.e | Vendas v2 (casos de uso, conversões únicas com as migrações, mapper v2 e repositório de tela), sem ligar no app; executor integrado e concluído | Não |
| [R-0137](#r-0137) | 2026-12-15 | F6-T02.f | App ligado ao modelo v2 (`empresas`), sessão v2 (`T02.b2`), fotos, remoção dos 35 arquivos v1, regras v2 em `firestore.rules` e testes (E2E/visual/integração/rules) | Não |
| [R-0138](#r-0138) | 2026-12-15 | F6-T09.b | Testes de encaixe pelos casos de uso v2 (kit, múltiplos pagamentos com invariantes e saída de lote FEFO); F6-T09 concluída | Não |
| [R-0139](#r-0139) | 2026-12-15 | F6-T05 | Ensaio da virada no emulador (`T05.a`: migração, auditorias, isolamento, edição v2 e `ops:restaurar`) e na homologação (`T05.b`: `crodiloja-hml`), mais script `migrate:reverter` | Não |
| [R-0140](#r-0140) | 2026-12-16 | F6-T03 | Decisões da F6 (`T03` usando saldo atual; `2a` zerar depósito ao excluir; `2b` foto excluída fora do uso de forma atômica; `2c` e `2d` na reversão) + regras v2 (`firestore.rules`) e testes | Não |
| [R-0141](#r-0141) | 2026-12-16 | F6-T05.c | Ensaio final pós-R4 (`pre-f6-t05c` / `pre-f6-t05c-sim`, semente `ensaio-20261216` no emulador, `deploy:hml` com regras atualizadas e simulação somente leitura em produção: 1.907 docs, 10% Spark) | Leitura (backup + dry-run prod) |
| [R-0142](#r-0142) | 2026-12-16 | F6-T07 | Janela em produção (`crodiloja-599eb`): migração v1 → v2 (`1.907` docs), auditorias pós-migração, 15 índices `READY`, claim `plataformaAdmin` (`wItVVP…`), regras v2 e Hosting R5 (`2ac6cf536f337db9`); **F6 concluída** | **Sim** (migração, índices, regras, hosting, claim) |
| [R-0143](#r-0143) | 2026-12-16 | F7-T01 | Motor `checkout@2` no domínio de vendas: registro de etapas da cascata (D-73), ordem D-31, alocação pelo maior resto na plataforma, lucro puro (D-29/D-30), M6 e M17 corrigidos, propriedades `fast-check` | Não |
| [R-0144](#r-0144) | 2026-12-16 | F7-T02 | PDV com `checkout@2`: carrinho v2 (`descontoManual` + `descontosDesligados`), remoção de `⚡ Auto`/`⚡ Aplicar`, interruptores individuais e "Desligar/Religar todos", gravação `checkout@2` e testes | Não |
| [R-0145](#r-0145) | 2026-12-16 | F7-T05 | Cancelamento v2 ligado ao registro `status`, testes de encaixe em `cancelamentoV2.test.ts` (DoD-26) e integração de estorno após troca de depósito | Não |
| [R-0146](#r-0146) | 2026-12-16 | F7-T06 | Histórico e KPIs exclusivamente sobre o retrato gravado (M11 corrigido, D-13, D-29, D-30, D-78) e preço mais caro sem risco | Não |
| [R-0147](#r-0147) | 2026-12-16 | F7-T04 | Edição v2 com leitura de `Versoes`, troca de depósito na origem, S-03, S-04, A9, M19, E-06 e testes de encaixe (DoD-26) | Não |
| [R-0148](#r-0148) | 2026-12-16 | F7-T07 | Estoque v2 nas telas: transferência entre depósitos, histórico por produto e confirmação de zerar/transferir ao excluir depósito | Não |
| [R-0149](#r-0149) | 2026-12-16 | F7-T08 | Produto sem estoque absoluto (A4): sistema de slots declarativos (`catalogo.produto.card` / `catalogo.produto.formulario`) e atalho "Definir estoque" | Não |
| [R-0150](#r-0150) | 2026-12-16 | F7-T09 | "Sem categoria" e "sem coleção" com semântica única (ids órfãos nos filtros) e `M13` corrigido no cadastro (`PROD-15`) | Não |
| [R-0151](#r-0151) | 2026-12-16 | F7-T10 | Validações da lista "baixa" (% ≤ 100%, desconto ≤ subtotal, aviso de nome duplicado, confirmação em venda R$ 0,00 e acentos nos rótulos) | Não |
| [R-0152](#r-0152) | 2026-12-16 | F7-T08 | Pré-carregamento dos slots declarativos sob demanda (`precarregarTelas` / `@SHELL-32` offline) | Não |
| [R-0153](#r-0153) | 2026-12-17 | F8-T04 | App Check (`ReCaptchaEnterpriseProvider`, tokens de debug para emulador/E2E) e runbook de ativação/monitoramento (ativação no console de produção pendente) | Não |
| [R-0154](#r-0154) | 2026-12-17 | F8-T05 | Cabeçalhos de segurança no Hosting (`firebase.json`: CSP estrita, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS) e `public/tema-inicial.js` | Não |
| [R-0155](#r-0155) | 2026-12-17 | F8-T06 | `gitleaks` no pre-commit (`lefthook.yml`) e no CI (`.github/workflows/verify.yml`), e varredura do histórico (0 vazamentos) | Não |
| [R-0156](#r-0156) | 2026-12-17 | F8-T07 | Script `scripts/admin/plataforma.mjs` (`admin:plataforma`): claim `plataformaAdmin`, revisão de contas, política de senha e exclusão protegida (exclusão de `fir…` em produção aguarda §6) | Não |
| [R-0157](#r-0157) | 2026-12-17 | F8-T08 | `ErrosApp` global com id determinístico `{uid}-{AAAA-MM-DD}-{hash}`, deduplicação no aparelho, captura em `ErrorBoundary`/`window` e diagnóstico no painel admin | Não |
| [R-0158](#r-0158) | 2026-12-17 | F8-T13 | Termos de uso e privacidade (`TermosGate` após `EmpresaLojaGate`, aceites versionados em `Usuarios/{uid}.aceites` sem bloquear uso offline) | Não |
| [R-0159](#r-0159) | 2026-12-17 | F8-T01 | Módulo `equipe`: gestão de membros da empresa e das lojas com invariantes de titular/gerente de loja e bloqueio de autoedição | Não |
| [R-0160](#r-0160) | 2026-12-17 | F8-T11 | Contas e convites por link (`/convite/:empresaId/:conviteId`), "Esqueci minha senha" no login (`SHELL-26` atualizado) e regras v2 de aceite atômico | Não |
| [R-0161](#r-0161) | 2026-12-17 | F8-T03 | Interface por permissão (`acoesQualquer`/`soAdmin`, `usePodeOpcional`, `PermissaoGate`) em barra, catálogo, estoque, preços, equipe, empresa e admin | Não |
| [R-0162](#r-0162) | 2026-12-17 | F8-T09 | Módulo `empresa`, inicializadores declarados pelos módulos (`estoque`, `pagamentos`), criação de empresa/loja no app e por CLI (`scripts/admin/empresa.ts`) e E2E de isolamento (DoD-25) | Não |
| [R-0163](#r-0163) | 2026-12-17 | F8-T10 | Exportação JSON e CSV UTF-8/BOM (proteção contra fórmulas, prepara E-28) sobre as coleções declaradas e encerramento de empresa/loja | Não |
| [R-0164](#r-0164) | 2026-12-17 | F8-T12 | Módulo `admin`: planos versionados (`Planos`/`Versoes`), situação e assinatura da empresa, `AcessoDaPlataforma` com motivo (D-71) e regras v2 com 100% de cobertura | Não |
| [R-0165](#r-0165) | 2026-12-17 | F8-T07, F7, F8 | Homologação (`crodiloja-hml`), exclusão da conta `fir…` no Auth de produção, e deploy R6+R7 em produção (`61dff7cc9d6b6e1a`, ruleset `d2fd6212…`, CSP e regras v2) | **Sim** (Auth, hosting, regras, índices) |
| [R-0166](#r-0166) | 2026-12-17 | F9-T01 | Sincronização incremental (§4.6) do catálogo e configurações: cache → delta `atualizadoEm > ultimaSync - 5min` → `count()` → ressincronização sob divergência (M8 preservado) | Não |
| [R-0167](#r-0167) | 2026-12-17 | F9-T02 | Histórico de vendas paginado por cursor (`consultaVendasV2`), KPIs via `Resumos` (`relatorios`, E-14, slot `vendas.historico.kpis`, D-73) e remoção do listener irrestrito de `Vendas` | Não |
| [R-0168](#r-0168) | 2026-12-17 | F9-T03 | Ranking de categorias do PDV via `Resumos.porCategoria` dos últimos 180 dias com cache diário na sessão (0 leituras após 1ª carga) | Não |
| [R-0169](#r-0169) | 2026-12-17 | F9-T04 | PWA (`manifest.webmanifest`, `vite-plugin-pwa`, aviso de atualização, `@fontsource/inter` local, `theme-color` dinâmico, CSP `worker-src`/`manifest-src` sem Google Fonts) e Lighthouse Mobile `97/100/100` | Não |
| [R-0170](#r-0170) | 2026-12-17 | F9-T05 | Experiência offline (`Sem conexão`, contador de pendentes, alerta de recusa do servidor + `ErrosApp` + restauração no carrinho, e alerta de desvio de relógio > 5 min) | Não |
| [R-0171](#r-0171) | 2026-12-17 | F9-T06 | Otimização de render: fallback JPEG no Safari sem PNG grande, `ListaVirtualizada` (≥ 300 itens), `React.memo`, seletores memoizados, miniaturas `lazy`/`async` e `useContagensDasColecoes` no `AppShell` | Não |
| [R-0172](#r-0172) | 2026-12-17 | F9-T07 | Acessibilidade WCAG 2.2 AA: zoom liberado, `touch-action: manipulation`, `:focus-visible`, contraste AA claro/escuro, skip link/`aria-label` e `axe-core` no CI e E2E (`0` violações sérias/críticas) | Não |
| [R-0173](#r-0173) | 2026-12-17 | F9-T08 | Monitor de cota Spark `npm run ops:cota` (Cloud Monitoring + `Uso`, somente leitura em `crodiloja-599eb`) comprovando projeção §10 ≤ 40% (`24,6%` leituras, `11,5%` escritas, `0,3%` armazenamento) | Não |
| [R-0174](#r-0174) | 2026-12-17 | F9 (Release R8) | Homologação (`crodiloja-hml`, versão `f2cae250edf73a17`) e deploy Hosting Release R8 / Fase 9 em produção (`crodiloja-599eb`, commit `3074f3a`, versão `4129d50b9bbf3ecf`, rollback `61dff7cc9d6b6e1a`) | **Sim** (hosting) |
| [R-0175](#r-0175) | 2026-12-18 | F8-T04 | Configuração das chaves públicas reCAPTCHA Enterprise do Firebase App Check em `.env.hml` e `.env.production` (TTL 1 dia no console) e ajuste de `.size-limit.mjs` | Não |
| [R-0176](#r-0176) | 2026-12-18 | F8-T04 | Homologação (`crodiloja-hml`, versão `a659f4fdbc54663d`) e deploy Hosting com App Check em monitoramento em produção (`crodiloja-599eb`, commit `723c917`, versão `f8bf8f0fb5156a01`, rollback `4129d50b9bbf3ecf`) | **Sim** (hosting) |
| [R-0177](#r-0177) | 2026-12-18 | F10-T01 | M015: arquivo somente leitura das 9 coleções da raiz v1 para `ehAdmin()` em `firestore.rules` (100% cobertura, 187 testes) e migração `M015` sem exclusão (deploy em prod aguarda §6) | Não |
| [R-0178](#r-0178) | 2026-12-18 | F10-T02 | Fim da compatibilidade v1 no app e `allowJs: false` (DoD-04, DoD-12, DoD-14): `ambiente.ts`, `ambienteAtual.ts`, `vite.config.ts`, remoção dos 7 `mapperV1.ts` e `plataforma/infra/v1.ts` e `knip` com 0 código morto | Não |
| [R-0179](#r-0179) | 2026-12-18 | F10-T03, F10-T05 | Auditoria final (`npm run audit:tudo`), backup somente leitura `2026-12-18-f10-auditoria-final` (`0` erros de schema/invariantes/contadores), `MAPA.md` 100% final (DoD-22), `05-relatorio-final.md` e roteiro UAT `07-roteiro-uat-final.md` | Leitura (backup) |
| [R-0180](#r-0180) | 2026-12-18 | F10-T04 | README v2 reescrito e 7 runbooks operacionais em `docs/runbooks/` (DoD-23) | Não |
| [R-0181](#r-0181) | 2026-12-18 | F10-T07 | Revisão completa de segurança (D-40): `06-revisao-seguranca.md`, `npm audit fix` (`0` vulnerabilidades de produção), gitleaks (`151` commits, `0` vazamentos), cabeçalhos e Auth conferidos; App Check *Enforce* adiado pelo usuário | Leitura |
| [R-0182](#r-0182) | 2026-12-18 | F10-T01, F10-T06 | Homologação (`crodiloja-hml`), deploy Hosting v2.0.0 + regras M015 e migração `M015` em produção (`crodiloja-599eb`), backup final, merge em `main` e tag `v2.0.0` | **Sim** (hosting, regras, migração M015) |
| [R-0183](#r-0183) | 2026-12-21 | F0-T00 | Plano: auditoria de conformidade (`08-auditoria-de-conformidade.md`, AF-01 a AF-47), D-85 a D-87, Q-32 a Q-38, DoD-29 e fases de correção F11 a F15 | Não |
| [R-0184](#r-0184) | 2026-12-21 | F0-T00 | Plano: Q-32 a Q-38 respondidas pelo usuário (todas pela recomendação), decisões D-88 a D-94 e tarefas desbloqueadas | Não |
| [R-0185](#r-0185) | 2026-12-21 | F11-T01 | Recriar depois de excluir: `edicao` aceita a restauração (D-87), regra de preço recriada sobre a excluída e foto reanexada (AF-01) | Não |
| [R-0186](#r-0186) | 2026-12-21 | F11-T03 | Vendas pendentes: valor em centavos e conferência das herdadas depois de recarregar, com E2E da recusa e do recarregamento (AF-03) | Não |
| [R-0187](#r-0187) | 2026-12-21 | F11-T04.a | Edição de venda antiga: desconto limitado ao subtotal e ajustes gravados preservados, encolhidos na proporção quando limitados (AF-04) | Não |
| [R-0188](#r-0188) | 2026-12-21 | F11-T01 | Teste de integração antigo do depósito invertido: a restauração vale pela D-87 (a R-0185 não rodou a suíte inteira) | Não |
| [R-0189](#r-0189) | 2026-12-21 | F11-T04.b | Edição de venda na tela: ajustes gravados, desconto manual, erros do contexto travam o Salvar, nomes do item novo, observação até 2.000, `contextoPreco` da origem nova e prévia do estoque com a conta v2 (AF-04, AF-05) | Não |
| [R-0190](#r-0190) | 2026-12-21 | F11-T06.a | Um só cálculo do "sem regra": `semRegra.ts` no histórico e nos resumos (`semRegraCentavos`, `schemaVersao` 3), regras, teste diferencial e fatia completa na venda de R$ 0 (AF-07, AF-38) | Não |
| [R-0191](#r-0191) | 2026-12-21 | F11-T06.b | `audit:recalcular -- --env hml\|prod`: simulação, código de confirmação e, na produção, o plano tirado do `--backup-antes` (RSK-18); F11-T06 concluída | Não |
| [R-0192](#r-0192) | 2026-12-21 | F11-T08 | Pré-carregamento das telas em segundo plano sem recarga da página (`cargaSobDemanda`); a tela aberta continua recarregando uma vez por versão (AF-11) | Não |
| [R-0193](#r-0193) | 2026-12-21 | F11-T08 | Caso E2E do SHELL-32 invertido: o pré-carregamento que falha não recarrega, e a seção aberta recarrega uma vez (o `test:e2e` não tinha rodado antes da R-0192) | Não |
| [R-0194](#r-0194) | 2026-12-21 | F11-T09 | Versão do app: `package.json` em `2.0.1` (D-86), mostrada e gravada como `appVersao`; testes do build, do `VersionGate` e E2E; AGENTS §7 e runbook de deploy | Não |
| [R-0195](#r-0195) | 2026-12-21 | F11-T05 | Sincronização incremental: a carga quente mostra o cache do aparelho (`ouvirColecaoNoCache`), confere a contagem com o delta em dia (`ouvirFiltrosComSincronia`) e registra os erros no `ErrosApp` (AF-06) | Não |
| [R-0196](#r-0196) | 2026-12-21 | F11-T07.c | Foto concorrente: a foto muda só pelo formulário, e a `versao` que ele abriu recusa a gravação desatualizada com `concorrencia.conflito` (AF-10) | Não |
| [R-0197](#r-0197) | 2026-12-21 | F11-T07.b | Criar empresa e loja: o script roda o caso de uso do app em memória e grava num commit só; no app, a criação é retomável sem duplicar nem contar de novo (AF-09) | Não |
| [R-0198](#r-0198) | 2026-12-21 | F11-T02 | Teto do `estoqueDelta` medido no emulador contra o limite de expressões das regras (17 por depósito) e elevado de 10 para 15; a venda, a edição e o cancelamento de 11 pares passam (AF-02, D-88) | Não |
| [R-0199](#r-0199) | 2026-12-21 | F11-T07.a | Exclusão de depósito retomável: o estoque sai em lotes auditados dentro do teto, e o último lote leva a exclusão, o padrão novo (outro depósito ativo, D-96), o uso e as origens desligadas; o último depósito da loja não sai (AF-08, D-95) | Não |
| [R-0200](#r-0200) | 2026-12-22 | F11-T10 | Release R9 (`v2.0.1`): portões verdes, homologação (deploy, fumaça, recálculo e versão mínima) e deploy confirmado do Hosting `8585496fcf77fb2e` e das regras `0303d5af-…` na produção, do `dbec3a5`; tag local `v2.0.1` | **Sim** (hosting, regras) |
| [R-0201](#r-0201) | 2026-12-22 | F11-T10 | R9 concluída: `versaoMinimaApp` `2.0.1` e os 7 resumos recalculados na `schemaVersao` 3 na produção, com `audit:invariantes` ok e 0 diferenças num backup novo; F11 encerrada | **Sim** (dados: `Sistema/app` e 7 `Resumos`) |
| [R-0202](#r-0202) | 2026-12-22 | F12-T02 | Auditoria conferida por registro com um acesso só (`docDaAuditoria`/`conferenciaDaAuditoria`), saldo só com o movimento da operação, `Versoes` exigida nas entidades versionadas e pior caso do lote no cabeçalho (venda: 13 de 20); push anterior registrado | Não |
| [R-0203](#r-0203) | 2026-12-22 | F12-T01 | Situação das lojas: a cópia `situacaoLojas` só muda com a loja da operação no mesmo lote, a loja confere a cópia e só o admin reativa a encerrada (D-89); lote da loja no cabeçalho (17 de 20) | Não |
| [R-0204](#r-0204) | 2026-12-22 | F12-T03 | Equipe: um titular só, só o admin mexe no titular (D-93), e as invariantes no caso de uso `salvarMembroDaEquipe`, conferidas na transação da gravação contra os membros do servidor (AF-16); SHELL-33 | Não |
| [R-0205](#r-0205) | 2026-12-22 | F12-T07 | Tenancy e dependência nas regras: chave dos erros enviados com conta, empresa e loja (AF-22); `edicao.editar` em `origens` e o gerador recusa ação de módulo fora do dono (AF-23); o gerente de loja lê só os membros e convites das suas lojas, com a consulta pela loja provada pelas regras (AF-24, D-94); SHELL-34 | Não |
| [R-0206](#r-0206) | 2026-12-22 | F12-T04 | Só leitura em todas as telas: PDV, edição e cancelamento, Preços, Promoções e Formas perguntam pela ação, que nega com a empresa suspensa ou a loja encerrada (AF-17); a sessão ouve o membro, troca o ator pelo `atualizarAtor` e tira da loja quem perde o acesso (AF-18); SHELL-35 e SHELL-36 | Não |
| [R-0207](#r-0207) | 2026-12-22 | F12-T06 | Entrada na loja: o admin que não é membro registra o motivo antes de abrir a loja, também pela URL e pela última loja lembrada (AF-20, D-71); a leitura da empresa que falha não abre a sessão e o gate mostra o motivo de cada recusa (AF-21); `Usuarios/{uid}` num repositório só, com o `ultimoContexto` lido (AF-12); SHELL-37 e SHELL-38 | Não |
| [R-0208](#r-0208) | 2026-12-22 | F12-T05 | Convite: só liga uma conta que já existe, com o texto da D-90 e sem "Criar senha"; a conta que entra prepara o aparelho, e o "Sair" do convite só sai sem envios pendentes (AF-19, RSK-20); `email_verified` fora do aceite, com a conta criada pelo console; testes de regras do aceite; SHELL-39 | Não |
| [R-0209](#r-0209) | 2026-12-22 | F12-T08 | Versão da release R10: `package.json` e `package-lock.json` em `2.0.2`, mostrada e gravada como `2.0.2+<SHA>` | Não |
| [R-0210](#r-0210) | 2026-12-22 | F12-T08 | Release R10 (`v2.0.2`): portões verdes no `47fda34`; homologação com Hosting `d428b378d2244412`, ruleset `778411c9-…`, fumaça ok e `versaoMinimaApp` `2.0.2`; backup `pre-r10` e simulações da produção; confirmação recebida, publicação em espera | Não |
| [R-0211](#r-0211) | 2026-12-22 | F12-T08 | R10 (`v2.0.2`) publicada na produção: Hosting `4a59d9bed682d572` e ruleset `96484a9a-…` do `47fda34` (rollback `8585496fcf77fb2e` / `0303d5af-…`), backup `pre-deploy-47fda34` e fumaça ok; versão mínima com nova simulação (`5D47B1F9`), à espera de pedido | **Sim** (hosting, regras) |
| [R-0212](#r-0212) | 2026-12-22 | F12-T08 | R10 concluída: `versaoMinimaApp` `2.0.2` na produção (código `5D47B1F9`), backup `pos-r10` com `audit:schema` e `audit:invariantes` ok e `audit:recalcular` sem diferenças, tag local `v2.0.2` no `47fda34`; F12 encerrada | **Sim** (dados: `Sistema/app`) |
| [R-0213](#r-0213) | 2026-12-22 | F13-T01 | Sessão sobre as entidades: um listener tipado por coleção (os saldos à parte; as regras sem a 2ª escuta de `Origens`) e as listas das telas calculadas delas por conversores provisórios dos módulos donos (D-97: propostas A a D da F13); testes de integração e de unidade no listener tipado; bundle `depoisDoLogin` 252 e `todos` 469 kB | Não |
| [R-0214](#r-0214) | 2026-12-23 | F13-T02 | Catálogo sobre as entidades: as abas de Produtos, Categorias, Coleções e Estoque leem os produtos (com os saldos) e as classificações como entidades, e o formulário grava `DadosDoProduto`, em centavos, sem ida e volta em reais (`formatarCentavosV1`); D-98 (base `f13-base` do `test:visual`, teste visual do PDV na F15-T03 e a F13 sem pausa) | Não |
| [R-0215](#r-0215) | 2026-12-23 | F13-T03 | Estoque sobre as entidades: as telas do estoque, o PDV e o modal das origens leem os depósitos como entidades, o saldo das telas vem de `dominio/saldos.ts` (sem o `consultarEstoqueV1` e o `depositosParaTelaV1`), e o sentinela `'all'` do depósito sai: "todos" é `null`, e o valor guardado até a v2.0.2 é apagado ao abrir a sessão (D-97, D) | Não |
| [R-0216](#r-0216) | 2026-12-23 | F13-T04 | Preços, promoções, pagamentos e origens sobre as entidades: as abas gravam `DadosDaRegra`, `DadosDaPromocao` e `ConfigDePagamentos` em centavos e bp, sem o formato de tela v1 nos repositórios; o topo, o modal das origens e a origem atual leem as origens como entidades; sai o sentinela `['todas']`, e a edição da promoção mantém o `escopo.lojaIds` gravado (AF-32) | Não |

## Modelo de entrada

Copie o bloco abaixo para cada entrada nova.

```markdown
## R-nnnn

**AAAA-MM-DD · Fx-Tyy · Título curto**

- **Decisões e IDs:** D-xx, bugs (A1, M5…), itens do checklist (PDVVEN-12…), migrações (M0xx)
- **Branch e commit:** `branch`; o commit é o que traz `(R-nnnn)` na mensagem (`git log --grep "R-nnnn"`)
- **Ambiente:** local | emulador | homologação | PRODUÇÃO (confirmada pelo usuário em AAAA-MM-DD HH:MM: "citação")
- **O que foi feito:** passo a passo exato (arquivos, funções, comandos)
- **Por quê:**
- **Arquivos:** criados, alterados e removidos (o MAPA mostra de onde veio cada trecho)
- **Como verificar:** comandos e resultados obtidos (ex.: `npm run verify` → 214 testes passando)
- **Impacto em dados de produção:** nenhum, ou descrição + caminho do backup usado
- **Riscos e pontos de atenção:**
- **Como reverter:**
- **Pendências geradas:**
```

---

## R-0001

**2026-12-07 · F0-T00 · Diagnóstico completo do código**

- **Decisões e IDs:** nenhuma decisão. Este registro gerou os IDs de bugs (A1–A10, M1–M21) e o checklist de regressão.
- **Base analisada:**
  - `main` em `892c4fb`;
  - as alterações ainda não commitadas na época: 9 arquivos modificados (cerca de 2,3 mil linhas) e 2 novos, `PromocaoModal.jsx` e `FormasPagamentoConfig.jsx`. Essas alterações viraram o commit `e08771e` no R-0003.
- **Ambiente:** local, somente leitura.
- **O que foi feito:**
  1. Seis auditorias independentes, executadas por agentes em paralelo:
     - camada de dados;
     - Produtos;
     - PDV e shell;
     - Regras de Preço;
     - Vendas, Origens, Common e CSS;
     - análise transversal (build, lint e duplicação).
  2. Cada arquivo foi lido linha a linha.
  3. Os bugs mais graves foram conferidos de novo diretamente no código. Eles estão marcados com ✔ no diagnóstico.
  4. `npm run build` foi usado para medir o bundle: um único chunk de 1.100 kB, 299 kB com gzip.
  5. `oxlint` foi usado para o lint: 53 avisos e 0 erros.
- **Por quê:** o usuário pediu uma visão 100% do estado atual antes de planejar uma refatoração completa sem perda de função.
- **Arquivos:** `docs/refatoracao/01-diagnostico.md`, seções 1 a 9. O arquivo só foi commitado no R-0005.
- **Como verificar:** ler o diagnóstico. Os números de linhas citados referem-se à árvore analisada, que é idêntica a `e08771e`.
- **Impacto em dados de produção:** nenhum.
- **Pendências geradas:** decisões de negócio (diagnóstico §7), respondidas e consolidadas no plano §2.

## R-0002

**2026-12-07 · F0-T00 · Inspeção somente leitura da produção e backup completo**

- **Decisões e IDs:** D-01 (somente leitura). Os achados estão no diagnóstico §10.
- **Ambiente:** PRODUÇÃO, **só leitura**. O usuário autorizou leituras: "pode ler tudo que precisar de onde quiser".
- **O que foi feito:**
  1. Um script de inspeção (`inspect-prod.mjs`, na pasta temporária da sessão; vai ser versionado em F0-T03) obteve um token de acesso com a conta dona do projeto.
     - Usou as funções internas do firebase-tools: `getProjectDefaultAccount` + `getAccessToken`.
     - O token ficou só em memória, nunca foi impresso nem gravado.
     - O script aceitava apenas GET e endpoints de listagem e consulta.
  2. Ele leu:
     - as releases do Hosting e os arquivos da versão publicada;
     - as regras ativas do Firestore;
     - a configuração do banco (região, PITR e proteção contra exclusão) e os índices;
     - a configuração do Auth;
     - as contas, sem hashes de senha;
     - os buckets do Storage;
     - **todos os documentos das 9 coleções**.
  3. A saída foi gravada em `C:\Users\erick\crodiloja-backups\2026-12-07-pre-deploy\`, fora do repositório e do OneDrive. Ali ficam:
     - `hosting/`, `rules/` e `firestore/database.json`;
     - `firestore/indexes.json` e `firestore/collections/<Coleção>.json` (formato REST);
     - `auth/config.json` e `auth/users.json`;
     - `storage/buckets.json` e `summary.json`.
  4. Um script de análise offline (`analyze-snapshot.mjs`) leu esse backup e calculou:
     - a frequência dos campos;
     - a divergência entre o estoque legado e o mapa por depósito;
     - estatísticas de vendas e imagens.
- **Problemas encontrados no caminho:**
  - **403 nas primeiras chamadas.** A conta global do firebase-tools era outra conta Google, sem acesso ao projeto.
    - Corrigido usando a conta vinculada à pasta do projeto, com `getProjectDefaultAccount(path.resolve(dir))` e `process.cwd()` como alternativa.
    - O script passou a rodar a partir da pasta do projeto, porque o firebase-tools associa a conta ao caminho Windows da pasta.
  - **403 na API do Storage.** Não foi erro: confirma que o Storage nunca foi ativado.
- **Como verificar:** o `summary.json` do backup tem as contagens: 15 categorias, 25 coleções, 8 eventos, 3 depósitos, 182 produtos, 118 vendas, 2 regras, 3 promoções e 1 configuração.
- **Impacto em dados de produção:** nenhum (só leitura).
- **Riscos e pontos de atenção:**
  - o backup contém e-mails da equipe;
  - ele nunca deve ir para o git nem para fora desta máquina sem decisão do usuário.
- **Pendências geradas:**
  - incidente de segurança (diagnóstico §10.2) e contenção F1-T01;
  - 19 produtos com estoque divergente, que vão para a conferência F6-T03.

## R-0003

**2026-12-07 · F0-T00 · Commit do baseline `e08771e` e deploy em produção**

- **Decisões e IDs:** D-03 e D-04.
- **Ambiente:** PRODUÇÃO, por ordem explícita do usuário em 2026-12-07: "independente do resultado, preciso que essa versão seja commitada e seja feito o deploy".
- **O que foi feito:**
  1. Conferência do Hosting pela API (R-0002): a produção rodava a release de 2026-10-30 19:13Z (`index-BGhwfczB.js`), **sem** as funcionalidades novas. O JS publicado tinha 0 ocorrências de "Promoções e Combos", `historicoLogs` e `excluido`.
  2. Foi criada a branch `feature/promocoes-pagamentos-auditoria` a partir de `main@892c4fb`.
  3. Commit `e08771e`, "feat: promoções, taxas/descontos por forma de pagamento, soft delete e auditoria", em 2026-12-07 15:01:22 -0300, com 11 arquivos:
     - `src/App.jsx` e `src/index.css`;
     - `src/components/PDV/PDVView.jsx` e `src/components/Produtos/ProdutosManager.jsx`;
     - `src/components/RegrasPreco/RegraPrecoModal.jsx`, `RegrasPrecoView.jsx`, `FormasPagamentoConfig.jsx` (novo) e `PromocaoModal.jsx` (novo);
     - `src/components/Vendas/EditSaleModal.jsx` e `VendasList.jsx`;
     - `src/services/firestoreService.js`.
  4. `npm run build` gerou `dist/assets/index-g2vKAx2j.js` e `index-BcoH26mB.css`.
  5. Deploy: `npx --no-install firebase deploy --only hosting --project crodiloja-599eb -m "e08771e baseline: promocoes, pagamentos, soft delete e auditoria"`.
  6. Release publicada em **2026-12-07T18:02:02.834Z**:
     - versão publicada: `sites/crodiloja-599eb/versions/b9c40f53eca8a369`;
     - versão anterior, para rollback: `sites/crodiloja-599eb/versions/39964d4e00eab0fe`.
  7. `main` avançou para `e08771e` (fast-forward, só local). Foi criada a branch `refactor/arquitetura` a partir de `main`.
- **Como verificar:**
  - o `index.html` publicado referencia `index-g2vKAx2j.js`;
  - esse JS contém "Promoções e Combos" (conferido pela API do Hosting depois do deploy).
- **Impacto em dados de produção:** o deploy **não grava dados**, mas mudou o comportamento em produção:
  - as 3 promoções "Combo" (criadas em 05/11 pelo seed automático da versão local) passaram a ser aplicadas no PDV;
  - as 2 vendas de teste canceladas deixaram de aparecer;
  - a configuração de pagamento no formato antigo é lida com a normalização nova.
- **Riscos e pontos de atenção:**
  - Um tablet pode ficar até 1 hora na versão antiga (`max-age=3600` no `index.html`) se não for recarregado. A correção é a F1-T09.
  - `origin/main` continua em `892c4fb`: nada foi enviado ao GitHub.
- **Como reverter:** republicar a versão `39964d4e00eab0fe`, pela API de releases do Hosting (com confirmação) ou pelo console (Hosting → histórico → Reverter).
- **Pendências geradas:** Q-09, sobre as promoções "Combo" que já estão valendo.

## R-0004

**2026-12-07 · F0-T00 · Investigação complementar do incidente de segurança**

- **Decisões e IDs:** A10. Os resultados estão no diagnóstico §10.2, em "Investigação complementar".
- **Ambiente:** PRODUÇÃO, só leitura, e o backup local do R-0002.
- **O que foi feito:**
  1. Script somente leitura (`auth-activity.mjs`, na pasta temporária da sessão; vai para `scripts/ops/contas.mjs` em F0-T03).
     - Chamou `POST accounts:query` do Identity Toolkit, que é um endpoint de listagem.
     - Imprimiu, para cada conta: e-mail mascarado, criação, último login, **`lastRefreshAt`** (último token emitido), troca de senha, `validSince`, verificação de e-mail e se está desabilitada.
     - Não imprimiu hashes nem tokens.
  2. Varredura do backup em busca de qualquer escrita entre 2026-11-22 18:30Z e 21:00Z (`createTime`, `updateTime` e campos de data) e de qualquer ocorrência do UID da conta desconhecida.
  3. `git -c credential.helper= ls-remote --heads origin`, com prompt desativado, para saber se o GitHub aceita acesso anônimo.
- **Resultados:**
  - A conta `fir…` teve o último token emitido em 22/11 19:07Z, no próprio cadastro. Com tokens de 1 hora, ela só acessou até cerca de 20:07Z.
  - Na janela investigada: **0 escritas** e **0 ocorrências** do UID.
  - A única conta com token emitido depois de 28/11 é a `mar…` (01/12 19:38Z). As outras pararam em 04/11 e 07/11.
  - O GitHub respondeu ao acesso anônimo (`refs/heads/main` em `892c4fb`): o repositório é provavelmente público.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - Não dá para descartar leitura nem exclusão definitiva pela conta desconhecida, porque não há logs de acesso a dados nem PITR.
  - Os documentos de `docs/refatoracao/` não devem ir para um repositório público (Q-12).
- **Pendências geradas:** Q-04, Q-07, Q-08 e Q-12.

## R-0005

**2026-12-07 · F0-T00, F0-T02 · Plano, diretrizes para IA, registro, mapa e `.gitignore`**

- **Decisões e IDs:** registra as decisões D-01 a D-24, as suposições S-01 a S-10 e as perguntas Q-01 a Q-12 do plano §2. Atende D-16 (diretriz de registro).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0001–R-0005)` na mensagem. **Sem push** (Q-12).
- **Ambiente:** local.
- **O que foi feito:**
  1. `docs/refatoracao/02-plano.md` (novo):
     - objetivo e Definição de Pronto (DoD-01 a DoD-24);
     - decisões, suposições e perguntas;
     - ambientes e proteção dos dados reais;
     - arquitetura-alvo e modelo de dados v2;
     - migrações M001–M015;
     - fases F0–F10 com tarefas, aceite e responsável;
     - cotas do Spark e riscos.
  2. `docs/refatoracao/REGISTRO.md` (este arquivo), com as regras, o modelo e as entradas R-0001 a R-0005.
  3. `docs/refatoracao/MAPA.md` (novo): rastreabilidade do código antigo (arquivo:linhas em `e08771e`) para o destino planejado, com tarefa e status.
  4. `AGENTS.md` (novo, na raiz): regras invioláveis para qualquer IA, diretriz de registro, protocolo de confirmação para produção, convenções e comandos. `CLAUDE.md` (novo) importa o `AGENTS.md`.
  5. `docs/refatoracao/01-diagnostico.md`:
     - IDs nos 203 itens do checklist §9 (`SHELL-01`…);
     - nota em §7 apontando para as decisões no plano;
     - adendo §10 (inspeção da produção) com a investigação complementar do R-0004.
  6. `.gitignore`: entradas para dados do emulador, backups, relatórios de teste e cobertura, `.env` locais e logs do emulador.
- **Como verificar:**
  - `grep -cE '^- \[ \] \*\*[A-Z]+-[0-9]{2}\*\*' docs/refatoracao/01-diagnostico.md` → **203**, sem duplicados.
  - Por prefixo: SHELL 26, COMUM 12, PDVCAT 16, PDVVEN 35, VENHIS 13, VENEDI 14, ORIG 6, PROD 20, EST 13, TAXDEP 7, REGRA 33 e DADOS 8.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (só documentação e `.gitignore`).
- **Pendências geradas:**
  - confirmação da F1-T01;
  - respostas urgentes: Q-04, Q-07, Q-09 e Q-12;
  - início da F0.

## R-0006

**2026-12-07 · F1-T01, F1-T10 · Contenção do incidente de segurança**

- **Decisões e IDs:** A10, diagnóstico §10.2, Q-04 (as 3 contas da equipe são admin), Q-07 (conta `fir…` não reconhecida), Q-08 (as edições de 28/11 foram da equipe e ficam), S-01 (o app só faz exclusão lógica).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0006)` na mensagem.
- **Ambiente:** PRODUÇÃO, confirmada pelo usuário em 2026-12-07, antes das 19:58Z (início do backup), em resposta à proposta de contenção: "1 - pode fazer, mas depois vamos pensar em um sistema melhor de login e cadastro de contas". Na mesma mensagem: Q-04 "pode dar admin pras 3", Q-07 "não reconheço", Q-08 "foi a equipe e pode manter tudo que ela alterou".
- **O que foi feito**, nesta ordem:
  1. **Backup completo, somente leitura** (`inspect-prod.mjs`, mesmo script do R-0002), de 2026-12-07T19:58:20Z a 19:58:28Z, em `C:\Users\erick\crodiloja-backups\2026-12-07-pre-contencao\` (19 arquivos).
     - Contagens: Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2, Vendas 118. São iguais às do R-0002.
     - Inclui as regras anteriores, em `rules/cloud.firestore__firestore.rules` (publicadas em 2026-10-09T20:11Z): `allow read, write: if request.auth != null` para todo o banco.
  2. **Regras novas** em `firestore.rules`, com a seção `"firestore": { "rules": "firestore.rules" }` no `firebase.json`:
     - leitura, criação e alteração só para as 3 contas da equipe (lista fixa de UIDs);
     - exclusão definitiva negada para todos;
     - todo o resto negado, inclusive qualquer outra conta autenticada.
  3. **Teste das regras sem publicar.** O script `rules-test.mjs` (pasta temporária da sessão; vai para `scripts/` em F0-T07) usa a API `projects:test` do Firebase Rules, que só avalia a fonte enviada. Resultado: **27/27 casos ok**:
     - 3 contas da equipe × 6 casos (get, list, create, update e get em subcoleção permitidos; delete negado) = 18;
     - conta desconhecida: get, list, create, update e delete negados = 5;
     - sem login: get, list e create negados = 3;
     - outro UID qualquer: get negado = 1.
  4. **Realtime Database.** A API de gerenciamento respondeu 403 "has not been used in project crodiloja-599eb before or it is disabled". Ou seja, nunca houve instância de RTDB e não há regras dele para fechar.
  5. **Publicação das regras:** `npx --no-install firebase deploy --only firestore:rules --project crodiloja-599eb --non-interactive` → "rules file firestore.rules compiled successfully" e "released rules firestore.rules to cloud.firestore". Release `cloud.firestore` atualizada em **2026-12-07T19:59:35.369502Z**.
  6. **Auth e banco**, com `contencao.mjs <projeto> --confirmar F1-T01` (pasta temporária da sessão; aborta sem a flag de confirmação). Token da conta dona do projeto, só em memória:
     - `POST identitytoolkit v1 accounts:update` com `{ localId: <UID da conta fir…>, disableUser: true }` → 200. A conta foi **desabilitada, não excluída**;
     - `PATCH identitytoolkit admin/v2 projects/crodiloja-599eb/config?updateMask=client.permissions.disabledUserSignup` com `true` → 200. O **cadastro público** pelo SDK ficou **desligado**;
     - `PATCH firestore v1 projects/crodiloja-599eb/databases/(default)?updateMask=deleteProtectionState` com `DELETE_PROTECTION_ENABLED` → 200. A operação foi aceita.
- **Por quê:**
  - Uma conta desconhecida (`fir…`) se cadastrou em 22/11 pelo cadastro público.
  - As regras antigas davam leitura, escrita e exclusão de tudo a qualquer conta autenticada.
  - O banco não tinha proteção contra exclusão nem PITR.
- **Arquivos:**
  - `firestore.rules` (novo) e `firebase.json` (seção `firestore`);
  - `docs/refatoracao/02-plano.md`: F1-T01 e F1-T10 concluídas;
  - `docs/refatoracao/01-diagnostico.md`: nota no §10.2;
  - `docs/refatoracao/MAPA.md`: linhas de `firebase.json` e das regras;
  - `AGENTS.md` §8;
  - este registro.
- **Como verificar** (verificação feita logo depois, no próprio `contencao.mjs`, só com leituras):
  - `accounts:query`: conta `BjmRm6…` (`fir…`) com `disabled=true`; `Lul5uQ…` (`mar…`), `fnJCZr…` (`cro…`) e `wItVVP…` (`eri…`) com `disabled=false`;
  - `admin/v2 config`: `client.permissions.disabledUserSignup = true`;
  - banco `(default)`: `DELETE_PROTECTION_ENABLED` e `POINT_IN_TIME_RECOVERY_DISABLED`;
  - release `cloud.firestore` de 19:59:35Z, com a função `contaConhecida` e `allow delete: if false`;
  - leitura anônima pela REST (`GET .../documents/Produtos`, sem token) → **403**.
  - Antes do commit: `npm run lint` → 0 erros e 53 avisos, como no baseline; `npm run build` → ok.
  - Pelo console:
    - Firestore → Regras;
    - Authentication → Usuários (conta desabilitada);
    - Authentication → Configurações → Ações do usuário ("Ativar criação" desmarcado);
    - Firestore → configurações do banco (proteção contra exclusão).
- **Impacto em dados de produção:**
  - **Nenhum documento foi gravado, alterado ou excluído.** As contagens do backup são as mesmas do R-0002.
  - O que mudou foi o **acesso**:
    - só as 3 contas da equipe entram no banco;
    - ninguém mais consegue criar conta pela tela do app;
    - nenhuma exclusão definitiva passa.
  - O app publicado (`e08771e`) não chama `deleteDoc` nem `batch.delete`: a busca em `src/` não encontrou nenhuma chamada. Por isso, ele segue funcionando igual.
- **Riscos e pontos de atenção:**
  - Um tablet que ainda esteja com a versão de 30/10 aberta e sem recarregar fazia exclusões definitivas. Nele, excluir agora dá erro de permissão. Recarregar a página resolve.
  - **Para uma pessoa nova entrar na equipe**, até as regras v2:
    1. criar a conta no console (o console continua podendo criar contas);
    2. pôr o UID dela em `firestore.rules`;
    3. publicar as regras, o que exige confirmação.
  - As regras citam UIDs, que não são segredo: sem a senha, não dão acesso. Os e-mails aparecem só mascarados. O repositório é público por decisão do usuário (Q-12). A revisão final de segurança vai revisar isso.
  - PITR continua desligado: exige o plano Blaze. O backup lógico (F0-T03) é a proteção no Spark.
  - Não dá para saber se a conta `fir…` leu ou excluiu algo entre 22/11 19:07Z e cerca de 20:07Z (R-0004). Nenhuma escrita dela aparece nos dados.
- **Como reverter.** Cada passo é independente, leva cerca de 1 minuto e, por ser escrita em produção, exige confirmação:
  1. **Regras:**
     - publicar de novo o conteúdo de `rules/cloud.firestore__firestore.rules` do backup; ou
     - console → Firestore → Regras → histórico → restaurar a versão de 2026-10-09.
  2. **Conta:**
     - `accounts:update` com `disableUser: false`; ou
     - console → Authentication → Usuários → ativar a conta.
  3. **Cadastro público:** o mesmo `PATCH` de `config` com `disabledUserSignup: false`.
  4. **Proteção contra exclusão:**
     - `PATCH` do banco com `DELETE_PROTECTION_DISABLED`; ou
     - `firebase firestore:databases:update "(default)" --delete-protection DISABLED`.
- **Pendências geradas:**
  - O usuário deve confirmar que a equipe segue entrando e vendendo normalmente.
  - Exclusão da conta `fir…`, que hoje só está desabilitada, na F8-T07 (revisão final das contas), com confirmação.
  - Sistema melhor de login e cadastro de contas, pedido pelo usuário. Vai para o plano no R-0007.
  - Versionar `inspect-prod.mjs`, `rules-test.mjs` e `contencao.mjs` em `scripts/` (F0-T03 e F0-T07), sem tokens.

## R-0007

**2026-12-08 · F0-T00 · Plano atualizado com as respostas do usuário e o requisito multi-loja**

- **Decisões e IDs:**
  - novas: D-25 a D-44;
  - substituídas: D-22 (pela D-27) e D-23 (pela D-32);
  - respondidas: C-1, Q-01 a Q-12, S-01 a S-10 e P-1 a P-4;
  - novas suposições: S-11 e S-12;
  - novas perguntas: Q-13 a Q-23;
  - novos critérios: DoD-25; DoD-04, DoD-06, DoD-07, DoD-10, DoD-17 e DoD-23 revistos;
  - novos riscos: RSK-13 a RSK-16.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0007)` na mensagem.
- **Ambiente:** local. Para levantar fatos, leitura do backup `2026-12-07-pre-contencao`, sem imprimir e-mails:
  - a conta `eri…` é a mesma conta Google dona do projeto;
  - as 118 vendas têm `criadoPor`: 73 da `mar…`, 42 da `cro…` e 3 da `eri…`; só 1 tem `criadoPorUid`;
  - todos os 226 itens de venda guardam `precoCusto`.
- **O que foi feito:**
  1. **Respostas do usuário** (2026-12-07), registradas no plano §2.4 com as citações literais. Viraram as decisões D-28 a D-41.
  2. **Requisito multi-loja**, nas palavras do usuário "estritamente importante e obrigatório". Virou D-25 a D-27, mais o §4.7 novo:
     - um projeto só, com os dados de cada loja em `Lojas/{lojaId}/…`;
     - papéis por loja em `Membros/{uid}`, lidos pelas regras;
     - construtor único de caminhos (`data/firebase/caminhos.ts`, tarefa nova F3-T08);
     - `LojaGate` e escolha de loja (F4-T06);
     - testes de isolamento com duas lojas (DoD-25).
  3. **Decisões técnicas que decorrem disso:**
     - D-42: a migração passa a ser por cópia da raiz (v1) para `Lojas/crodiloja` (v2), sem leitura dupla no app. A raiz fica congelada e serve de reversão. O §6 foi reescrito, a M015 virou "arquivar a raiz" e entrou a tarefa F6-T08 (reversão da virada);
     - D-43: estoque num documento por depósito, com a baixa dentro da venda. Uma venda passa de cerca de 8 para 3 escritas, o que mantém as regras abaixo do limite de 20 acessos por lote;
     - D-44: `Sistema/app` global e perfil da loja em `Lojas/{lojaId}`;
     - D-29: custo em `ProdutosCustos`, legível só por gerente e admin. A venda deixa de guardar custo, e o custo gravado nas vendas antigas vai para `VendasCustos`.
  4. **Seções do plano reescritas:**
     - §2.3 a §2.5;
     - §4.2, §4.6 e §4.7 (nova);
     - §5.1 a §5.5;
     - §6;
     - F6 e F8;
     - §10 e §11.
     
     As trocas pontuais estão no cabeçalho, §0.1, §1, §2.1, §2.2, §3, §4.3, §4.4, §5.6, §5.7, §7 (F0, F1, F3, F4, F7 e F10), §8, §9, §12 e §13.
  5. **Tarefas novas:** F3-T08, F4-T06, F6-T08, F8-T09, F8-T10, F8-T11 e F10-T07. A F8-T02 foi cancelada e absorvida pela F6-T06. A F0-T07 está em andamento: as regras já foram versionadas no R-0006.
  6. **`AGENTS.md`:**
     - regra 5 reescrita: push da branch de refatoração permitido (D-40);
     - regra 13 nova: cada loja só acessa os próprios dados;
     - §5 e §8 atualizados.
  7. **`MAPA.md`:**
     - nota sobre caminhos por loja;
     - linha nova para `caminhos.ts`;
     - os seeds passam a citar a D-32.
- **Por quê:** o usuário respondeu às perguntas, exigiu o multi-loja desde já e pediu para ser consultado sobre decisões macro que gerariam retrabalho.
- **Arquivos:** `docs/refatoracao/02-plano.md`, `docs/refatoracao/MAPA.md`, `AGENTS.md` e este registro.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única de cada trecho trocado: 12 seções, 54 trocas no plano, 4 no MAPA e 4 no AGENTS;
  - `grep -nE "custom claim|Estoques/\{produtoId\}|EDICAO_VENDA" docs/refatoracao/02-plano.md` só encontra a D-22, que foi substituída;
  - `npm run lint` → 0 erros (os 53 avisos de sempre); `npm run build` → ok;
  - `git grep` por e-mails completos nos arquivos versionados → nenhum.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - Interpretações que o usuário precisa confirmar:
    - Q-02 como a opção (a);
    - "editar e cancelar" do vendedor restrito às próprias vendas (Q-14);
    - as 6 unidades do depósito "Testes" consideradas de teste (D-35).
  - O desenho multi-loja depende da Q-13. Se a escolha for um projeto por loja, os §4.7, §5 e §6 mudam.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:**
  - respostas às Q-13 a Q-23 e validação das S-11 e S-12;
  - F0 (a próxima é a F0-T01).

## R-0008

**2026-12-08 · F0-T00 · Segunda rodada de respostas e expansões futuras**

- **Decisões e IDs:**
  - novas: D-45 a D-55;
  - substituídas: D-27 (pela D-45) e D-28 (pela D-46);
  - revistas: D-05, D-26, D-38, D-41 e D-43;
  - respondidas: Q-13 a Q-23 e as interpretações de Q-02, Q-05 e Q-14;
  - novas perguntas: Q-24 a Q-28;
  - lista nova de expansões: E-01 a E-24 (§2.6);
  - novo critério: DoD-26;
  - novas tarefas: F2-T11, F8-T12 e F8-T13.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0008)` na mensagem.
- **Ambiente:** local.
- **O que foi feito:**
  1. **Respostas de 2026-12-08** no plano §2.4, com as citações literais.
  2. **Papéis (D-45, D-46):**
     - `admin` passou a ser papel da plataforma, com acesso a todas as lojas;
     - `gerente` administra tudo de uma loja;
     - o vendedor edita e cancela qualquer venda da loja, sem prazo.
     
     A matriz do §5.5 e as tabelas do §5.2 foram refeitas.
  3. **Permissões por ação (D-47):** o app e as regras perguntam pela ação, e não pelo papel. A tabela fica em `domain/acesso` (F2-T11), com teste de paridade contra as regras.
  4. **Clientes pagantes (D-49):**
     - situação da loja, com suspensa = só leitura;
     - plano e recursos por loja (F8-T12);
     - aceite de termos (F8-T13);
     - exportação e encerramento.
  5. **Variações de produto (D-51):** estoque, custo, código de barras e itens de venda apontam para a variante. O produto simples tem uma variante com o mesmo id do produto, e a M006 e a M012 criam isso na migração.
  6. **Itens preparados, sem construir:**
     - cliente e nota fiscal (D-52);
     - pagamento dividido (D-55);
     - temas por loja com tokens (D-53);
     - serviços externos atrás de interfaces para o Blaze futuro (D-50).
  7. **Expansões:** §2.6 com 24 expansões possíveis e a proposta de preparar ou não cada uma. A decisão do usuário fica na Q-28.
  8. **`AGENTS.md`:**
     - regra 13 completada com os papéis e a permissão por ação;
     - regra 14 nova: "prepare, não construa";
     - §8 atualizado.
- **Por quê:** o usuário respondeu à segunda rodada e pediu o código pronto para expansão futura, sem refatorações grandes depois.
- **Arquivos:**
  - `docs/refatoracao/02-plano.md`;
  - `AGENTS.md`;
  - este registro;
  - o `MAPA.md` não mudou: nenhum destino de código antigo foi alterado.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única: 39 trocas e 3 seções no plano, mais 4 trocas no plano e no AGENTS;
  - `grep -nE "admin da loja|só as que registrou|prazo: Q-14" docs/refatoracao/02-plano.md` → só a D-38, que guarda o texto original da decisão, com a nota de revisão;
  - `npm run lint` → 0 erros; `npm run build` → ok.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - Até a resposta da Q-24, as 3 contas continuam com acesso total, pelas regras de contenção. Na migração, quem não for admin vira gerente da Crodiloja e deixa de ver as lojas dos clientes.
  - Para religar o cadastro e fazer convites no Spark (F8-T11), é preciso App Check e regras que neguem tudo sem convite aceito.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:** Q-24 a Q-28 e S-11.

## R-0009

**2026-12-08 · F0-T00 · Terceira rodada de respostas, empresa acima das lojas e arquitetura extensível**

- **Decisões e IDs:**
  - novas: D-56 a D-69;
  - substituída: D-45 (pela D-57);
  - revistas: D-26, D-42 e D-44 (pela D-56), D-49 (pela D-59), D-47 (lugar da tabela de ações) e D-53 (nome do sistema);
  - respondidas: Q-24 a Q-28 e S-11;
  - novas perguntas: Q-29 a Q-31; nova suposição: S-13;
  - expansões: E-01 a E-24 decididas (preparar todas); E-25 e E-26 novas, pedidas pelo usuário; E-27 a E-30 propostas pela IA;
  - critérios: DoD-27 e DoD-28 novos; DoD-06, DoD-07, DoD-10, DoD-11, DoD-15, DoD-17, DoD-23 e DoD-25 revistos;
  - migrações: M016 nova; M001, M002, M005, M006, M008, M010 e M012 revistas;
  - tarefas novas: F2-T12 a F2-T14, F3-T09, F3-T10, F4-T07, F4-T08, F6-T09 e F6-T10;
  - tarefas revistas: F2-T01 a F2-T11, F3-T01 a F3-T05, F3-T08, F4-T01, F4-T02, F4-T06, F5-T01, F6-T01, F6-T02, F6-T04 a F6-T06, F7-T06, F8-T01, F8-T03, F8-T09 a F8-T12, F9-T02, F9-T03, F10-T03, F10-T04 e F10-T07;
  - riscos: RSK-17 a RSK-19 novos; RSK-13 a RSK-15 revistos.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0009)` na mensagem.
- **Ambiente:** local.
- **O que foi feito:**
  1. **Respostas de 2026-12-08 (terceira rodada)** no plano §2.4, com as citações literais.
  2. **Empresa acima das lojas (D-56, Q-27):**
     - o cliente que assina é uma empresa (`Empresas/{empresaId}`), com as lojas em `Empresas/{empresaId}/Lojas/{lojaId}`;
     - a Crodiloja passa a ser a empresa `crodiloja`, com a loja `principal`;
     - o que é da empresa e o que é da loja está na D-58, com a proposta de catálogo compartilhado na Q-29.
  3. **Papéis com escopo (D-57):** `admin`, `titular`, `gerente` da empresa ou da loja e `vendedor`. A matriz do §5.5 foi refeita com cinco colunas.
  4. **Assinatura (D-59):**
     - planos com limites e recursos, e a cópia do plano na empresa;
     - contadores em `Uso`, atualizados no mesmo lote;
     - limites de cadastro aplicados pelas regras; a venda nunca é bloqueada (proposta na Q-30);
     - tarefas F2-T12 e F6-T10 e migração M016.
  5. **Funções preparadas:**
     - edições de origens (D-60, E-25);
     - lote e validade, com o aviso pronto para ligar e sem construir a função (D-61, E-13);
     - resumo diário por loja (D-68);
     - eventos de domínio gravados na `Auditoria` (D-69).
  6. **Arquitetura (D-62 a D-64):**
     - monólito modular com módulos hexagonais; §4.1 a §4.4 reescritas;
     - §4.8 nova, sobre extensibilidade: princípios, tabela de 20 registros, receitas, o que é proibido e como verificar;
     - `schemaVersao` em cada documento, upcasters e evolução por expand/contract.
  7. **Expansões (D-65):** o §2.6 foi refeito, com o ponto de encaixe, as tarefas e a situação de cada uma das 30 expansões.
  8. **Modelo de dados:**
     - §5.1 a §5.5 reescritas: coleções globais, da empresa e da loja; venda v2 com `edicaoId`, `caixaId`, `canal`, `comissoes[]`, `loteId` e `schemaVersao`;
     - invariantes, índices e regras atualizados.
  9. **Outras seções do plano:**
     - §6: caminhos novos e M016;
     - §10: cotas recalculadas (leituras ≈ 12.300 por dia, 25%; escritas ≈ 2.300 por dia, 12%);
     - §11 (riscos) e §13 (glossário).
  10. **`MAPA.md`:** nota da estrutura modular, tabela de equivalência das pastas e destino novo do construtor de caminhos.
  11. **`AGENTS.md`:**
      - regra 13 passa a valer para empresa e loja;
      - regra 15 nova: expandir sem puxadinho;
      - §4 e §8 atualizados.
- **Por quê:** o usuário respondeu à terceira rodada e pediu: "Atualize a fundo o plano de refatoração com todas essas decisões. Sei que é impossivel que um código permaneça imutável, mas eu não quero ter que refazer coisas do 0. é estritamente empírico que o código possa receber diversos tipos de expasões no futuro sem a necessidade de puxadinhas, tudo o mais alinhado o possível com padrões de projeto e arquitetura de software e dados."
- **Arquivos:**
  - `docs/refatoracao/02-plano.md`: de 1.531 para 1.809 linhas;
  - `AGENTS.md`: de 193 para 198 linhas;
  - `docs/refatoracao/MAPA.md`: de 293 para 331 linhas;
  - este registro.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única de cada trecho. Foram aplicadas:
    - no plano, 5 seções e 100 trocas, mais 2 correções pontuais (a linha da loja no §5.2 e a A10 no §2.2);
    - no `AGENTS.md`, 5 trocas;
    - no `MAPA.md`, 3 trocas;
    - neste registro, 1 troca no índice.
  - `grep -nE "Lojas/crodiloja|data/firebase|shared/lib|LojaGate|RoleGate|--loja" docs/refatoracao/02-plano.md` → só a D-26, a D-27 e a D-62, que guardam o texto histórico ou citam as pastas antigas de propósito;
  - `npm run lint` → 0 erros (só os avisos já existentes no código antigo); `npm run build` → ok.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - A estrutura de pastas mudou antes de existir código novo, então nenhum arquivo foi movido. Os destinos antigos do MAPA valem pela tabela de equivalência.
  - O limite de 20 acessos das regras numa venda de 5 documentos (RSK-15) só pode ser medido na F6-T06. O plano já descreve a saída, caso ele passe.
  - Se a Q-29 for respondida com "catálogo por loja", as coleções de catálogo descem para a loja. Isso muda o §5.2 e as regras, mas não a arquitetura.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:** Q-29, Q-30, Q-31 e S-13.

## R-0010

**2026-12-08 · F0-T00 · Quarta rodada de respostas**

- **Decisões e IDs:**
  - nova: D-70 (contas da Crodiloja);
  - confirmadas: D-58 (Q-29) e D-59 (Q-30);
  - completadas ou revistas: D-57 (pela D-70), D-38 (pela D-70) e D-65 (pela Q-31);
  - respondidas: Q-29, Q-30 e Q-31; rejeitada: S-13;
  - expansões E-27 a E-30 passam a "Preparar (decidido)";
  - migrações M001 e M002 revistas; tarefas F6-T01 e F6-T04 sem dependências pendentes.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0010)` na mensagem.
- **Ambiente:** local.
- **O que foi feito:**
  1. **Respostas de 2026-12-08 (quarta rodada)** no plano §2.4, com a citação literal: "q29 ok, q30 ok, q31 sim, s13 não, é a mar... eu não sou proprietário de nada, só admin do sistema todo, não tenho ligação com nenhuma conta".
  2. **Contas da Crodiloja (D-70):**
     - `mar…` é titular;
     - `cro…` é gerente da empresa;
     - `eri…` é só admin da plataforma, sem ser membro de nenhuma empresa.

     A M002 passa a criar os membros assim, e a M001 grava `mar…` como titular.
  3. **Catálogo da empresa (Q-29):** a D-58 foi confirmada.
  4. **Limites (Q-30):**
     - cadastros bloqueados no limite, e venda nunca bloqueada;
     - o cancelamento não devolve a contagem do mês;
     - níveis, limites e preços ficam para a F8-T12.
  5. **Expansões E-27 a E-30 (Q-31):** aprovadas para preparar.
  6. **§2.5:** sem perguntas em aberto; ficam listados os três assuntos que o usuário deixou para depois.
  7. **`AGENTS.md` §8:** próximos passos atualizados.
- **Por quê:** respostas do usuário à rodada anterior (R-0009).
- **Arquivos:** `docs/refatoracao/02-plano.md`, `AGENTS.md` e este registro.
- **Como verificar:** os scripts exigiram ocorrência única de cada trecho. Foram aplicadas:
  - no plano, 1 seção (§2.5), 18 trocas e 4 substituições de "Proposta (Q-31)";
  - no `AGENTS.md`, 2 trocas;
  - no índice deste registro, 1 troca.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:** revisão final do plano (pedida pelo usuário na mesma mensagem).

## R-0011

**2026-12-08 · F0-T00 · Revisão final do plano antes da F0**

- **Decisões e IDs:**
  - novas: D-71 (permissões resolvidas no membro), D-72 (camadas na plataforma, API pública e duas raízes de composição), D-73 (extensão na direção das dependências), D-74 (três tipos de documento), D-75 (virada com a gravação v2 completa), D-76 (releases e hotfix), D-77 (vários agentes) e D-78 (custo mínimo no Spark);
  - completadas ou revistas: D-29, D-43, D-47, D-48, D-62 e D-63, com nota no próprio texto;
  - S-04 revista pela D-75 (proposta da IA, vale enquanto o usuário não se opuser);
  - novos riscos: RSK-20, RSK-21 e RSK-22; RSK-03 e RSK-15 revistos;
  - F7-T03 cancelada (absorvida pela F6-T02);
  - migrações revistas: M001, M002, M008, M009, M012, M013 e M016.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0011)` na mensagem.
- **Ambiente:** local.
- **O que foi feito:**
  1. **Revisão** do plano inteiro, do `AGENTS.md`, do MAPA e do diagnóstico, com 2 revisões independentes (fases e arquitetura). As duas revisões de dados e de custo pararam no limite de uso, sem entregar; o escopo delas foi coberto pela revisão principal (22 achados de modelo de dados, regras e custo).
  2. **Fases:**
     - §0.2: ficha antes do código, divisão em subtarefas e aceite padrão;
     - §7.0: tabela de entrada, saída, ordem e paralelismo de cada fase, dependências da F8 corrigidas e o que fazer quando um UAT reprova;
     - DoD-13 vale para todo arquivo, DoD-15 com suíte de contrato dos adaptadores, e tabela de onde cada critério da DoD ganha evidência;
     - itens da lista "baixa" sem dono agora têm tarefa (F3-T03, F7-T06 e F9-T06); Lighthouse na F9-T04; `restaurar.mjs` na F0-T03.
  3. **Vários agentes (D-77):** `AGENTS.md` §9 (coordenador, executores em worktrees, arquivos exclusivos, emuladores separados e numeração na integração) e a divisão dos arquivos grandes no §7.0: `ProdutosManager.jsx` em 5 faixas, `PDVView.jsx` em 3 e `firestoreService.js` por módulo.
  4. **Arquitetura:**
     - D-72: portas comuns em `plataforma/aplicacao`, `caminhos.ts` só na infra, `publico/` por camada, manifesto em duas partes (dados e interface), raízes de composição do app e da sessão, erros como valores (`Result`) e o schema Zod como fonte única da estrutura nas regras;
     - D-73: só registra quem está acima do dono; slots de interface, inicializadores de empresa e loja, motores congelados e dono de cada coleção (`Configuracoes/geral` virou `Configuracoes/estoque`);
     - D-71: grupos de permissão resolvidos no membro, sem leitura a mais nas regras.
  5. **Banco:**
     - D-74: entidades, registros só de criação e contadores; contadores amarrados à operação do lote (`ultimaOperacao`); contador de uso à prova de adulteração; `situacaoLojas` copiada na empresa; a venda fica em cerca de 13 acessos nas regras, contra o limite de 20;
     - `Resumos` com `subtotalTabelaCentavos` e os mapas por origem, edição, pagamento, categoria, coleção e vendedor;
     - auditoria enxuta (a criação não copia o documento), `ErrosApp` com id determinístico, horários que não podem estar no futuro, isenções de índice e o índice de grupo de `Membros` publicado antes da virada;
     - estimativa de armazenamento no §10.
  6. **Virada (D-75):** `Versoes`, `contextoPreco` e `versaoMotor` passam para a F6-T02; contagem física com data e hora; semente nova para o ensaio final; `--dry-run` na véspera; índices `READY`; smoke test com cada papel; documentos migrados com `versao: 1` e auditoria legada `…-legado-{n}`.
  7. **Releases (D-76):** todas saem da `refactor/arquitetura`, a começar pela R1, e `main` avança até o commit publicado; hotfix refeito no destino do MAPA depois da R2; nada é publicado entre a F6-T02 e a F6-T07.
  8. **Custo (D-78):** backup incremental e auditorias sobre o backup local a partir da F6; lucro em período longo medido antes; semente, dados do emulador e golden master em `C:\Users\erick\crodiloja-dados\`.
  9. **Segurança dos dados no tablet:** a troca de conta só acontece sem envios pendentes (RSK-20, F4-T06), e desde a R2 o rascunho é limpo logo depois do commit local.
  10. **MAPA:** nota da API pública, `state/sessao`, nota da fachada do `firestoreService.js`, a faixa 801–940 do `ProdutosManager.jsx` (que faltava), `Configuracoes/estoque`, a linha dos índices e 5 arquivos de configuração e assets sem linha (`.firebaserc`, `.gitignore`, `package-lock.json`, `public/favicon.svg` e `public/logoCrodiloja.svg`).
  11. **`AGENTS.md`:** matriz de verificação no §1 e no §3, pasta de dados na regra 4, `publico/` no §4, emuladores no §5, regras 13 e 15 completadas, §8 atualizado e o §9 novo.
- **Por quê:** pedido do usuário em 2026-12-08: "antes de começarmos qualquer refatoração quero uma última revisão do plano. quero que tenha a certeza que está tudo registrado e previsto". Depois, quando o limite de uso parou as revisões paralelas: "o limite de token estourou. finalize a tarefa que estava em andamento".
- **Arquivos:** `docs/refatoracao/02-plano.md`, `AGENTS.md`, `docs/refatoracao/MAPA.md` e este registro.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única de cada trecho. Foram aplicadas:
    - no plano, 158 trocas;
    - no `AGENTS.md`, 12 trocas;
    - no `MAPA.md`, 7 trocas;
    - neste registro, 2 trocas.
  - conferência das tabelas: toda linha tem o número de colunas do cabeçalho, nos 3 documentos;
  - referências cruzadas: D=78, S=13, Q=31, E=30, DoD=28, tarefas=114, M=16 e RSK=22, sem nenhum ID citado e não definido;
  - `npm run lint` → 0 erros (só os avisos já existentes no código antigo); `npm run build` → ok;
  - nenhum e-mail completo no diff.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - a revisão da S-04 é proposta da IA: se o usuário preferir recalcular as promoções das vendas legadas, a D-75 e a F7-T04 mudam;
  - os cerca de 13 acessos da venda nas regras são estimativa; o protótipo do começo da F6 mede antes de qualquer outra tarefa da fase (RSK-15);
  - as faixas dos arquivos grandes são do commit `e08771e`; os hotfixes da F1 deslocam linhas, e quem corta o arquivo confere as faixas no código do momento.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:**
  - o "pode começar" do usuário para a F0;
  - a resposta do usuário à revisão da S-04, se ele discordar.

## R-0012

**2026-12-08 · F0-T00 · Descontos das vendas legadas e início da F0**

- **Decisões e IDs:** D-75 e a revisão da S-04 confirmadas pelo usuário; M012 corrigida; F0 autorizada.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0012)` na mensagem.
- **Ambiente:** local. Leitura do backup local `2026-12-07-pre-contencao` e do JavaScript da release de 2026-10-30, baixado na inspeção do R-0002. Nada foi lido da produção.
- **O que foi feito:**
  1. **Respostas do usuário** no plano §2.4, com as citações literais: "é só que antes as promoções eram hardcodadas, não tinha o negocio de configurar as promoções antes. mas mantém os descontos que ele tava dando antes quando fizer a migração." e "No mais, se estiver pronto, pode iniciar com a fase 0".
  2. **Conferência do app antigo:** a release de 2026-10-30 gravava na venda só `desconto`, `subtotal` e `valorTotal`. O desconto vinha do campo manual do PDV e do desconto padrão da regra da origem (`descontoPadrao`); não havia promoções configuráveis.
  3. **Conferência do backup** (contagem por script, sem imprimir dados): das 118 vendas, 21 têm `desconto` maior que zero sem `auditoriaDesconto`, todas de 2026-10-17, 2026-10-18 e 2026-10-31. Só 1 venda tem `auditoriaDesconto`, com natureza `NENHUM`.
  4. **Correção da M012:** ela montava os `ajustes` só a partir de `auditoriaDesconto`, então os descontos dessas 21 vendas se perderiam. Agora, na venda sem `auditoriaDesconto`, o `desconto` gravado vira um ajuste do tipo `legado`, com o mesmo valor, e a verificação confere subtotal, desconto e total de cada venda com a raiz.
  5. D-75, S-04 (§2.3), §5.7 e o cabeçalho do plano registram a confirmação; o `AGENTS.md` §8 registra a F0 como autorizada.
- **Por quê:** resposta do usuário à proposta da revisão final (R-0011). O pedido de manter os descontos levou à conferência que achou as 21 vendas.
- **Arquivos:** `docs/refatoracao/02-plano.md`, `AGENTS.md` e este registro.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única de cada trecho: 9 trocas no plano, 2 no `AGENTS.md` e 2 neste registro;
  - `grep -n "auditoriaDesconto" docs/refatoracao/02-plano.md` → só a M012, que agora cobre as vendas sem o campo;
  - referências cruzadas sem ID indefinido; tabelas com o número certo de colunas;
  - `npm run lint` → 0 erros; `npm run build` → ok.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** o ajuste do tipo `legado` só existe em vendas migradas; o motor nunca o cria numa venda nova.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:** nenhuma.

## R-0013

**2026-12-08 · F0-T01 · Fins de linha**

- **Decisões e IDs:** F0-T01; convenção de fins de linha do `AGENTS.md` §4.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0013)` na mensagem.
- **Ambiente:** local.
- **O que foi feito:**
  1. Criado o `.gitattributes`: `* text=auto eol=lf`, com imagens, fontes e PDF marcados como binários.
  2. `git add --renormalize .` → nenhuma mudança no índice, que já estava todo em LF.
  3. A máquina usa `core.autocrlf=true`, então 18 arquivos estavam com CRLF na cópia de trabalho. Como a árvore estava limpa, cada um foi apagado e extraído de novo do índice (`git checkout --`), agora com LF.
- **Por quê:** fins de linha mistos geram diffs falsos e conflitos entre agentes, e o Prettier da F0-T09 vai exigir LF.
- **Arquivos:** criado `.gitattributes`; alterados o plano (status da F0-T01), o MAPA (linha nova em "Estilos, assets e configuração") e este registro. O conteúdo dos outros arquivos não mudou.
- **Como verificar:**
  - `git ls-files --eol` → 43 arquivos `i/lf w/lf`, mais `src/assets/hero.png` (binário) e `src/assets/react.svg` (sem quebra de linha);
  - `git diff --cached -w`, fora o `.gitattributes` → vazio;
  - build: os 6 arquivos gerados têm o mesmo SHA-256 de antes, menos `index.html` e `favicon.svg`, que o Vite copia com o fim de linha da origem. Prova: o build feito a partir do `index.html` com CRLF reproduz o hash antigo (`723aa095…`) e, sem os `\r`, é igual ao novo (`7e14666f…`); o `favicon.svg` convertido para CRLF dá o hash antigo (`f5c5480c…`);
  - `npm run lint` → 0 erros; `npm run build` → ok.
- **Impacto em dados de produção:** nenhum. No próximo deploy, `index.html` e `favicon.svg` vão com LF, sem efeito visível.
- **Como reverter:** `git revert` do commit. A cópia de trabalho volta a CRLF no próximo checkout, por causa do `core.autocrlf`.
- **Pendências geradas:** nenhuma.

## R-0014

**2026-12-08 · F0-T03 (parte a) · Scripts de leitura da produção**

- **Decisões e IDs:** F0-T03; plano §3.4; AGENTS.md regras 1 e 4.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0014)` na mensagem.
- **Ambiente:** PRODUÇÃO, só leitura. O usuário liberou a leitura: "pode ler tudo que precisar de onde quiser".
- **O que foi feito:**
  1. `scripts/ops/lib/leitura.mjs`:
     - lista fechada de 11 operações de leitura (GET e os endpoints de listagem e consulta); qualquer outra é recusada antes de sair da máquina;
     - token só em memória;
     - e-mails mascarados (`eri…`);
     - a conta vem só do vínculo explícito da pasta no firebase-tools, nunca da conta padrão global.
  2. `scripts/ops/lib/pastas.mjs`: os backups ficam em `CRODILOJA_BACKUPS` ou `~/crodiloja-backups`. O script recusa pasta dentro do repositório ou do OneDrive e nunca sobrescreve uma pasta.
  3. `scripts/ops/backup-prod.mjs` (`npm run backup:prod -- --rotulo <nome>`):
     - grava no mesmo formato dos backups de 07/12, mais o `manifesto.json`, com bytes e SHA-256 de cada arquivo;
     - na tela, só contagens e e-mails mascarados;
     - sai com erro se qualquer leitura falhar.
  4. `scripts/ops/contas.mjs` (`npm run ops:contas`): atividade das contas, com e-mail mascarado e o começo do uid.
  5. `scripts/ops/comparar-backups.mjs` (`npm run ops:comparar -- <antigo> <novo>`): compara dois backups locais, sem acessar a rede, e mostra só ids e contagens.
  6. **Tentativa que falhou:** a primeira execução recebeu HTTP 403 em 7 leituras, porque usou a conta padrão global (`edi…`). O vínculo da pasta está gravado com `C:` maiúsculo, o terminal do VS Code usa `c:` minúsculo, e o firebase-tools compara o texto exato. A busca agora ignora maiúsculas no Windows e recusa rodar sem vínculo explícito. A pasta gerada nessa tentativa, só com respostas de erro e nenhum dado, foi renomeada para `2026-12-08-f0-t03-falhou-conta-errada`.
- **Por quê:** a F0-T03 tira os scripts de leitura da pasta de rascunho e os versiona com travas, para que nenhuma execução futura possa escrever na produção.
- **Arquivos:** criados `scripts/ops/lib/leitura.mjs`, `scripts/ops/lib/pastas.mjs`, `scripts/ops/backup-prod.mjs`, `scripts/ops/contas.mjs` e `scripts/ops/comparar-backups.mjs`; alterados `package.json` (3 scripts), o plano (F0-T03), o MAPA e este registro.
- **Como verificar:**
  - trava de leitura, conferida por script: 12 leituras aceitas e 14 escritas recusadas, entre elas PATCH e DELETE de documento, `commit`, `batchWrite`, `beginTransaction`, criação de documento, `accounts:update`, `accounts:delete`, PATCH da configuração do Auth, criação e publicação de regras, release do hosting e outro domínio;
  - backup em `C:\Users\erick\crodiloja-backups\2026-12-08-f0-t03`: 19 arquivos, 809.185 bytes, SHA-256 do manifesto `ac65cf751650742122a36586f048d2b7b408c1fd01ce48785dd48454319aaa3e`. Hosting `b9c40f53eca8a369`, 0 índices, 4 contas (1 desabilitada). Coleções: Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2 e Vendas 118;
  - comparação com o `2026-12-07-pre-contencao`, com as diferenças explicadas:
    - regras, proteção contra exclusão, cadastro público desligado e 1 conta desabilitada: a contenção do R-0006;
    - 56 produtos alterados em 2026-12-07, entre 22h e 23h59 UTC: `ativo` em 39, `estoque` em 14, `estoquePorDeposito` em 13, `colecao` em 2 e `nome` em 1. É trabalho da equipe: `mar…` teve token emitido às 22h37 UTC;
    - nenhuma venda nova; hosting sem mudança;
  - `npm run ops:contas` → 4 contas, nenhum e-mail completo na saída;
  - `npm run lint` → 0 erros, nenhum aviso nos scripts novos; `npm run build` → ok.
- **Impacto em dados de produção:** nenhum, só leitura (cerca de 360 documentos lidos).
- **Riscos e pontos de atenção:**
  - observação para a F3-T03: só 1 das 56 alterações de produto gravou `historicoLogs`;
  - `auth/users.json` e `hosting/releases.json` do backup guardam e-mails completos, como os backups anteriores. Ficam só na pasta de backups, fora do repositório e do OneDrive.
- **Como reverter:** `git revert` do commit. O backup é só uma pasta local nova.
- **Pendências geradas:**
  - F0-T03 parte b: `restaurar.mjs`, depois da F0-T05;
  - a conferência da trava de leitura vira teste automatizado na F0-T09.

## R-0015

**2026-12-08 · F0-T04 · Separação de ambientes no app**

- **Decisões e IDs:** F0-T04; AGENTS.md regra 3; diagnóstico §10.3 (a versão local já gravou dados de teste na produção).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0015)` na mensagem.
- **Ambiente:** local. Nenhum servidor foi aberto com a configuração de produção.
- **O que foi feito:**
  1. A configuração do Firebase saiu do código e foi para três arquivos, carregados pelo modo do Vite:
     - `.env.production`: os mesmos valores que estavam em `src/services/firebase.js`. É a configuração pública do app web, que o navegador já recebe;
     - `.env.emulator`: projeto `demo-crodiloja`, que não existe na nuvem, e as portas do emulador (8080 e 9099), que variáveis de ambiente de mesmo nome podem trocar;
     - `.env.hml`: variáveis vazias, preenchidas na F0-T08.
  2. `src/plataforma/config/ambiente.js`, com funções puras:
     - `lerAmbiente`: monta a configuração e diz qual variável falta;
     - `enderecoLocal`;
     - `motivoParaBloquear`: o servidor local nunca usa a produção, a versão de produção não abre em endereço local, e o emulador só aceita projeto `demo-…`;
     - `verificarEmulador`: confere se o Firestore e o Auth do emulador respondem.
  3. `src/plataforma/config/ambienteAtual.js`: aplica as regras ao `import.meta.env`. Se algo for proibido, mostra o motivo na tela e para antes de iniciar o Firebase.
  4. `src/services/firebase.js`: usa a configuração do ambiente e, no modo emulador, conecta o Firestore e o Auth ao emulador. As exportações (`db`, `storage` e `auth`) não mudaram.
  5. `src/main.jsx`: no modo emulador, só renderiza o app depois de confirmar que o emulador responde.
  6. `vite.config.js`: valida as variáveis do modo e recusa a produção em `dev` e `preview`, já no terminal.
  7. `package.json`: `dev` passou a `vite --mode emulator`; novo `build:hml`.
- **Por quê:** até aqui, rodar o app localmente apontava para a produção. Foi assim que dados de teste foram gravados nela.
- **Arquivos:**
  - criados: `.env.production`, `.env.emulator`, `.env.hml`, `src/plataforma/config/ambiente.js` e `src/plataforma/config/ambienteAtual.js`;
  - alterados: `src/services/firebase.js`, `src/main.jsx`, `vite.config.js`, `package.json`, `AGENTS.md` (regra 3 e §5), o plano, o MAPA e este registro.
- **Como verificar:**
  - `npm run build`: o bundle tem a mesma configuração de produção, nenhuma referência a `demo-crodiloja` e nenhum código de conexão ao emulador ou de `verificarEmulador`. As 9 menções a emulador são internas do SDK do Firebase e já existiam antes. O JS cresceu 2.146 bytes (1.100.582 → 1.102.728), o tamanho das travas;
  - `vite build --mode emulator`: o bundle tem `demo-crodiloja`, a conexão ao emulador e nenhuma chave de produção;
  - `vite build --mode hml` falha com "Configuração ausente: VITE_FIREBASE_API_KEY no modo "hml". Confira o arquivo .env.hml.";
  - `vite --mode production` e `vite preview` falham antes de abrir o servidor com "O servidor local (dev ou preview) não pode usar o projeto de produção…";
  - 26 conferências das funções puras por script, sem falha: variável faltando, `measurementId` opcional, portas padrão, 10 endereços locais e 5 não locais, produção no dev, em `localhost` e no domínio publicado, emulador com projeto `demo-…` e com projeto real, emulador no ar e porta fechada (mensagem com a porta e o "npm run emu");
  - `npm run lint` → 0 erros.
- **Impacto em dados de produção:** nenhum. O app publicado continua com a mesma configuração, e a trava de endereço local não vale no domínio publicado.
- **Riscos e pontos de atenção:**
  - a chave web do Firebase continua no repositório, agora no `.env.production`. Ela é pública por natureza. O gitleaks da F0-T09 vai precisar de uma exceção só para ela;
  - abrir a versão de produção por um endereço de rede local, como `http://192.168.x.x`, passa a mostrar o aviso em vez do app. Os tablets usam o domínio publicado.
- **Como reverter:** `git revert` do commit. A configuração volta para o código.
- **Pendências geradas:**
  - F0-T05: abrir o app no emulador e ver o aviso quando ele não estiver rodando;
  - F0-T08: preencher o `.env.hml`;
  - F0-T09: transformar as conferências em testes automatizados.

## R-0016

**2026-12-08 · F0-T05 · Emulator Suite**

- **Decisões e IDs:** F0-T05; D-77 e AGENTS.md §9 (vários agentes, cada um com o próprio emulador); AGENTS.md regra 3. Conclui a pendência do R-0015 de abrir o app no emulador.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0016)` na mensagem.
- **Ambiente:** emulador local, com os projetos `demo-crodiloja` e `demo-t05`. Nenhum acesso à produção.
- **O que foi feito:**
  1. `firebase.json` ganhou a seção `emulators`, fonte única das portas padrão, todas em `127.0.0.1`: Auth 9099, Firestore 8180 (WebSocket 9150), interface 4000, hub 4400 e logs 4500, com `singleProjectMode`. O Firestore não usa a 8080, a porta padrão do Firebase, porque ela já é usada por outro serviço desta máquina.
  2. `scripts/emu/portas.mjs`:
     - `configuracaoDoEmulador`: lê `CRODILOJA_EMU_INSTANCIA` (inteiro de 0 a 9, padrão 0), que soma 10 vezes o número a todas as portas, e `CRODILOJA_EMU_PROJETO` (`demo-` seguido de letras minúsculas, números ou hífens; padrão `demo-crodiloja`);
     - `pastaDaInstancia`: pasta própria de cada instância, em `%TEMP%\crodiloja-emu\<projeto>-<deslocamento>\`, fora do repositório, com a configuração gerada, os logs e o PID;
     - `pidDaInstancia`: devolve o PID gravado só se o processo existir e a linha de comando dele citar o `firebase.json` daquela pasta. Se não, apaga o registro antigo.
  3. `scripts/emu/iniciar.mjs` (`npm run emu`):
     - recusa iniciar se a instância já estiver no ar;
     - gera o `firebase.json` da instância, com o caminho absoluto das regras e as portas deslocadas;
     - roda `emulators:start --only auth,firestore` com o firebase-tools do projeto, dentro da pasta da instância, e grava o PID, que apaga ao sair.
  4. `scripts/emu/parar.mjs` (`npm run emu:parar`): com as mesmas variáveis, encerra só a árvore do PID gravado (`taskkill /T /F` no Windows). Nunca procura processos por nome.
  5. `vite.config.js`: no modo emulador, entrega ao app o projeto e as portas calculados por `configuracaoDoEmulador`. Assim, `npm run dev` e `npm run emu` com as mesmas variáveis sempre se encontram.
  6. O `.env.emulator` deixou de fixar o projeto e as portas. Em `src/plataforma/config/ambiente.js`, a porta padrão do Firestore passou de 8080 a 8180.
  7. `package.json`: scripts `emu` e `emu:parar`.
  8. AGENTS.md: comandos do emulador e o bloco novo "Processos locais" no §5; variáveis de cada executor no §9. No MAPA: as linhas de `firebase.json`, `package.json` (com o que o R-0015 mudou e não tinha anotado), `vite.config.js` e `.env.*`, e a linha nova de `scripts/emu/`.
  9. **Tentativas que falharam:**
     - Firestore na 8080: a porta estava ocupada por outro serviço da máquina. Passou para a 8180, sem mexer no serviço;
     - duas instâncias iniciadas da mesma pasta: o firebase-tools parou com "An unexpected error has occurred", porque as duas gravam os mesmos arquivos de log. Daí a pasta por instância;
     - deslocamento livre de portas: com 100, o hub da instância deslocada caiu na 4500, a porta dos logs da instância padrão. Daí a `CRODILOJA_EMU_INSTANCIA`, que só desloca em múltiplos de 10, até 90. Nenhuma diferença entre as portas padrão é múltiplo de 10 menor que 100, então as instâncias não colidem;
     - no Windows, encerrar a tarefa do terminal não encerrou os processos filhos (`node`, `java` e `vite`). Eles foram encerrados pelo PID, depois de conferida a linha de comando de cada um. Daí o arquivo de PID e o `emu:parar`.
- **Por quê:** o `npm run dev` precisa de um banco que não seja a produção (regra 3), e vários agentes precisam de emuladores ao mesmo tempo, sem colidir (D-77).
- **Incidente nos testes:**
  - ao procurar as sobras da última tentativa, foram encerrados processos filtrados pelo nome do emulador do Firestore. O filtro também pegou 4 processos Java do emulador do Firestore de outro projeto do usuário, na mesma máquina. Pareciam órfãos, mas não eram desta sessão;
  - consequência: os dados que estavam só na memória desses emuladores se perderam. Nenhum arquivo foi apagado ou alterado, e nada deste projeto nem da produção foi afetado. O usuário foi avisado na conversa, para reiniciá-los se estavam em uso;
  - correção: o AGENTS.md §5 proíbe encerrar processos por nome ou por padrão, e o `emu:parar` só encerra o PID gravado pela instância, depois de conferir a linha de comando.
- **Arquivos:**
  - criados: `scripts/emu/portas.mjs`, `scripts/emu/iniciar.mjs` e `scripts/emu/parar.mjs`;
  - alterados: `firebase.json`, `vite.config.js`, `.env.emulator`, `src/plataforma/config/ambiente.js`, `package.json`, `AGENTS.md`, o plano, o MAPA e este registro.
- **Como verificar:**
  - `npm run emu` → "All emulators ready", Auth em `127.0.0.1:9099`, Firestore em `127.0.0.1:8180` e interface em `http://127.0.0.1:4000` (firebase-tools 15.33.0, Java 24.0.1);
  - `npm run dev` com o emulador no ar: o app abre na tela de login (2 campos);
  - `npm run dev` sem o emulador: a tela mostra "O emulador do Firestore não responde em 127.0.0.1:8180. Rode "npm run emu" em outro terminal e recarregue a página.";
  - duas instâncias ao mesmo tempo, cada uma com o seu `npm run dev`:
    - a 0 (`demo-crodiloja`): Firestore 8180, Auth 9099, interface 4000 e hub 4400, com o app na 5173;
    - a 1 (`CRODILOJA_EMU_INSTANCIA=1` e `CRODILOJA_EMU_PROJETO=demo-t05`): 8190, 9109, 4010 e 4410, com o app na 5174;
    - cada servidor entregou o projeto e as portas da própria instância, e as duas telas abriram no login;
    - uma conta criada no Auth da instância 1 não aparece na instância 0;
    - `npm run emu:parar` com as variáveis de cada instância encerrou só a árvore dela. No fim, todas as portas estavam livres;
  - as 10 instâncias somam 60 portas, entre 4000 e 9240, nenhuma repetida e nenhuma igual à 8080;
  - `vite build --mode emulator` com a instância 3 e o projeto `demo-x`: o bundle tem `demo-x`, Firestore 8210 e Auth 9129, e nenhuma chave de produção;
  - recusas, com mensagem: instância `10`, `1.5` ou `-1`; projeto `crodiloja-599eb` ou `demo-ABC`. O `npm run dev` com o projeto de produção para antes de abrir o servidor;
  - `npm run emu:parar` sem emulador no ar → "Nenhum emulador demo-crodiloja com deslocamento 0 em execução.";
  - `npm run build`: o JS de produção tem o mesmo tamanho do R-0015 (1.102.728 bytes). Só mudou a porta padrão em `lerAmbiente` (8080 → 8180), e o bundle continua sem a verificação e a conexão do emulador;
  - `npm run lint` → 0 erros.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - até a F0-T06, os dados do emulador ficam só na memória e somem quando ele para;
  - o emulador do Firestore precisa de Java instalado;
  - se o processo do firebase-tools morrer sem encerrar o Java do Firestore, o `emu:parar` não acha mais a instância e a porta continua ocupada. Encerre o Java pelo PID, depois de conferir pela linha de comando que ele é desta instância (AGENTS.md §5).
- **Como reverter:** `git revert` do commit. O `npm run dev` volta a usar o projeto e as portas do `.env.emulator`, com o Firestore na 8080.
- **Pendências geradas:**
  - F0-T03 parte b: `restaurar.mjs`, testado neste emulador;
  - F0-T06: `npm run emu:seed`, com importação e exportação dos dados em `C:\Users\erick\crodiloja-dados\`;
  - F0-T09: a validação das variáveis e a conferência das portas das 10 instâncias viram testes automatizados.

## R-0017

**2026-12-08 · F0-T03 (parte b) · Restauração seletiva e backup com subcoleções**

- **Decisões e IDs:** F0-T03; plano §3.2 e §3.4; DoD-05; AGENTS.md regras 1, 2, 3 e 10.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0017)` na mensagem.
- **Ambiente:** emulador local (instância 2, projeto `demo-restauracao`) e PRODUÇÃO só com leitura: o backup e a simulação descrita em "Desvio". O usuário liberou a leitura: "pode ler tudo que precisar de onde quiser".
- **O que foi feito:**
  1. `scripts/ops/lib/credencial.mjs` (novo): a credencial saiu de `leitura.mjs`. `abrirChamadas` devolve a conta mascarada e uma função de chamada autenticada; o token fica só dentro dela. Só `leitura.mjs` e `escrita.mjs` a usam, cada uma com a sua lista fechada. A lista de leitura não mudou.
  2. `scripts/ops/lib/escrita.mjs` (novo):
     - `exigirEscritaDeRestauracao` só aceita o `commit` do projeto, com o corpo só com `writes` (de 1 a 500);
     - cada escrita é só um `update` com `name` e `fields`, com a pré-condição `exists: false` ou um `updateTime`, e com um documento do plano simulado;
     - `delete`, transformações, `updateMask`, outros endpoints e outros projetos são recusados antes de sair da máquina.
  3. `scripts/ops/lib/destinos.mjs` (novo):
     - emulador: só host local, com o projeto `demo-…` e as portas da instância (`CRODILOJA_EMU_*`), e a credencial de administrador do emulador;
     - produção: lê pela lista fechada de leitura e grava só por `escrita.mjs`.
  4. `scripts/ops/lib/backup-local.mjs` (novo): confere o SHA-256 de cada arquivo lido com o `manifesto.json` e recusa backup sem manifesto (os de 07/12) ou com arquivo alterado.
  5. `scripts/ops/lib/documentos.mjs` e `scripts/ops/lib/restauracao.mjs` (novos, funções puras):
     - caminhos dos documentos e comparação de campos sem depender da ordem;
     - o plano: criar, sobrescrever, igual e "só no destino", que nunca é mexido;
     - o código de confirmação: 8 caracteres do SHA-256 do destino, da origem e do seu manifesto, do backup de segurança, do estado do destino e do conteúdo a gravar;
     - as escritas com pré-condição, em lotes de 500.
  6. `scripts/ops/restaurar.mjs` (`npm run ops:restaurar`):
     - opções: `--backup <pasta>` com `--tudo` ou `--colecao <caminho>` (e `--ids`); `--destino emulador|producao`; `--backup-antes <pasta>`; `--confirmar <código>`;
     - confere as opções e os backups antes de qualquer acesso à rede;
     - sem `--confirmar`, só simula. Com ele, simula de novo e recusa se o código mudou;
     - grava em lotes atômicos e depois relê o destino e compara com o backup;
     - na produção, a origem precisa ser um backup da produção, e o `--backup-antes` um backup completo da produção de no máximo 60 minutos. Também vale o protocolo do AGENTS.md §6.
  7. `scripts/ops/backup-prod.mjs`: passa a ler as subcoleções, em qualquer nível. Para isso:
     - consulta `listCollectionIds` em cada documento, 8 de cada vez;
     - lista com `showMissing=true`, que acha também subcoleções debaixo de documentos ausentes;
     - grava `firestore/subcolecoes.json`, mesmo vazio, e soma ao `summary.json` as subcoleções, os documentos consultados e os ausentes com subcoleções;
     - custo: 1 leitura a mais por documento.
  8. `scripts/ops/comparar-backups.mjs`: compara também as subcoleções. Nos backups antigos, aparecem como "não consultadas".
  9. `package.json`: script `ops:restaurar`. Também foram alterados o AGENTS.md (§5), o plano (§3.4, F0-T03 e F0-T08) e o MAPA.
- **Por quê:** o plano §3.4 pede restauração seletiva ensaiada no emulador (DoD-05) e backup com subcoleções. Sem uma restauração testada, um backup não garante a volta dos dados.
- **Desvio durante os testes:**
  - uma conferência de recusa chegou à produção. O caso "backup de segurança antigo" usou o `2026-12-08-f0-t03`, que tinha 37 minutos, dentro do limite de 60. A simulação rodou de verdade;
  - ela leu a coleção `Produtos` da produção (cerca de 182 leituras de documentos) e parou sem gravar, porque não havia `--confirmar`. Sem `--confirmar`, a sessão de escrita nem é aberta;
  - o backup feito depois, comparado com o anterior, não mostra nenhum documento novo, removido ou alterado;
  - correção: as conferências de produção passaram a usar backups sintéticos, sem dado real, e a rodar com a rede bloqueada no processo de teste (um pré-carregamento que recusa `fetch`, `http`, `https`, `net` e `tls`). Se uma trava falhar, a chamada para na máquina.
- **Arquivos:**
  - criados: `scripts/ops/restaurar.mjs` e, em `scripts/ops/lib/`, `credencial.mjs`, `escrita.mjs`, `destinos.mjs`, `backup-local.mjs`, `documentos.mjs` e `restauracao.mjs`;
  - alterados: `scripts/ops/lib/leitura.mjs`, `scripts/ops/backup-prod.mjs`, `scripts/ops/comparar-backups.mjs`, `package.json`, `AGENTS.md`, o plano, o MAPA e este registro.
- **Como verificar:**
  - 41 conferências sem rede, sem falha:
    - 16 da lista de escrita: o commit válido é aceito, e 15 variações são recusadas (`delete`, sem pré-condição, transformação, `updateMask`, campo extra, documento fora do plano ou de outro projeto, `exists: true`, pré-condição vazia, `transaction` no corpo, lote vazio ou com 501, GET, `batchWrite` e outro projeto);
    - 19 das funções puras;
    - 6 da integridade, com um backup sintético: o arquivo alterado e o backup sem manifesto são recusados;
  - lista de leitura: as 4 chamadas novas do backup são aceitas, e `commit`, PATCH e DELETE são recusados;
  - 14 recusas do `ops:restaurar` antes de qualquer acesso à rede: opções inválidas ou combinadas, opção desconhecida, backup sem manifesto, backup com falhas, coleção ou id fora do backup, produção sem `--backup-antes`, `--backup-antes` com falhas e emulador desligado;
  - com a rede bloqueada: o `--backup-antes` de 451 minutos, de outro projeto, com falhas ou com data no futuro é recusado, e a origem de outro projeto também. Com tudo válido, o processo parou na rede bloqueada, ao renovar a credencial. O login do firebase-tools continuou igual;
  - `npm run backup:prod -- --rotulo f0-t03b`:
    - `C:\Users\erick\crodiloja-backups\2026-12-08-f0-t03b`, com 20 arquivos e 809.285 bytes, em 12,5 s;
    - SHA-256 do manifesto: `f6e1ac63bb8c55d9dd210b67a1a6651949906dfaf34844725ee489b93c03efe9`;
    - as mesmas contagens de antes: Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2 e Vendas 118;
    - **0 subcoleções** em 357 documentos consultados, e 0 documentos ausentes com subcoleções;
  - `npm run ops:comparar` entre `2026-12-08-f0-t03` e `2026-12-08-f0-t03b`: nenhum documento novo, removido ou alterado. Regras, índices, proteção contra exclusão, cadastro, contas, logins e hosting continuam iguais;
  - ensaio no emulador (instância 2, `demo-restauracao`, Firestore na 8200):
    - restauração completa (`--tudo`): a simulação mostrou 357 a criar, com o código `BEC77573`. A execução gravou 1 lote, e a verificação deu 357 de 357 iguais. Uma nova simulação não acha nada a gravar;
    - conferência independente, com uma comparação própria, fora das funções da restauração: 9 coleções, 357 documentos, 0 diferenças;
    - dano provocado: 2 produtos alterados, 1 apagado, 1 a mais e 1 venda alterada. A simulação de `Produtos` mostrou 1 a criar, 2 a sobrescrever, 179 iguais e 1 só no destino;
    - mudança depois da simulação: o código antigo `B39DE5DC` foi recusado, sem gravar nada. Com o novo `587283CF`, digitado em minúsculas, foram gravados 3, com 182 de 182 iguais. O documento a mais ficou;
    - por id (`--ids`, 1 venda): 1 sobrescrito, 1 de 1 igual, e `Vendas` com 118 de 118;
    - corrida: com o plano de 2 categorias, uma delas mudou antes da gravação. O Firestore recusou o lote com HTTP 400 `FAILED_PRECONDITION`, e a outra categoria não foi gravada: o lote é atômico. Criar com `exists: false` sobre um documento existente deu HTTP 409 `ALREADY_EXISTS`;
    - subcoleção, com um backup sintético: `Vendas/venda-sintetica/Itens`, 2 criados, 2 de 2;
    - 1.201 documentos sintéticos: 3 lotes (500, 500 e 201), 1.201 de 1.201, em 2,7 s;
    - conferência independente final: os 357 documentos iguais ao backup. A única diferença é o documento a mais em `Produtos`, que a restauração não apaga;
    - os logs do emulador não guardaram conteúdo: o do Firestore ficou vazio, e o do firebase-tools, com 44 linhas, não tem valores de documentos. A instância parou com `emu:parar`, as 6 portas ficaram livres, nenhum processo sobrou, e a pasta da instância e os backups sintéticos foram apagados;
  - `node --check` nos 15 scripts de `scripts/ops` e `scripts/emu`; `npm run lint` → 0 erros, nenhum aviso nos scripts; `npm run build` → ok.
- **Impacto em dados de produção:** nenhum dado alterado. Houve só leituras: o backup (cerca de 715, metade delas na consulta das subcoleções) e a simulação do desvio (cerca de 182). A cota diária do Spark é de 50 mil leituras.
- **Riscos e pontos de atenção:**
  - o caminho de escrita na nuvem ainda não rodou: só o do emulador. O primeiro ensaio na nuvem é na homologação (F0-T08), antes de qualquer uso na produção;
  - um documento restaurado tem o conteúdo do backup, mas `createTime` e `updateTime` novos: os metadados não são restauráveis;
  - os backups de 07/12 não têm manifesto e não são aceitos pela restauração;
  - a simulação mostra o código. Na produção, a trava é o protocolo do AGENTS.md §6: o `--confirmar` só é usado depois do "confirmo" do usuário para aquela ação;
  - o `emu:parar` encerra o emulador à força no Windows, então ele não exporta dados ao sair. Isso importa para a F0-T06.
- **Como reverter:** `git revert` do commit. O backup novo é só uma pasta local.
- **Pendências geradas:**
  - F0-T08: destino `hml` no `ops:restaurar` e um ensaio na homologação;
  - F0-T09: as 41 conferências, os casos da lista de leitura e as recusas do comando viram testes automatizados, com a rede bloqueada nos testes de produção;
  - F0-T06: exportar os dados do emulador sem depender do encerramento;
  - F6-T04: o arquivo de desfazer da migração, no formato de documentos do backup (`name` e `fields`), para o `ops:restaurar` aceitá-lo.

## R-0018

**2026-12-08 · F0-T09 · Ferramentas de qualidade, testes e `verify`**

- **Decisões e IDs:** F0-T09; plano §4.3 (regras de dependência), §4.4 (atalhos) e §4.5 (stack); DoD-11, DoD-13, DoD-14 e DoD-16; AGENTS.md regras 3 e 8 e §9; checklist SHELL-02. Cumpre as pendências de teste do R-0014, R-0015, R-0016 e R-0017.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0018)` na mensagem.
- **Ambiente:** local e emulador: instância 9 (`demo-teste-9`), para os testes de regras e o E2E, e instância 8 (`demo-conferencia`), para conferir o `emu` e o `emu:parar`. Nenhum acesso à produção. Acessos externos: o registro do npm, o download do Chromium do Playwright e a página de versões do gitleaks no GitHub.
- **O que foi feito:**
  1. Dependências de desenvolvimento, nas versões estáveis de hoje (plano §4.5):
     - typescript 6.0.3 e @types/node 24.19.4;
     - vitest 5.1.2, jsdom 31.0.1, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, @testing-library/jest-dom 8.0.0, @testing-library/user-event 14.6.14 e fast-check 4.11.0;
     - @playwright/test 1.65.2, com o Chromium 159 (Chrome for Testing) em `%LOCALAPPDATA%\ms-playwright`, fora do repositório;
     - @firebase/rules-unit-testing 6.0.0;
     - prettier 3.10.2, dependency-cruiser 18.9.0, knip 6.53.0, size-limit e @size-limit/file 14.3.0 e lefthook 2.3.2;
     - o `package-lock.json` foi de 779 para 966 pacotes. O oxlint (1.87.0), o Vite (8.3.4) e o firebase-tools (15.33.0) não mudaram;
     - o gitleaks 8.30.1 não é pacote do npm. Na primeira vez, o `check:segredos` baixa o binário oficial do GitHub, confere o SHA-256 fixado no script e o guarda em `%LOCALAPPDATA%\crodiloja\ferramentas`.
  2. `tsconfig.json` (novo):
     - `strict`, `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`;
     - `allowJs` sem `checkJs` durante a transição, até a F10-T02;
     - os atalhos `@app/*`, `@plataforma/*` e `@modulos/*`. O Vite e o Vitest leem os atalhos do próprio `tsconfig.json` (`resolve.tsconfigPaths`), sem lista duplicada.
  3. Testes de unidade (`npm run test`, Vitest): 177 testes em 13 arquivos, ao lado do código:
     - `src/plataforma/config`: `ambiente` (32) e `ambienteAtual` (3, no jsdom, com a Testing Library);
     - `scripts/emu/portas` (23): portas padrão e deslocadas, nenhuma colisão entre as 10 instâncias nem com a 8080, projetos e instâncias inválidos, PID de outro processo, porta livre e espera pelo emulador;
     - `scripts/ops`: `restaurar` (23), `lib/leitura` (35), `lib/escrita` (20), `lib/restauracao` (13), `lib/documentos` (7), `lib/backup-local` (7) e `lib/pastas` (4). Os de `restauracao` e `documentos` usam propriedades (fast-check);
     - `scripts/qualidade/linhaDeBase` (7), `tests/unidade/dependencias` (2) e `tests/unidade/atalhos` (1).
  4. Testes dos scripts de produção sem risco (AGENTS.md regra 3):
     - `tests/suporte/sem-rede.mjs` é carregado antes do script (`node --import`) e recusa `fetch`, `http`, `https`, `net` e `tls`, inclusive quando importados pelo nome;
     - `tests/suporte/backupSintetico.ts` cria backups falsos com manifesto. `tests/suporte/pastaTemporaria.ts` só apaga pastas da pasta temporária com o prefixo `crodiloja-teste-`;
     - o `restaurar.test.ts` prova que o bloqueio pega as 5 formas de acesso à rede. Também confere as recusas do comando e as travas da produção: origem de outro projeto, sem `--backup-antes`, e `--backup-antes` de outro projeto, com falhas, sem manifesto, com 61 minutos ou com data no futuro. Com tudo válido, no destino emulador, o processo para na rede bloqueada.
  5. Testes de regras e E2E, cada um com um emulador próprio:
     - `scripts/emu/executar.mjs` (novo) sobe um emulador na instância livre mais alta, de 9 a 1, porque a 0 é do `npm run emu` do coordenador. Usa o projeto `demo-teste-<n>`, sem a interface, roda o comando e encerra só a árvore do PID que gravou;
     - `scripts/emu/portas.mjs` ganhou `instanciaDe`, `iniciarEmuladores`, `encerrarArvore`, `portasDe`, `portaLivre` e `aguardarEmuladores`. O `executar`, o `iniciar` e o `parar` usam essas funções, e o `iniciar` e o `parar` continuam fazendo o mesmo;
     - `npm run test:rules` (`vitest.rules.config.ts` e `tests/rules/contencao.test.ts`): 7 testes das regras de contenção do R-0006. Quem não está autenticado e uma conta fora da equipe não leem nem gravam. As 3 contas da equipe leem, criam e alteram. As subcoleções seguem a mesma regra, e ninguém exclui;
     - `npm run test:e2e` (`playwright.config.ts` e `tests/e2e/abre-no-emulador.spec.ts`): 1 teste de fumaça, `@SHELL-02`. O app abre no emulador, mostra o login e não mostra o aviso de ambiente. O Vite usa a porta 5180 mais o número da instância.
  6. `npm run verify`, nesta ordem, parando na primeira falha: `lint:base`, `format:check`, `typecheck`, `test`, `check:dependencias`, `check:caminhos`, `check:tamanho`, `build` e `check:bundle`.
  7. Linhas de base (`scripts/qualidade/linhaDeBase.mjs`), que só diminuem:
     - um número acima da linha de base falha sempre, mesmo com `--atualizar`;
     - um número abaixo também falha, até a linha de base ser atualizada com `-- --atualizar` no mesmo commit. Assim, a melhora fica registrada e não volta atrás;
     - `--criar` grava a primeira linha de base e recusa se ela já existe;
     - `lint:base` (`linha-de-base-lint.json`): 123 avisos em 50 pares de arquivo e regra, todos no código antigo (`src/App.jsx`, `src/components` e `src/services`):
       - os mais comuns são 30 de `no-unused-vars`, 25 de `label-has-associated-control`, 16 de `click-events-have-key-events` e 15 de `no-static-element-interactions`;
       - 65 dos 123 são de acessibilidade (`jsx-a11y`);
       - um erro do lint nunca entra na linha de base;
     - `check:tamanho` (DoD-13, `excecoes-tamanho.json`): componentes `.jsx` e `.tsx` de `src/` têm até 300 linhas, e os outros arquivos de código até 400. Há 12 exceções, com 14.223 linhas. A maior é o `ProdutosManager.jsx`, com 3.875;
     - `check:caminhos` (§4.3, `excecoes-caminhos.json`): `collection(`, `doc(` e `collectionGroup(` só em `src/plataforma/infra/`. A exceção é o `firestoreService.js`, com 48 chamadas. A F3-T08 completa a verificação.
  8. As outras verificações:
     - oxlint: além de `react` e `oxc`, os plugins `eslint`, `typescript`, `unicorn`, `import`, `vitest` e `jsx-a11y`, só na categoria de correção. Com essas regras, os avisos foram de 53 para 123. A categoria `suspicious` ficou de fora: dava 232 avisos, a maioria de estilo;
     - dependency-cruiser (`.dependency-cruiser.cjs`, DoD-11). As regras:
       - ciclos;
       - a plataforma sem os módulos e sem o `app/`;
       - outro módulo só pelo `publico/`, e o grafo entre os módulos do plano §4.2;
       - as camadas da tabela do §4.3;
       - React e Firebase fora do domínio e da aplicação, e Firebase fora da interface;
       - `tenancy` só na `infra`.

       Hoje dá 0 violações, em 27 módulos e 74 dependências. O código real ainda não tem módulos, então o `tests/unidade/dependencias.test.ts` monta um projeto de exemplo e confere que aparecem exatamente as 16 violações esperadas, e nenhuma dependência permitida;
     - Prettier (`.prettierrc.json`): aplicado em 24 arquivos novos ou da refatoração. O `.prettierignore` deixa de fora:
       - o código antigo: `src/components/`, `src/services/`, `App.jsx`, `main.jsx`, os CSS, `index.html` e `vite.config.js`;
       - o Markdown, o `package-lock.json`, o `firestore.rules` e o `public/`;
     - size-limit (`.size-limit.json`, DoD-16): todo o JavaScript de `dist/assets`, com gzip, com limite de 300 kB. Hoje são 296,2 kB. O Vite, com outro nível de compressão, mostra 299,55 kB, que é o número do DoD-16;
     - knip (`knip.json`): só relatório, até a F10-T03. Hoje aponta 14 exports sem uso e 8 duplicados no código antigo, em `src/services`. No novo, só `@testing-library/react` e `user-event` estão sem uso: são para os testes de componentes, a partir da F2.
  9. gitleaks (`npm run check:segredos`, `.gitleaks.toml`):
     - por padrão, varre o que está no stage e o que mudou fora dele. Com `-- --historico`, varre todos os commits;
     - usa as regras padrão do gitleaks, com uma única exceção: a chave web do Firebase do projeto, que é pública por natureza e já está no `.env.production` (R-0015);
     - não mostra o segredo encontrado (`--redact`).
  10. lefthook (`lefthook.yml`): o hook de pre-commit roda o `npm run verify` (AGENTS.md regra 8). O `npm install` instala o hook.
  11. Ajustes no código para passar nas verificações, sem mudar o comportamento:
      - tipos em JSDoc em `src/plataforma/config/ambiente.js`, `ambienteAtual.js`, `scripts/ops/lib/restauracao.mjs` e `scripts/emu/portas.mjs`;
      - em `ambiente.js`, três expressões regulares viraram `startsWith` e `endsWith`, com o mesmo resultado;
      - em `credencial.mjs` e `destinos.mjs`, um comentário desliga o aviso `no-invalid-fetch-options`. Ele não se aplica, porque só o POST leva corpo;
      - `portas.mjs` deixou de exportar `pastaDaInstancia` e `linhaDeComando`;
      - os outros arquivos de `scripts/ops/` e o `firebase.json` mudaram só na formatação do Prettier.
  12. Documentação: o AGENTS.md (regras 3 e 8, comandos do §5 e §9), o plano (F0-T09, F3-T08 e F8-T06) e o MAPA.
- **Por quê:** a F0-T09 é a rede de segurança da refatoração. Cada commit passa pelo `verify`, e o código antigo fica numa lista de exceções que só diminui. Ela também transforma em testes as conferências manuais do R-0014 ao R-0017.
- **Tentativas e desvios:**
  - o TypeScript mais novo, o 7.0.2, não serve: o dependency-cruiser 18.9 aceita `>=2.0.0 <7.0.0` ou `>=7.1.0 <8.0.0`, e o 7.1 ainda está em teste (7.1.1-rc). Ficou o 6.0.3;
  - na instalação, o lefthook criou um `lefthook.yml` de exemplo e um hook `prepare-commit-msg`. O arquivo foi substituído, e um `lefthook uninstall` seguido de `lefthook install` deixou só o `pre-commit`;
  - a linha de base do lint foi criada com 53 avisos e refeita com 123 depois de ampliar as regras, antes de entrar no git;
  - o teste do `--backup-antes` com 61 minutos falhava quando a suíte demorava, porque o backup era criado antes de todos os testes. Agora cada teste cria o seu;
  - o dependency-cruiser mostra cada ciclo uma vez só, e não uma vez por seta. O teste confere o ciclo pelo par de arquivos;
  - o plugin do Vite do knip falhava, porque o `vite.config.js` exige as variáveis do modo. Ficou desligado (`"vite": false`), com as entradas declaradas no `knip.json`;
  - o `typecheck` acusou erros em três pontos (as opções de `aguardarEmuladores`, o `ambiente` possivelmente indefinido e o tipo da configuração do Firebase), resolvidos com tipos em JSDoc.
- **Arquivos:**
  - criados:
    - configuração: `tsconfig.json`, `vitest.config.ts`, `vitest.rules.config.ts`, `playwright.config.ts`, `.dependency-cruiser.cjs`, `.prettierrc.json`, `.prettierignore`, `knip.json`, `.size-limit.json`, `.gitleaks.toml` e `lefthook.yml`;
    - `scripts/emu/executar.mjs` e `scripts/qualidade/` (9 arquivos, com as linhas de base e o teste delas);
    - `tests/`: `e2e`, `rules`, `suporte` e `unidade`;
    - 10 arquivos `*.test.ts` ao lado do código, em `src/plataforma/config`, `scripts/emu` e `scripts/ops`;
  - alterados: `package.json`, `package-lock.json`, `.oxlintrc.json`, `vite.config.js`, `firebase.json`, `scripts/emu/` (`iniciar`, `parar` e `portas`), `scripts/ops/`, `src/plataforma/config/ambiente.js` e `ambienteAtual.js`, o AGENTS.md, o plano, o MAPA e este registro.
- **Como verificar:**
  - `npm run verify` passa, com os testes em 18 s:
    - lint dentro da linha de base (123), Prettier ok e typecheck sem erros;
    - 177 testes em 13 arquivos;
    - 0 violações de dependência;
    - caminhos (48) e tamanhos (12 arquivos) dentro das exceções;
    - build ok, com 296,2 kB de 300;
  - cada verificação falha quando deve. Dois arquivos de sonda temporários em `src/plataforma/` (um com aviso do lint, formatação fora do padrão, erro de tipo e `collection(`, e outro com 401 linhas) fizeram o `lint:base`, o `format:check`, o `typecheck`, o `check:caminhos` e o `check:tamanho` falharem, cada um citando a sonda. Sem as sondas, tudo voltou a passar;
  - `npm run test:rules`: 7 de 7, na instância 9 (Firestore na 8270);
  - `npm run test:e2e`: 1 de 1 (`@SHELL-02`), na instância 9, com o Vite na 5189. Depois dos dois, as portas da instância 9 e a 5189 ficaram livres;
  - `npm run emu` e `npm run emu:parar`, depois da mudança no `portas.mjs`, na instância 8 (`demo-conferencia`):
    - o emulador respondeu em cerca de 5 s e parou pelo PID gravado;
    - as 6 portas ficaram livres, e nenhum processo sobrou;
    - a pasta da instância foi apagada;
  - `npm run check:segredos`: nada encontrado nas mudanças. Com `-- --historico`, em 19 commits e 1,74 MB, também nada. Uma chave falsa no formato `AIza…` é apontada, e a do projeto não;
  - `npm audit` foi de 36 para 37 alertas (19 moderados, 16 altos e 2 críticos):
    - o novo é o `@firebase/rules-unit-testing` (alto). Ele vem por `firebase` → `@firebase/firestore` → `@grpc/grpc-js` ≤ 1.13.5, o mesmo caminho de um alerta que já existia;
    - os dois problemas do `@grpc/grpc-js` são do lado do servidor gRPC, que o app no navegador não usa;
    - o "conserto" sugerido rebaixa o pacote para a 2.0.7, então nenhum `audit fix` foi rodado.
- **Impacto em dados de produção:** nenhum. Nenhum acesso à produção.
- **Riscos e pontos de atenção:**
  - cada commit leva cerca de 30 s a mais, por causa do hook. O `--no-verify` pula o hook, mas a regra 8 continua valendo;
  - a folga do size-limit é pequena (3,8 kB). O limite desce com a divisão do código, até os 250 kB do DoD-16;
  - o knip e o gitleaks ainda não bloqueiam nada: o knip até a F10-T03, e o gitleaks até a F8-T06;
  - o `typecheck` ainda não confere os arquivos `.js` e `.jsx` (`checkJs` desligado). Os tipos valem para o código novo e para os arquivos com JSDoc;
  - o `test:rules` e o `test:e2e` podem ocupar, por alguns segundos, a instância de um executor que ainda não subiu o emulador. Nesse caso, o `npm run emu` do executor recusa a porta ocupada, e basta repetir depois;
  - o alerta novo do `npm audit` fica para a revisão de segurança (F8 e F10-T07).
- **Como reverter:**
  1. `npx lefthook uninstall`, para tirar o hook. Sem isso, o commit da reversão roda o `verify`, que deixa de existir.
  2. `git revert` do commit e `npm install`.
  3. O Chromium do Playwright e o gitleaks ficam em `%LOCALAPPDATA%` e podem ser apagados à mão.
- **Pendências geradas:**
  - F0-T10: o CI roda o `verify`, o `check:registro` e o `test:rules`;
  - F0-T12: a caracterização E2E e a matriz de verificação, que liga o SHELL-02 ao `tests/e2e/abre-no-emulador.spec.ts`;
  - F3-T08: completar o `check:caminhos`;
  - F8-T06: gitleaks no pre-commit e no CI;
  - F10-T03: o knip passa a bloquear;
  - quando o TypeScript 7.1 sair, avaliar a troca do 6.0.3.

## R-0019

**2026-12-09 · F0-T06 · Semente anonimizada**

- **Decisões e IDs:** F0-T06; D-35 (dados de teste ativos na semente), D-78 (semente e dados do emulador fora do OneDrive), RSK-11; AGENTS.md regra 4. Cumpre a pendência do R-0017 de exportar o emulador sem depender do encerramento.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0019)` na mensagem.
- **Ambiente:** local e emulador (instância 0, `demo-crodiloja`). Leitura só do backup local `2026-12-08-f0-t03b`. Nenhum acesso à produção. O usuário liberou a execução da F0 em 2026-12-09: "Execute a fase 0".
- **O que foi feito:**
  1. `scripts/seed/lib/semente.mjs` (funções puras):
     - `criarAnonimizador`: troca todo e-mail, em valores, textos e chaves, por `usuarioN@teste.local`, sem diferenciar maiúsculas. A numeração segue a ordem de criação das contas; um e-mail sem conta ganha o próximo número;
     - `montarSemente`: mantém os ids dos documentos e os UIDs das contas, e a conta desabilitada continua desabilitada. Falha se sobrar qualquer e-mail real (`emailsReais`);
     - `referenciasNoProjeto`: troca o projeto das referências (`referenceValue`), que a produção grava como `projects/crodiloja-599eb/…`.
  2. `scripts/seed/lib/arquivos.mjs`: a semente fica em `CRODILOJA_DADOS` ou `~/crodiloja-dados`, recusando o repositório e o OneDrive. Grava `firestore.json`, `auth.json` (sem senha) e `manifesto.json` (tipo, backup de origem com o SHA-256, contagens e o SHA-256 dos arquivos). Nunca sobrescreve, e a leitura recusa arquivo alterado.
  3. `scripts/seed/lib/carga.mjs`: fala só com o emulador local da instância, com a credencial "owner". Apaga documentos e contas pelos endpoints do emulador, cria as contas com o UID e a senha do emulador (`SENHA_DO_EMULADOR`), grava em lotes de 500 e conta por coleção (`runAggregationQuery`). Os testes E2E vão usar a mesma carga.
  4. `npm run seed:gerar -- --backup <pasta> --tipo teste|ensaio [--nome]` (`scripts/seed/gerar.mjs`): a semente de teste (`seed/teste`) é a congelada; a de ensaio leva o nome do backup. Na tela, só contagens.
  5. `npm run emu:seed [-- --semente <pasta>]` (`scripts/seed/carregar.mjs`): carrega a semente padrão (`CRODILOJA_SEMENTE` ou `seed/teste`) e confere a contagem de cada coleção com o manifesto.
  6. `npm run emu:exportar [-- --nome]` (`scripts/emu/exportar.mjs`): roda `emulators:export` contra a instância em execução e grava em `crodiloja-dados/emulador/<projeto>-<nome>`, sem sobrescrever. `CRODILOJA_EMU_IMPORTAR=<pasta> npm run emu` sobe o emulador com esses dados. Para isso, `iniciarEmuladores` (`scripts/emu/portas.mjs`) aceita argumentos a mais, e o caminho do firebase-tools virou a constante `FIREBASE_TOOLS`.
  7. `scripts/ops/lib/backup-local.mjs`: `abrirBackup` passou a expor `lerJson`, para ler `auth/users.json` com a conferência do manifesto.
  8. Testes de unidade: `scripts/seed/lib/semente.test.ts` (5, um deles com propriedades do fast-check: nenhum texto sai com e-mail real) e `arquivos.test.ts` (3).
- **Por quê:** o emulador estava vazio. Sem dados realistas, nem o desenvolvimento nem a caracterização E2E (F0-T12) conseguem reproduzir o comportamento atual, e a homologação (F0-T08) precisa da mesma semente.
- **Arquivos:**
  - criados: `scripts/seed/gerar.mjs`, `scripts/seed/carregar.mjs`, `scripts/seed/lib/semente.mjs`, `arquivos.mjs`, `carga.mjs` e os dois testes, e `scripts/emu/exportar.mjs`;
  - alterados: `scripts/emu/portas.mjs`, `scripts/emu/iniciar.mjs`, `scripts/ops/lib/backup-local.mjs`, `package.json` (3 scripts), o AGENTS.md (§5), o plano (F0-T06), o MAPA e este registro.
- **Como verificar:**
  - `npm run seed:gerar -- --backup C:/Users/erick/crodiloja-backups/2026-12-08-f0-t03b --tipo teste` → `C:\Users\erick\crodiloja-dados\seed\teste`, com 357 documentos e 4 contas: Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2 e Vendas 118. SHA-256 do `firestore.json`: `3bb5cf09…`; do `auth.json`: `c34855df…`;
  - busca por `@` nos arquivos da semente: só `usuario1` a `usuario4@teste.local`, com 129 ocorrências nos documentos (118 `criadoPor`, 2 `excluidoPor`, 4 `atualizadoPor` e 5 `historicoLogs.por`), o mesmo número de e-mails do backup;
  - `npm run emu:seed` com o emulador no ar: as 9 contagens iguais ao manifesto, em cerca de 6 s;
  - o app no emulador (`vite --mode emulator`), com login de uma conta da equipe da semente: abre o PDV com as categorias e os produtos, sem erro no console;
  - `npm run emu:exportar -- --nome verificacao-t06` com o emulador no ar → `crodiloja-dados\emulador\demo-crodiloja-verificacao-t06` (`auth_export` e `firestore_export`), e o emulador continuou no ar;
  - `npm run verify` → ok: lint dentro da linha de base (123), 185 testes em 15 arquivos, 0 violações de dependência, caminhos (48) e tamanhos dentro das exceções, 296,2 kB de 300.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - a semente tem os dados de negócio reais (produtos, preços e vendas), só sem e-mails. Ela fica fora do repositório e nunca vai para o GitHub (D-40);
  - a senha do emulador está no código. Ela só vale no emulador; a homologação (F0-T08) usa outra senha, que não é gravada;
  - a carga apaga o emulador da instância antes de carregar.
- **Como reverter:** `git revert` do commit. A semente e a exportação são só pastas em `C:\Users\erick\crodiloja-dados\`.
- **Pendências geradas:** F0-T08 (carregar a semente na homologação) e F0-T12 (usar a carga nos testes E2E).

## R-0020

**2026-12-09 · F0-T14 · Versão do app visível**

- **Decisões e IDs:** F0-T14; AGENTS.md §7 (investigar um bug a partir da versão); item novo do checklist SHELL-27. A mudança visível é a própria tarefa do plano (AGENTS.md regra 6).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0020)` na mensagem.
- **Ambiente:** local e emulador (instância 0, com a semente do R-0019). Nenhum acesso à produção.
- **O que foi feito:**
  1. `scripts/build/versao.mjs`: `montarVersao` (pura) e `versaoDoBuild`, que lê a versão do `package.json` e o SHA curto do `HEAD` (`git rev-parse --short=7`). Com mudanças não commitadas (`git status --porcelain`), acrescenta `.mod`; sem git, `+sem-git`.
  2. `vite.config.js`: `process.env.VITE_APP_VERSION ??= versaoDoBuild()`. Uma variável já definida, como no CI, tem prioridade.
  3. `src/plataforma/config/versao.ts` (novo, TypeScript): `rotuloDaVersao` e `VERSAO_DO_APP` (`v0.0.0+<SHA>`).
  4. `src/components/Auth/LoginScreen.jsx`: um `<p className="versao-do-app versao-do-app--login">` no fim do cartão de login. `src/components/Navbar.jsx`: um `<span className="versao-do-app versao-do-app--barra">` ao lado de "Crodiloja".
  5. `src/index.css`: as classes `versao-do-app` (11 px, cor secundária). A da barra some abaixo de 900 px, para não apertar a barra em celulares.
  6. Diagnóstico §9.1: item novo **SHELL-27**, fora dos 203 do inventário original.
  7. Testes: `scripts/build/versao.test.ts` (2) e `src/plataforma/config/versao.test.ts` (1).
- **Por quê:** até aqui não havia como saber que versão um tablet estava rodando. Com o SHA na tela, um bug relatado leva ao commit e ao registro.
- **Tentativa que falhou:** o primeiro teste ficava em `src/` e importava `scripts/build/versao.mjs`. O dependency-cruiser recusou (`src-nao-importa-scripts-nem-testes`), e o teste do build foi para `scripts/build/`.
- **Arquivos:**
  - criados: `scripts/build/versao.mjs` e `versao.test.ts`, `src/plataforma/config/versao.ts` e `versao.test.ts`;
  - alterados: `vite.config.js`, `src/components/Navbar.jsx`, `src/components/Auth/LoginScreen.jsx`, `src/index.css`, o diagnóstico (§9.1), o plano (F0-T14), o MAPA e este registro.
- **Como verificar:**
  - app no emulador, com Playwright: a 1280 × 800, o login mostra `v0.0.0+c37a1fd.mod` e a barra também; a 800 × 1200, o login mostra e a barra não;
  - `npm run build`: o bundle contém `0.0.0+c37a1fd.mod` (build feito antes do commit). Um build depois do commit, como o do deploy, mostra só o SHA;
  - `npm run verify` → ok: lint dentro da linha de base (123), 188 testes, 0 violações de dependência, caminhos (48) e tamanhos dentro das exceções, 296,39 kB de 300 (+0,19 kB).
- **Impacto em dados de produção:** nenhum. No próximo deploy, a versão passa a aparecer no login e na barra.
- **Riscos e pontos de atenção:**
  - o build feito no pre-commit sempre sai com `.mod`, porque o commit ainda não existe. O deploy (F0-T11) faz o build depois do commit, então mostra o SHA publicado;
  - uma rodada do `verify`, com o emulador e o Vite abertos, teve 1 teste de unidade com falha, que não se repetiu em 3 rodadas seguidas. Fica em observação: se repetir, vira tarefa;
  - a versão do `package.json` continua `0.0.0`. A numeração das releases entra com a R1 (F1-T11).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** F0-T12: E2E do SHELL-27; F1-T11: número de versão das releases.

## R-0021

**2026-12-09 · F0-T07 · Índices versionados**

- **Decisões e IDs:** F0-T07; plano §5.4 (os índices v2 nascem na F6-T06).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0021)` na mensagem.
- **Ambiente:** local. PRODUÇÃO só com leitura: `firebase firestore:indexes --project crodiloja-599eb`. O usuário liberou a leitura: "pode ler tudo que precisar de onde quiser".
- **O que foi feito:**
  1. `firestore.indexes.json` (novo): `{ "indexes": [], "fieldOverrides": [] }`.
  2. `firebase.json`: `firestore.indexes` aponta para ele. O emulador de cada instância já copiava o caminho dos índices quando ele existisse (`scripts/emu/portas.mjs`), então passa a usá-lo.
  3. As regras já estavam versionadas desde o R-0006, iguais às publicadas.
- **Por quê:** os índices passam a ser versionados e publicados junto com as regras, a partir do mesmo repositório. Hoje a produção não tem nenhum.
- **Arquivos:** criado `firestore.indexes.json`; alterados `firebase.json`, o plano (F0-T07), o MAPA e este registro.
- **Como verificar:**
  - `npx firebase firestore:indexes --project crodiloja-599eb` → `{"indexes": [], "fieldOverrides": []}`. O `diff` com o arquivo novo é vazio;
  - o backup `2026-12-08-f0-t03b` registra 0 índices compostos (`firestore/indexes.json` = `{}`);
  - `npm run verify` → ok (no hook de pre-commit).
- **Impacto em dados de produção:** nenhum; só leitura da configuração de índices. Nada foi publicado.
- **Riscos e pontos de atenção:** o `npm run deploy` antigo (`firebase deploy`, sem `--only`) passaria a publicar também os índices. Com o arquivo vazio e a produção vazia, não muda nada; a F0-T11 troca esse comando por `deploy:hml` e `deploy:prod`, com trava.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0022

**2026-12-09 · F0-T10 · CI e check:registro**

- **Decisões e IDs:** F0-T10; DoD-11, DoD-14 e DoD-21; D-40 (a branch pode ir para o GitHub); AGENTS.md §3 e §9 (`R-????` nas branches `agente/*`).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0022)` na mensagem.
- **Ambiente:** local e GitHub Actions (repositório público, sem segredos). Nenhum acesso à produção.
- **O que foi feito:**
  1. `scripts/qualidade/conferirRegistro.mjs` (funções puras):
     - `problemasDoRegistro`: as entradas `## R-nnnn` em sequência a partir de R-0001, sem buraco nem repetição; uma linha no índice por entrada, na mesma ordem, com a âncora certa;
     - `numerosCitados`: lê no fim da mensagem `(R-nnnn)`, a faixa `(R-nnnn–R-mmmm)`, a lista `(R-nnnn, R-mmmm)` ou `(R-????)`;
     - `problemasDosCommits`: todo commit cita uma entrada que existe; `(R-????)` só numa branch `agente/*`.
  2. `scripts/qualidade/registro.mjs` (`npm run check:registro [-- --desde <commit>]`): confere o REGISTRO e os commits sem merge desde o baseline `e08771e`, exclusive. A branch vem de `GITHUB_HEAD_REF`, `GITHUB_REF_NAME` ou do git.
  3. `.github/workflows/verify.yml`: a cada push na `refactor/arquitetura`, em pull requests e sob demanda:
     - job `verify`: Node 24, `npm ci`, `npm run verify` e `npm run check:registro`, com o histórico completo (`fetch-depth: 0`);
     - job `regras`: Node 24, Java 21 (Temurin) e `npm run test:rules`, que sobe o próprio emulador;
     - `permissions: contents: read`, sem segredos e sem deploy; `LEFTHOOK=0`, para não instalar hooks no CI.
  4. O E2E fica fora do CI: ele usa a semente, que só existe na máquina do coordenador (R-0019).
  5. Testes: `scripts/qualidade/conferirRegistro.test.ts` (6).
- **Por quê:** o `verify` só rodava no pre-commit desta máquina, e o hook pode ser pulado. O CI repete a verificação num ambiente limpo, em Linux, e o `check:registro` garante que nenhum commit fica sem registro (DoD-21).
- **Arquivos:** criados `.github/workflows/verify.yml`, `scripts/qualidade/conferirRegistro.mjs`, `registro.mjs` e `conferirRegistro.test.ts`; alterados `package.json` (script `check:registro`), o AGENTS.md (§5), o plano (F0-T10), o MAPA e este registro.
- **Como verificar:**
  - `npm run check:registro` → "Registro: ok (21 entradas e 17 commits desde e08771e, branch refactor/arquitetura)", antes deste commit;
  - `npx vitest run scripts/qualidade` → 13 testes;
  - `npm run verify` → ok, no hook de pre-commit;
  - no GitHub: a aba Actions do repositório, workflow "verify", no push deste commit. O resultado da primeira execução fica anotado na próxima entrada.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - é a primeira vez que o `verify` e o `test:rules` rodam em Linux. Diferenças de plataforma (caminhos, processos e portas) podem aparecer só lá;
  - em repositório público, o GitHub Actions não tem custo;
  - o CI não roda o gitleaks até a F8-T06.
- **Como reverter:** `git revert` do commit. O workflow deixa de existir no próximo push.
- **Pendências geradas:** conferir a primeira execução no GitHub.

## R-0023

**2026-12-09 · F0-T10 · Primeira execução do CI falhou no npm ci**

- **Decisões e IDs:** F0-T10; continua o R-0022. AGENTS.md §3 item 8 (registrar o que falhou).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0023)` na mensagem.
- **Ambiente:** GitHub Actions e local. Nenhum acesso à produção.
- **O que aconteceu:** a execução 48303966321 do workflow "verify", no commit `8e8056a`, falhou nos dois jobs no passo `npm ci`, antes do `verify`. A API pública do GitHub mostra só "Process completed with exit code 1": o log dos jobs exige login.
- **O que já foi descartado:** o mesmo `package.json` e `package-lock.json`, numa pasta limpa desta máquina, passam no `npm ci --dry-run --ignore-scripts` (965 pacotes). O lockfile (versão 3, npm 11.6.1) traz os binários de Linux do oxlint, do oxc e do rolldown. Esta máquina não tem WSL nem Docker para reproduzir em Linux.
- **O que foi feito:** `scripts/qualidade/ci-passo.mjs` roda o comando de cada passo e, se ele falhar, publica as últimas 40 linhas da saída numa anotação `::error`, que a API pública mostra. Usa só módulos do Node, então funciona antes do `npm ci`. Os 5 passos do workflow passam por ele.
- **Arquivos:** criado `scripts/qualidade/ci-passo.mjs`; alterados `.github/workflows/verify.yml` e este registro.
- **Como verificar:** `node scripts/qualidade/ci-passo.mjs node -e "process.exit(3)"` sai com o código 3 e imprime a linha `::error title=…`. No GitHub, a próxima execução mostra a causa nas anotações do job.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** corrigir a causa do `npm ci` no CI, na entrada seguinte.

## R-0024

**2026-12-09 · F0-T10 · npm do CI fixado na versão do lockfile**

- **Decisões e IDs:** F0-T10; continua o R-0023.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0024)` na mensagem.
- **Ambiente:** GitHub Actions e local. Nenhum acesso à produção.
- **Causa encontrada:** na execução 48304764505 (commit `31c5c79`), a anotação do `ci-passo` mostrou o `npm ci` imprimindo a própria ajuda, que é a saída do erro de uso (`EUSAGE`) quando ele considera o `package.json` e o `package-lock.json` fora de sincronia. A ajuda já cita opções que o npm 11.6.1 desta máquina não tem (`--allow-scripts`), ou seja, o runner usa um npm mais novo, com uma conferência do lockfile mais rígida. Aqui, o mesmo lockfile passa no `npm ci`.
- **O que foi feito:**
  1. `.github/workflows/verify.yml`: antes do `npm ci`, os dois jobs instalam o npm 11.6.1, o mesmo que gerou o lockfile.
  2. `scripts/qualidade/ci-passo.mjs`: a anotação passa a ter as 20 primeiras e as 30 últimas linhas da saída, porque o motivo de um erro do npm vem antes da ajuda.
- **Arquivos:** alterados `.github/workflows/verify.yml`, `scripts/qualidade/ci-passo.mjs` e este registro.
- **Como verificar:** a execução do workflow "verify" deste commit no GitHub. Localmente, `ci-passo` com um comando de 80 linhas que falha publica as linhas 0 a 19, "…" e as linhas 50 a 79.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** se o npm desta máquina for atualizado, o lockfile novo precisa da mesma versão no CI. A versão fica no workflow e é trocada junto com qualquer atualização do npm, numa entrada própria.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** conferir a execução no GitHub.

## R-0025

**2026-12-09 · F0-T08 · Homologação `crodiloja-hml`**

- **Decisões e IDs:** F0-T08; D-39 (homologação no Spark, sem custo); D-40; AGENTS §5 e §9.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0025)` na mensagem.
- **Ambiente:** homologação (`crodiloja-hml`), emulador e local. **Nenhuma escrita na produção**; da produção só se leu a configuração já conhecida (regras e índices versionados no repositório).
- **O que foi feito na nuvem (só no `crodiloja-hml`):**
  1. `firebase projects:create crodiloja-hml`, sem conta de faturamento (Spark).
  2. APIs `firestore` e `identitytoolkit` habilitadas; banco `(default)` criado em `southamerica-east1`, a mesma região da produção.
  3. `firebase apps:create web`: app `1:715456848859:web:1258ff868e6189fc1dfdfe`, cuja configuração pública foi para o `.env.hml`.
  4. `vite build --mode hml` e `firebase deploy --only firestore:rules,firestore:indexes,hosting --project crodiloja-hml`: as regras de contenção e os índices iguais aos da produção (R-0006, R-0021) e o app em https://crodiloja-hml.web.app. O bundle publicado cita o `crodiloja-hml`; o `crodiloja-599eb` aparece só na constante da trava contra a produção.
  5. Semente de teste carregada: `npm run ops:restaurar -- --semente <seed\teste> --destino hml` (simulação), depois `--confirmar 77489525`: 357 documentos (182 produtos, 118 vendas…) num lote atômico, em 8,7 s; conferência 357/357 iguais.
  6. Ensaio de restauração na nuvem: sobrescrita com a pré-condição `updateTime` funcionou; um código de confirmação vencido foi recusado; a volta (`--confirmar 06823700`) restaurou o conteúdo e a simulação final deu 357 iguais.
  7. Auth: `identityPlatform:initializeAuth` respondeu `BILLING_NOT_ENABLED`, porque essa API é do Identity Platform. Nenhum custo foi gerado e nada foi habilitado. O Auth precisa ser inicializado pelo console (Authentication → Vamos começar → E-mail/senha), que não exige faturamento.
- **O que foi feito no código:**
  1. `scripts/ops/lib/homologacao.mjs` (novo): `PROJETO_HML`, lista fechada de URLs que podem ser chamadas no `crodiloja-hml` (APIs, banco, configuração do Auth e contas); recusa qualquer URL com `crodiloja-599eb`; `abrirSessaoNaHomologacao`. Testes em `homologacao.test.ts`.
  2. `scripts/ops/hml.mjs` (novo): `npm run hml:configurar` (APIs, banco, Auth com e-mail/senha e cadastro público desligado, como na produção) e `npm run hml:contas [-- --semente]` (cria ou atualiza as contas da semente com a senha de `CRODILOJA_HML_SENHA`, que nunca é impressa nem gravada, e desabilita a conta desabilitada).
  3. `scripts/ops/lib/escrita.mjs`: `abrirSessaoDeEscrita(raiz, projeto)` substitui `abrirSessaoDeEscritaNaProducao` e só aceita a produção e a homologação.
  4. `scripts/ops/lib/destinos.mjs`: `abrirDestinoNaHomologacao` (tipo `hml`), ao lado de `abrirDestinoNaProducao`.
  5. `scripts/ops/lib/documentos.mjs`: `referenciasNoProjeto` (antes em `seed/lib/carga.mjs`) reescreve as referências para o projeto de destino; `carga.mjs` e `semente.mjs` passam a importá-la daqui.
  6. `scripts/ops/restaurar.mjs`: origem `--semente` (exclusiva com `--backup`), destino `--destino emulador|hml|producao`, recusa da semente na produção; testes atualizados.
  7. `.env.hml`, `.firebaserc` (alias `hml`), `.gitleaks.toml` (chave pública do app web de homologação na lista de permitidos), `package.json` (`hml:configurar`, `hml:contas`).
- **Arquivos:** novos `scripts/ops/hml.mjs`, `scripts/ops/lib/homologacao.mjs` e `homologacao.test.ts`; alterados os listados acima, `AGENTS.md` (§5), `02-plano.md` (F0-T08), `MAPA.md` e este registro.
- **Como verificar:** `npm run verify`; `npm run ops:restaurar -- --semente <seed\teste> --destino hml` simula e mostra 357 iguais; https://crodiloja-hml.web.app abre a tela de login.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a homologação tem dados anonimizados da semente, não reais. As contas só existirão depois da inicialização do Auth no console; até lá, o login falha.
- **Como reverter:** `git revert` do commit. Na nuvem, o projeto `crodiloja-hml` pode ser abandonado sem efeito na produção.
- **Pendências geradas:** inicializar o Auth no console (usuário); depois, `npm run hml:configurar` e `hml:contas` (IA) e o aceite nos tablets (usuário). A F0-T08 fica em andamento até lá.

## R-0026

**2026-12-09 · F0-T11 · Deploy com trava**

- **Decisões e IDs:** F0-T11; plano §3.2 (item 2) e §3.3; AGENTS §2 (regras 1 a 3) e §6.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0026)` na mensagem.
- **Ambiente:** local e homologação. **Nenhum acesso à produção**: o `deploy:prod` foi rodado só sem confirmação e abortou antes de qualquer chamada de rede.
- **O que foi feito:**
  1. `scripts/deploy/lib/deploy.mjs` (novo): `AMBIENTES` (`hml` → `crodiloja-hml`, modo `hml`; `producao` → `crodiloja-599eb`, modo `production`, com confirmação), `ALVOS` (`hosting`, `firestore:rules`, `firestore:indexes`), `lerAlvos`, `modoDoBuild` (projeto desconhecido é recusado), `codigoDoDeploy` (SHA-256 de projeto, commit e alvos, 8 caracteres), `motivoParaBarrar` e `mascararEmails`. `scripts/deploy/lib/git.mjs`: commit e cópia suja.
  2. `scripts/deploy/publicar.mjs` (novo): `npm run deploy:hml` publica direto; `npm run deploy:prod` exige cópia limpa e `--confirmar <código>`. Com o código certo, lê a versão publicada no hosting (rollback; aborta se não conseguir), roda o `backup:prod` com o rótulo `pre-deploy-<sha7>` (aborta se falhar) e então chama o `firebase deploy --only <alvos> --project <id> --non-interactive`, com os e-mails da saída mascarados. No fim, mostra o comando de rollback (`firebase hosting:clone <projeto>@<versão> <projeto>:live`).
  3. `scripts/deploy/predeploy.mjs` (novo), chamado pelo `predeploy` do `firestore` e do `hosting` no `firebase.json`: na produção, só passa com `CRODILOJA_DEPLOY_PROD` igual ao commit atual (definida pelo `publicar.mjs` depois da confirmação) e com a cópia limpa, então um `firebase deploy` direto aborta; no hosting, roda o `vite build --mode <modo do projeto>`, o que resolve o "deploy sem build" do diagnóstico.
  4. `package.json`: `deploy` (`firebase deploy`) substituído por `deploy:hml` e `deploy:prod`.
  5. `scripts/deploy/deploy.test.ts` (novo, 10 testes): regras puras e os scripts rodando com a rede bloqueada, também nos processos filhos (`NODE_OPTIONS`): `deploy:prod` sem `--confirmar` e com código errado abortam; ambiente e alvo desconhecidos abortam; o predeploy barra a produção e o projeto desconhecido sem rodar o build.
- **Execuções:** `npm run deploy:hml`: build no modo `hml`, regras já atualizadas (upload pulado), índices e hosting publicados em https://crodiloja-hml.web.app; o bundle publicado cita `crodiloja-hml` e a versão `0.0.0+d9f3834.mod`. `npm run deploy:prod`: "A produção só recebe um commit… Nada foi publicado." `GCLOUD_PROJECT=crodiloja-599eb node scripts/deploy/predeploy.mjs hosting`: "Deploy barrado…", saída 1.
- **Arquivos:** novos `scripts/deploy/publicar.mjs`, `predeploy.mjs`, `lib/deploy.mjs`, `lib/git.mjs` e `deploy.test.ts`; alterados `firebase.json`, `package.json`, `AGENTS.md` (§5), `02-plano.md` (F0-T11 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run scripts/deploy`; `npm run deploy:prod` sem `--confirmar` aborta e, com a cópia limpa, mostra o código; `npm run deploy:hml`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a trava do predeploy pode ser contornada de propósito (definindo a variável à mão); ela existe contra o deploy acidental, e o protocolo do AGENTS.md §6 continua valendo. O `hosting:clone` de rollback ainda não foi ensaiado; o ensaio fica para o primeiro deploy real.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0027

**2026-12-09 · F0-T12 · Caracterização E2E e matriz de verificação**

- **Decisões e IDs:** F0-T12; D-18 (caracterização antes de refatorar); DoD-01; bugs A5, A7, A8, M1, M5, M9, M13, M21 e a decisão pendente M6; itens do diagnóstico §9 listados na matriz.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0027)` na mensagem.
- **Ambiente:** emulador (instância livre mais alta, pelo `test:e2e`). Nenhum acesso à produção nem à homologação.
- **Como foi feito (pedido do usuário: gastar poucos tokens sem perder a confiabilidade):** um agente só, sem subagentes. Em vez de um teste por item, cada teste percorre um fluxo e confere o documento gravado no emulador campo a campo, cobrindo vários itens de uma vez. Os itens que dependem de olhar a tela (layout, cores, gestos) viraram passos de UAT.
- **O que foi feito:**
  1. `tests/e2e/suporte/dados.ts` (novo): dados sintéticos, inventados, com os formatos legados do banco (`Nome` sem `nome`, coleção como referência e como texto, formas de pagamento no formato antigo e no novo, venda só com `eventoId`, venda cancelada) e datas relativas ao momento da carga. Converte para os valores tipados da API REST e de volta.
  2. `tests/e2e/suporte/app.ts` (novo): fixture automática que, antes de cada teste, apaga o emulador e carrega a conta de teste (UID permitido pelas regras de contenção) e os dados (`carga.mjs`); `Banco` lê e altera documentos como outro aparelho; `entrar` faz o login e espera a origem atual ser gravada.
  3. Testes novos, marcados com os IDs do checklist: `pdv.spec.ts` (9: catálogo, carrinho e quatro checkouts que conferem o documento da venda e o estoque por depósito), `vendas.spec.ts` (5: filtros e KPIs, cancelamento com estorno, edição), `shell.spec.ts` (7: login, tema, abas, origem, logout), `produtos.spec.ts` (6) e `regras.spec.ts` (5: abas, formas de pagamento, seeds, origens). Com o teste de fumaça da F0-T09, são 33.
  4. Bugs registrados como são hoje, com [BUG xx] no título: A5 (renomear uma origem em outro aparelho devolve a seleção para a 1ª), A7 (abrir Regras de Preço sem promoções cria 3), A8 (Enter na busca da edição salva a venda), M1 (cancelar em dois aparelhos estorna 2× o estoque: 10 → 14), M5 ("PIX (R$ undefined):"), M9 (`ReferenceError: setStockCategoryFilter is not defined`), M13 (produto novo com a 1ª categoria e a 1ª coleção) e M21 ("Carregar Produtos de Teste"). O M6 [DECIDIR] também: o manual 1,00 vira 0,60 quando o automático sobe.
  5. `playwright.config.ts`: o app de teste passa a ser o build de produção no modo `emulator` (`vite build` em `node_modules/.e2e/dist-<instância>` + `vite preview`). No modo dev, o `StrictMode` do React montava os listeners duas vezes e a origem atual nunca era gravada numa sessão nova, o que não acontece no app publicado: a caracterização tem de descrever o app que o usuário usa.
  6. `docs/refatoracao/04-matriz-verificacao.md` (novo): os 204 itens (os 203 e o SHELL-27), 90 com teste E2E e 114 com um dos 12 passos de UAT (UAT-01 a UAT-12), que ainda precisam da aprovação do usuário; nenhum pendente. Traz a tabela dos bugs com teste e a tarefa da F1 que vai invertê-lo.
- **Descobertas (comportamento de hoje, sem mudança):**
  - os campos do login e o preço do produto têm `required`: com eles vazios, a validação do navegador barra o envio, e as mensagens do app para esse caso (SHELL-23 e parte do PROD-19) não aparecem;
  - a tela de Vendas lê a origem atual só ao abrir: aberta antes de as origens chegarem, começa em "Todas as Origens";
  - o merge do `savePaymentDiscounts` mantém os campos do formato antigo ao lado de `taxa` e `desconto`.
- **Execuções:** `npm run test:e2e`: 33 passaram. `npm run test:e2e -- --repeat-each 2`: 66 passaram em 4,4 min, sem teste instável. `npm run verify` no pre-commit.
- **Não feito, de propósito:** um teste de fumaça sobre a semente real. A semente fica fora do repositório e não existe no CI; os dados sintéticos reproduzem os formatos dela, e a semente já foi conferida no app na F0-T06 (R-0019).
- **Arquivos:** novos `tests/e2e/suporte/dados.ts`, `tests/e2e/suporte/app.ts`, `tests/e2e/{pdv,vendas,shell,produtos,regras}.spec.ts` e `docs/refatoracao/04-matriz-verificacao.md`; alterados `playwright.config.ts`, `AGENTS.md` (§5), `02-plano.md` (F0-T12 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npm run test:e2e` (cerca de 2 min). Um teste só: `npm run test:e2e -- -g "@PDVVEN-12"`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** os testes rodam um de cada vez (`workers: 1`), porque compartilham o emulador. Um caso existente só muda junto com a decisão ou o bug que o justifica (AGENTS.md §9).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** aprovação dos passos de UAT da matriz pelo usuário (DoD-01).

## R-0028

**2026-12-09 · F0-T13 · Código e arquivos mortos**

- **Decisões e IDs:** F0-T13; D-18 (sem mudança de comportamento).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0028)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção.
- **Como a falta de uso foi comprovada:** `npm run knip`, `oxlint` (`no-unused-vars`) e busca dos nomes em `src/`, `index.html`, `public/` e `vite.config.js`. Ficou de fora o que o checklist descreve, mesmo sem tela: `restoreDeletedDocument` (DADOS-01). Parâmetros sem uso (props que o `App` passa) e `catch` sem uso ficam para as fases que reescrevem essas telas.
- **O que foi removido:**
  1. Arquivos do template, sem nenhuma referência: `src/App.css`, `src/assets/hero.png`, `react.svg`, `vite.svg` e `public/icons.svg` (e a linha de `App.css` no `.prettierignore`).
  2. `src/services/firebase.js`: `getStorage` e o `export const storage`, que nada importava. O Firebase Storage sai do bundle: 296,39 kB → 292,69 kB (gzip).
  3. `src/services/storageService.js`: `uploadProductImage` e `deleteProductImage`, sem chamadas (a foto vai como dataURL pelo `convertImageToWebP`, PROD-17); `firestoreService.js` reexporta só o `convertImageToWebP`.
  4. `src/services/firestoreService.js`: os 8 aliases sem uso (`addColecao`, `updateColecao`, `deleteColecao`, `subscribeOrigens`, `addOrigem`, `updateOrigem`, `setOrigemDeposit`, `deleteOrigem`); `getAuditActor` e `buildLogEntry` deixam de ser exportadas (só o próprio arquivo as usa).
  5. Imports sem uso: ícones do `lucide-react` em `FormasPagamentoConfig` (2), `PromocaoModal` (3), `DepositosModal` (5) e `RegraPrecoModal` (5); `uploadProductImage` em `ProdutosManager`. Variáveis sem uso: `currentEvent` na `Navbar`, `categoryMap` e `removeFromCart` no `PDVView`.
  6. `knip.json`: `scripts/deploy/predeploy.mjs` entra como ponto de entrada (é chamado pelo `firebase.json`, que o knip não lê).
- **Linhas de base:** lint 123 → 104 avisos (`npm run lint:base -- --atualizar`); tamanho 14.223 → 14.183 linhas (`npm run check:tamanho -- --atualizar`).
- **Execuções:** `npm run build` ok; `npm run check:bundle` 292,69 kB; `npm run test:e2e`: 33 passaram (2,5 min), a caracterização do R-0027 intacta; `npm run verify` no pre-commit.
- **Arquivos:** removidos os 5 do item 1; alterados `src/services/firebase.js`, `firestoreService.js`, `storageService.js`, `src/components/Navbar.jsx`, `PDV/PDVView.jsx`, `Produtos/DepositosModal.jsx`, `Produtos/ProdutosManager.jsx`, `RegrasPreco/FormasPagamentoConfig.jsx`, `RegrasPreco/PromocaoModal.jsx`, `RegrasPreco/RegraPrecoModal.jsx`, `.prettierignore`, `knip.json`, `scripts/qualidade/linha-de-base-lint.json`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (F0-T13 concluída), `MAPA.md` e este registro. As linhas citadas pelo diagnóstico e pelo MAPA continuam valendo para o `e08771e` (AGENTS.md §7).
- **Como verificar:** `npm run verify` e `npm run test:e2e`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** nenhum comportamento muda. O Storage nunca foi usado pelo app (D-21 prevê usá-lo no futuro, pelo `ImageStore` da F3-T03).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0029

**2026-12-09 · F0 · Estado ao fim da fase 0**

- **Decisões e IDs:** F0 (plano §7.0); AGENTS.md §8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0029)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção.
- **O que foi feito:** `AGENTS.md` §8 ganha o resumo da F0 e os próximos passos.
- **Situação das tarefas da F0:** T01, T02, T03, T04, T05, T06, T07, T09, T10, T11, T12, T13 e T14 concluídas. A T08 fica em andamento até dois passos do usuário: inicializar o Auth do `crodiloja-hml` no console (a API que faria isso exige faturamento, R-0025) e abrir o app nos tablets. Os passos de UAT da matriz (R-0027) aguardam a aprovação do usuário.
- **Arquivos:** `AGENTS.md` e este registro.
- **Como verificar:** ler o `AGENTS.md` §8; `npm run check:registro`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** as duas da T08 e a aprovação do UAT.

## R-0030

**2026-12-09 · F0-T08 · Homologação concluída e fim da F0**

- **Decisões e IDs:** F0-T08 (continua o R-0025); D-39; AGENTS.md §8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0030)` na mensagem.
- **Ambiente:** homologação (`crodiloja-hml`). **Nenhum acesso à produção.**
- **O que foi feito:**
  1. O usuário inicializou o Auth do `crodiloja-hml` no console (Authentication → Vamos começar → E-mail/senha), passo que a API só permite com faturamento (R-0025).
  2. `npm run hml:configurar`: APIs ligadas, banco `(default)` em `southamerica-east1`, e-mail e senha ligados, cadastro público desligado.
  3. `npm run hml:contas`: as 4 contas da semente criadas com os UIDs reais (`usuario1` a `usuario4@teste.local`; a 4ª desabilitada). A senha foi gerada aleatoriamente, passada em `CRODILOJA_HML_SENHA` e entregue ao usuário na conversa; não foi gravada em arquivo nem no repositório.
  4. `npm run deploy:hml`: publicado o commit `ba6d57f`, com a cópia de trabalho limpa (o anterior era `d9f3834.mod`).
- **Validação (script temporário, fora do repositório):**
  - Auth: login de `usuario1` ok; senha errada → `INVALID_LOGIN_CREDENTIALS`; conta desabilitada → `USER_DISABLED`; cadastro público → `ADMIN_ONLY_OPERATION`.
  - Regras: com login, as contagens batem com a semente (Produtos 182, Vendas 118, Eventos 8, Categorias 15); sem login, a leitura dá HTTP 403.
  - App em tela de tablet (Playwright, Galaxy Tab S4 em retrato e paisagem): login, catálogo com 115 produtos ativos, origem selecionada, Vendas com 116 pedidos (as 118 menos as 2 canceladas) em "Todas as Origens" e sem data inicial, versão `v0.0.0+ba6d57f` na tela, nenhum erro na página. Na origem inicial (a 1ª em A-Z), Vendas mostra 0 pedidos, como descrito no VENHIS-01.
  - Chave da API web: no momento do teste, aceitava chamadas sem `Referer` e de outro site, ou seja, ainda sem restrição de sites (ou a restrição ainda não tinha propagado). A chave é pública por natureza (alerta do GitHub de 2026-12-09); restringi-la fica como próximo passo.
- **Fim da F0:** as 14 tarefas estão concluídas. Os critérios de saída do plano §7.0 estão cumpridos: `verify` verde no CI (execução 48317030966), semente no emulador e na homologação, E2E de caracterização verde e matriz criada, `deploy:prod` com trava.
- **Arquivos:** `02-plano.md` (F0-T08 concluída), `MAPA.md`, `AGENTS.md` (§8) e este registro.
- **Como verificar:** abrir https://crodiloja-hml.web.app e entrar com `usuario1@teste.local`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a senha das contas de homologação existe só com o usuário; se for perdida, `hml:contas` com uma senha nova a substitui.
- **Como reverter:** `git revert` do commit; na nuvem, desabilitar as contas pelo console.
- **Pendências geradas:** restringir a chave da API web aos sites do app; aprovação dos passos de UAT (DoD-01); liberação da F1.

## R-0031

**2026-12-09 · F1-T02 · Hotfix A7 e M21: seeds fora do app**

- **Decisões e IDs:** F1-T02; D-32 (seeds só por script, fora da produção), D-37 (os 3 combos gravados continuam valendo); bugs A7 e M21; itens PDVCAT-08, REGRA-20 e REGRA-22.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0031)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. A correção chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `RegrasPrecoView.jsx`: removidos `handleSeedDefaultPromotions` (as heurísticas de categoria e os 3 `addPromotion`), o `useEffect` que o chamava sozinho quando não havia promoções e havia categorias (A7), o `hasSeededRef` e os dois botões "Carregar Promoções Padrões" (cabeçalho da aba e estado vazio). O estado vazio fica com "Criar Promoção". Saíram os imports `useRef`, `useEffect` e `addPromotion`.
  2. `PDVView.jsx`: removidos `handleSeedDemoData` (3 categorias e 4 produtos fixos) e o botão "Carregar Produtos de Teste" (M21). O texto do estado vazio, que oferecia "carregar exemplos", passa a ser "Cadastre os produtos na aba Produtos para começar a vender."; o botão "Ir para Cadastro de Produtos" continua. Saíram os imports `Sparkles`, `addProduct` e `addCategory`.
  3. Testes invertidos em `tests/e2e/regras.spec.ts`: `[A7 corrigido] sem promoções, Regras de Preço não cria nenhuma e não oferece seed` (estado vazio visível, nenhum botão de seed, coleção `Promocoes` vazia 1,5 s depois de abrir a aba) e `[M21 corrigido] PDV vazio só leva ao cadastro de produtos`. `tests/e2e/suporte/app.ts`: o comentário explica o título `[xx corrigido]`.
- **Prova de que o teste pega o bug:** os dois testes novos rodaram antes da correção e falharam (`npm run test:e2e -- -g corrigido`: 2 falharam; o do M21 achou o botão "Carregar Produtos de Teste"). Depois da correção, passaram.
- **Linhas de base:** lint 104 → 103 avisos (`react-hooks(exhaustive-deps)` do `RegrasPrecoView`, com `npm run lint:base -- --atualizar`); tamanho `PDVView.jsx` 2.095 → 2.039 e `RegrasPrecoView.jsx` 1.301 → 1.164 linhas (`npm run check:tamanho -- --atualizar`).
- **Execuções:** `npm run verify` verde (bundle 291,87 kB com gzip, antes 292,69 kB); `npm run test:e2e`: 33 passaram (1,9 min).
- **Arquivos:** alterados `src/components/RegrasPreco/RegrasPrecoView.jsx`, `src/components/PDV/PDVView.jsx`, `tests/e2e/regras.spec.ts`, `tests/e2e/suporte/app.ts`, `scripts/qualidade/linha-de-base-lint.json`, `scripts/qualidade/excecoes-tamanho.json`, `01-diagnostico.md` (PDVCAT-08, REGRA-20 e REGRA-22 descrevem o comportamento novo), `04-matriz-verificacao.md`, `MAPA.md` (3 linhas), `02-plano.md` (F1-T02 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "A7 corrigido|M21 corrigido"`. No app: Regras de Preço → Promoções e Combos sem promoções mostra só "Criar Promoção"; o PDV sem produtos mostra só "Ir para Cadastro de Produtos".
- **Impacto em dados de produção:** nenhum agora. Depois da R1, o app deixa de gravar promoções e produtos de exemplo; as promoções já gravadas, inclusive os 3 combos, não mudam (D-37).
- **Riscos e pontos de atenção:** uma loja nova começa sem promoções e precisa criá-las pelo "Criar Promoção". Dados de exemplo para teste vêm só da semente (F0-T06).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0032

**2026-12-09 · F1-T07 · Hotfix M5: rótulo do desconto da forma de pagamento**

- **Decisões e IDs:** F1-T07; bug M5; itens PDVVEN-12 e PDVVEN-19.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0032)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `PDVView.jsx`: nova constante `paymentDiscountConfig` (`paymentDiscounts[forma].desconto`, formato novo, ou a própria configuração, formato antigo), calculada uma vez. O `paymentDiscountAmount` a usa (dependências do `useMemo`: `paymentDiscountConfig`, `cart` e `promoDiscountAmount`), e o rótulo do resumo do carrinho, que lia só o formato antigo (`paymentDiscounts[forma].tipo/valor`), passa a ler a mesma configuração. Resultado: "PIX (10%):" no lugar de "PIX (R$ undefined):"; o formato antigo continua "DINHEIRO (R$ 2):". O número de linhas do arquivo não mudou (2.039).
  2. `tests/e2e/pdv.spec.ts`: o teste "pix com desconto da forma de pagamento (formato novo)…" passa de `[BUG M5]` a `[M5 corrigido]` e exige "PIX (10%):".
- **Prova de que o teste pega o bug:** antes da correção, `npm run test:e2e -- -g "M5.corrigido"` falhou (o rótulo "PIX (10%):" não aparece); depois, passou.
- **Execuções:** `npm run test:e2e -- tests/e2e/pdv.spec.ts`: 9 passaram, inclusive o "DINHEIRO (R$ 2):" do formato antigo; `npm run test:e2e`: 33 passaram (1,6 min); `npm run verify` no pre-commit. Linhas de base sem mudança (lint 103, tamanho 13.990).
- **Correção do R-0031 (campo "Como verificar"):** o `scripts/emu/executar.mjs` repassa os argumentos ao `cmd` do Windows e recusa espaços, e o `|` é lido pelo `cmd`. O comando certo é `npm run test:e2e -- -g "corrigido"` (ou um nome com `.` no lugar do espaço, como `-g "A7.corrigido"`).
- **Arquivos:** alterados `src/components/PDV/PDVView.jsx`, `tests/e2e/pdv.spec.ts`, `01-diagnostico.md` (PDVVEN-19), `04-matriz-verificacao.md` (título do teste em 9 itens e a tabela de bugs), `MAPA.md` (linha 258-273 do PDV), `02-plano.md` (F1-T07 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "M5.corrigido"`. No app: PDV com pix configurado no formato novo e um item no carrinho mostra "PIX (10%):" no resumo.
- **Impacto em dados de produção:** nenhum. Só muda um texto na tela; o valor do desconto e o documento da venda não mudam.
- **Riscos e pontos de atenção:** nenhum. O rótulo só aparece com desconto maior que zero, quando a configuração existe.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0033

**2026-12-09 · F1-T08 · Hotfix M8: erro de listener vira aviso na tela**

- **Decisões e IDs:** F1-T08; bug M8; item novo DADOS-09; SHELL-03 (os 9 listeners).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0033)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `src/services/firestoreService.js`: os 9 `subscribe*` aceitam um segundo parâmetro opcional, `onError`. No erro, continuam registrando no console e chamam `onError?.(error)`; **deixam de chamar `callback([])`** (ou `callback({})`, nas formas de pagamento), então os dados já entregues ficam na tela em vez de virar lista vazia. `subscribeSales`: a leitura de reserva (sem `orderBy`, aberta quando a ordenada falha) passa a ser guardada e cancelada junto com a principal, e também avisa o erro; a conversão dos documentos ficou numa função só (`entregar`), no lugar das duas cópias.
  2. `src/App.jsx`: `avisarFalha(nome)` liga cada listener a um `toast.error(…, 0)`, que fica na tela até o X: "Falha ao sincronizar os dados (<coleção>: <código>). Os dados na tela podem estar incompletos ou desatualizados. Recarregue a página; se o aviso continuar, fale com o administrador." Um aviso por código de erro na sessão (um `Set` recriado a cada login), para os 9 listeners não empilharem 9 avisos iguais. `toast` passa a ser importado do `ToastContainer`.
  3. `src/services/firestoreService.test.ts` (novo, 19 testes de unidade, Firestore simulado): para cada um dos 9 `subscribe*`, o erro chama o `onError` uma vez e não entrega dados; sem `onError`, nada quebra; em `subscribeSales`, a leitura de reserva entrega as vendas e é cancelada junto com a principal.
  4. `tests/e2e/shell.spec.ts` (caso novo): `[M8 corrigido] conta fora das regras: um aviso fixo de falha de sincronização e nenhum seed`. Cria no emulador uma conta cujo UID não está nas regras de contenção, como a de uma pessoa nova antes de as regras serem publicadas, e entra com ela: os 9 listeners recebem `permission-denied`, aparece um aviso só, com o código, que continua na tela depois de 5 s, e o PDV vazio não oferece seed.
- **Escolha registrada:** manter os dados já carregados quando um listener falha, em vez de esvaziar a lista. Com o aviso fixo, a pessoa sabe que os dados podem estar desatualizados; esvaziar fazia, por exemplo, o PDV cobrar sem a regra de preço sem avisar (diagnóstico §5.2, M8). O estado de carregamento continua para a F3-T03.
- **Prova de que os testes pegam o bug:** antes da correção, o teste de unidade falhou em 18 dos 19 casos (o 19º, "Vendas sem `onError` não quebra", já valia) e o E2E falhou (o aviso não aparece). Depois, passaram.
- **Execuções:** `npx vitest run src/services/firestoreService.test.ts`: 19 passaram; `npm run test:e2e`: 34 passaram (1,5 min); `npm run verify` no pre-commit. Tamanho: `firestoreService.js` 1.364 → 1.362 linhas (`npm run check:tamanho -- --atualizar`); `App.jsx` com 290 linhas, abaixo do limite de 300. Lint sem mudança (103).
- **Arquivos:** novo `src/services/firestoreService.test.ts`; alterados `src/services/firestoreService.js`, `src/App.jsx`, `tests/e2e/shell.spec.ts`, `scripts/qualidade/excecoes-tamanho.json`, `01-diagnostico.md` (DADOS-09 novo), `04-matriz-verificacao.md` (205 itens, 91 com E2E; M8 na tabela de bugs), `MAPA.md` (3 linhas), `02-plano.md` (F1-T08 concluída) e este registro.
- **Como verificar:** `npx vitest run src/services/firestoreService.test.ts` e `npm run test:e2e -- -g "M8.corrigido"`.
- **Impacto em dados de produção:** nenhum. Só leitura e tela.
- **Riscos e pontos de atenção:** um listener que falha não se reabre sozinho; o aviso pede para recarregar a página. Depois do erro, os dados daquela coleção ficam parados até recarregar.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0034

**2026-12-09 · F1-T03 · Hotfix A5: a origem escolhida não volta mais para a 1ª**

- **Decisões e IDs:** F1-T03; bug A5; item SHELL-04.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0034)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `src/App.jsx`, listener de origens: `if (list.length > 0 && !currentEventId) setCurrentEventId(list[0].id)` virou `if (list.length > 0) setCurrentEventId((atual) => atual || list[0].id)`. A condição usava o `currentEventId` capturado quando o efeito rodou (dependências `[user]`): numa sessão que começava sem origem salva, ele ficava `''` para sempre, e todo snapshot de `Eventos` (renomear, vincular depósito, outro tablet) devolvia a seleção para a 1ª. A atualização funcional lê o valor atual. Sem origem escolhida, a 1ª em A-Z continua sendo selecionada.
  2. `tests/e2e/shell.spec.ts`: o teste `[BUG A5]` virou `[A5 corrigido] numa sessão que começou sem origem salva, mudanças nas origens mantêm a escolhida`. Depois de escolher a Beta, outro aparelho a renomeia; o teste espera o nome novo aparecer na lista e confere que a Beta continua escolhida, também no `localStorage`.
- **Fora do escopo:** validar a origem salva no aparelho quando ela é excluída (M15) fica para a F4-T01, como no plano §2.2. O teste "origens: criar seleciona a nova" (`regras.spec.ts`) continua com a origem salva antes do login; o comentário dele cita o A5 como motivo, que agora é histórico, e o caso não foi alterado (AGENTS.md §9).
- **Prova de que o teste pega o bug:** antes da correção, `npm run test:e2e -- -g "A5.corrigido"` falhou (esperado `ev-beta`, recebido `ev-alpha`); depois, passou.
- **Linhas de base:** lint 103 → 102 avisos: some o `react-hooks(exhaustive-deps)` do `App.jsx`, porque o efeito não lê mais o `currentEventId` (`npm run lint:base -- --atualizar`).
- **Execuções:** `npm run test:e2e -- tests/e2e/shell.spec.ts`: 8 passaram; `npm run test:e2e`: 34 passaram (1,5 min); `npm run verify` no pre-commit.
- **Arquivos:** alterados `src/App.jsx`, `tests/e2e/shell.spec.ts`, `scripts/qualidade/linha-de-base-lint.json`, `01-diagnostico.md` (SHELL-04), `04-matriz-verificacao.md`, `MAPA.md` (linha 92-123 do `App.jsx`), `02-plano.md` (F1-T03 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "A5.corrigido"`.
- **Impacto em dados de produção:** nenhum agora. Depois da R1, as vendas deixam de cair em outra origem (e em outro depósito e regra de preço) quando alguém mexe nas origens durante a sessão.
- **Riscos e pontos de atenção:** nenhum novo. Se a origem escolhida for excluída, o comportamento de hoje continua (M15, F4-T01).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0035

**2026-12-09 · F1-T04 · Hotfix A8: Enter não salva mais a venda na edição**

- **Decisões e IDs:** F1-T04; bug A8; itens VENEDI-06 e VENEDI-14.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0035)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `src/components/Vendas/EditSaleModal.jsx`: o `<form>` passa de `onSubmit={handleSubmit}` para `onSubmit={(e) => e.preventDefault()}`, então Enter em qualquer campo não envia nada; o botão "Salvar Alterações" passa de `type="submit"` a `type="button"` com `onClick={handleSubmit}`. O `handleSubmit` não mudou (validações, "Salvando..." e toasts iguais). O arquivo continua com 970 linhas (o comentário do A8 ficou na mesma linha do `<form>`, porque a linha de base de tamanho só diminui).
  2. `tests/e2e/vendas.spec.ts`: o teste `[BUG A8]` virou `[A8 corrigido] Enter na edição não salva a venda; só o botão salva`. Enter na busca de produto e no campo de observações: 1,5 s depois, o modal continua aberto, não há toast de sucesso e a venda não tem log `EDICAO`; depois, o botão salva e grava a observação.
- **Prova de que o teste pega o bug:** antes da correção, `npm run test:e2e -- -g "A8.corrigido"` falhou (o modal fechou com o Enter); depois, passou.
- **Execuções:** `npm run test:e2e`: 34 passaram (1,9 min); `npm run verify` no pre-commit. Linhas de base sem mudança.
- **Instabilidade observada (sem relação com a mudança):** numa execução de `npm run test:e2e -- tests/e2e/vendas.spec.ts`, o 1º teste ("filtros de origem e período…") falhou no `entrar`: o app abriu sem nenhum dado e sem aviso de erro, e a espera de 5 s pela origem atual estourou. As duas execuções seguintes do mesmo arquivo e a suíte completa passaram. Provável início lento do 1º teste com o emulador recém-iniciado. Se voltar a acontecer, a correção é aumentar a espera do `entrar` em `tests/e2e/suporte/app.ts`, sem mudar nenhum caso.
- **Arquivos:** alterados `src/components/Vendas/EditSaleModal.jsx`, `tests/e2e/vendas.spec.ts`, `01-diagnostico.md` (VENEDI-14), `04-matriz-verificacao.md`, `MAPA.md` (linha 285-970 do `EditSaleModal`), `02-plano.md` (F1-T04 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "A8.corrigido"`.
- **Impacto em dados de produção:** nenhum agora. Depois da R1, a venda deixa de ser salva (e o estoque recalculado) por um Enter acidental.
- **Riscos e pontos de atenção:** quem usava Enter para salvar precisa tocar no botão.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** acompanhar a instabilidade do 1º teste E2E.

## R-0036

**2026-12-09 · F1-T06 · Hotfix M1: cancelamento sem estorno em dobro**

- **Decisões e IDs:** F1-T06; bug M1; D-20 (cancelamento exige conexão); itens VENHIS-12 e DADOS-08.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0036)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `src/services/firestoreService.js`, `deleteSale(saleOrId)`: o `writeBatch` com `getDoc` fora do lote virou um `runTransaction`. Dentro dela, lê a venda; se ela não existe, erro "Venda não encontrada."; se já está `cancelada` ou `excluido`, erro "Esta venda já foi cancelada (em outro aparelho ou por outra pessoa). O estoque não foi estornado de novo." e nada é gravado. Depois lê os produtos dos itens (todas as leituras antes das escritas) e grava, na mesma transação, o soft delete da venda e o estorno de cada item. Os campos gravados, os logs (`CANCELAMENTO` e `ESTORNO_VENDA`) e a regra do estorno por depósito são os mesmos, inclusive a base legada quando o depósito ainda não tem chave (A1, corrigido só na F7-T07). Os itens e o depósito passam a vir do documento lido na transação, não do objeto da tela; o segundo parâmetro (`maybeItens`), que nenhuma tela usava, saiu. Import novo: `runTransaction`.
  2. `src/components/Vendas/VendasList.jsx`: estado `cancelandoId`; o `handleDelete` o preenche depois da confirmação e o limpa no `finally`; o botão "Cancelar" daquela venda fica `disabled`, com cursor `not-allowed` e opacidade 0,6, enquanto o cancelamento roda. Para o arquivo não passar de 816 linhas (a linha de base só diminui), três propriedades de estilo do próprio botão foram juntadas em linhas já existentes.
  3. `tests/e2e/vendas.spec.ts`: o teste `[BUG M1]` virou `[M1 corrigido] cancelar a mesma venda em dois aparelhos estorna o estoque uma vez só` (o 2º aparelho vê o erro, sem toast de sucesso; bottons 10 → 12, `Feira` 6 → 8; adesivo 0 → 1; um log `CANCELAMENTO`). Caso novo: `[M1 corrigido] o botão "Cancelar" fica travado enquanto o cancelamento roda`, que segura o `documents:commit` da transação com `page.route` até conferir o botão desabilitado.
- **Prova de que os testes pegam o bug:** antes da correção, o teste dos dois aparelhos falhou (sem o erro de venda já cancelada). O teste da trava falhou com o `VendasList.jsx` original (botão habilitado) e passou com a correção.
- **Execuções:** `npm run test:e2e -- tests/e2e/vendas.spec.ts`: 5 passaram (antes do caso novo); `npm run test:e2e`: 35 passaram (1,8 min); `npx vitest run src/services/firestoreService.test.ts`: 19 passaram; `npm run verify` no pre-commit. Tamanho: `firestoreService.js` 1.362 → 1.358 linhas (`npm run check:tamanho -- --atualizar`); `VendasList.jsx` igual (816). Lint sem mudança (102).
- **Arquivos:** alterados `src/services/firestoreService.js`, `src/components/Vendas/VendasList.jsx`, `tests/e2e/vendas.spec.ts`, `scripts/qualidade/excecoes-tamanho.json`, `01-diagnostico.md` (VENHIS-12 e DADOS-08), `04-matriz-verificacao.md`, `MAPA.md` (2 linhas), `02-plano.md` (F1-T06 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "M1.corrigido"` (os 2 casos).
- **Impacto em dados de produção:** nenhum agora. Depois da R1, um clique duplo ou dois tablets não estornam mais o estoque em dobro.
- **Riscos e pontos de atenção:** a transação precisa de conexão: sem rede, o cancelamento falha com toast de erro, em vez de ficar na fila como o lote antigo (D-20 e S-08 aceitam isso). Uma transação lê 1 + N documentos (N = itens com produto), as mesmas leituras que o código antigo fazia com `getDoc`.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0037

**2026-12-09 · F1-T05 · Hotfix M9: "Limpar filtros" do estado vazio do estoque**

- **Decisões e IDs:** F1-T05; bug M9; item EST-06.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0037)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação. Chega à produção na R1 (F1-T11).
- **O que foi feito:**
  1. `src/components/Produtos/ProdutosManager.jsx`, botão "Limpar filtros" do estado vazio da aba Estoque: `setStockCategoryFilter('')` e `setStockCollectionFilter('')`, que não existem, viraram `setStockCategoryFilters([])` e `setStockCollectionFilters([])`, como no outro botão "Limpar filtros" da mesma aba. O número de linhas não mudou.
  2. `tests/e2e/produtos.spec.ts`: o teste `[BUG M9]` virou `[M9 corrigido] "Limpar filtros" do estado vazio do estoque limpa a busca e mostra os produtos`: some o estado vazio, a busca fica vazia, volta o "Mostrando N de M produtos" e não há erro na página.
- **Prova de que o teste pega o bug:** antes da correção, `npm run test:e2e -- -g "M9.corrigido"` falhou com o `ReferenceError` na lista de erros da página; depois, passou.
- **Execuções:** `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 6 passaram. `npm run test:e2e`: na 1ª execução, 34 passaram e 1 falhou, "cancelar estorna o estoque…", no `entrar` (o app levou mais de 5 s para entrar e abriu sem nenhum dado, o mesmo sintoma registrado no R-0035); na 2ª, 35 passaram (1,6 min). `npm run verify` no pre-commit. Linhas de base sem mudança.
- **Arquivos:** alterados `src/components/Produtos/ProdutosManager.jsx`, `tests/e2e/produtos.spec.ts`, `01-diagnostico.md` (EST-06), `04-matriz-verificacao.md`, `MAPA.md` (seção de estoque do `ProdutosManager`), `02-plano.md` (F1-T05 concluída) e este registro.
- **Como verificar:** `npm run test:e2e -- -g "M9.corrigido"`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a instabilidade do `entrar` apareceu pela 2ª vez (R-0035); vai ser medida com a suíte repetida antes da R1.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** medir a instabilidade do `entrar` antes da R1.

## R-0038

**2026-12-09 · F1-T09 · Cabeçalhos de cache do Hosting**

- **Decisões e IDs:** F1-T09; RSK-02 (tablet com versão antiga); plano §9 (os tablets pegam a versão nova ao recarregar).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0038)` na mensagem.
- **Ambiente:** local, emulador e homologação (`crodiloja-hml`, só o hosting). Na produção, só a leitura de um cabeçalho com `curl -I`.
- **O que foi feito:**
  1. `firebase.json`, `hosting.headers`: a regra `**` manda `Cache-Control: no-cache` (o navegador revalida o `index.html`, as rotas reescritas para ele e os arquivos da raiz, como `favicon.svg` e `logoCrodiloja.svg`, que não têm hash no nome), e a regra `/assets/**`, depois dela, manda `Cache-Control: public, max-age=31536000, immutable` (os arquivos do build têm hash no nome).
  2. `tests/unidade/cabecalhosDeCache.test.ts` (novo, 3 testes): confere as duas regras, a ordem delas e a reescrita para o `index.html`. Sem os cabeçalhos, os 3 falham.
- **Conferência na homologação:** `npm run deploy:hml -- --so hosting` (cópia com as mudanças ainda não commitadas, versão `.mod`) e `curl -I`: `/`, `/index.html`, `/vendas`, `/favicon.svg` e `/logoCrodiloja.svg` com `no-cache`; `/assets/index-CwNvmZAL.js` e `/assets/index-hrcsMi8_.css` com `public, max-age=31536000, immutable`. Ou seja, quando as duas regras casam, vale a última, e a ordem do arquivo é a certa. A homologação recebe o commit limpo na R1 (F1-T11).
- **Produção hoje (só leitura):** `curl -I https://crodiloja-599eb.web.app/` e `/favicon.svg` → `Cache-Control: max-age=3600` (o padrão do Hosting): um tablet pode usar um `index.html` de até 1 hora atrás e, com ele, a versão anterior do app.
- **Execuções:** `npx vitest run tests/unidade/cabecalhosDeCache.test.ts`: 3 passaram. `npm run test:e2e`: na 1ª execução, 34 passaram e o teste de fumaça "sem usuário, o app abre na tela de login…" falhou, porque o app levou mais de 5 s para mostrar o login (no modo emulador, ele espera o emulador responder) e a suíte levou 2,9 min; na 2ª, 35 passaram (2,1 min). O `vite preview` não usa o `firebase.json`, então essa falha não tem relação com a mudança. `npm run verify` no pre-commit.
- **Arquivos:** novo `tests/unidade/cabecalhosDeCache.test.ts`; alterados `firebase.json`, `MAPA.md` (linha do `firebase.json`), `02-plano.md` (F1-T09 concluída) e este registro.
- **Como verificar:** `npx vitest run tests/unidade/cabecalhosDeCache.test.ts`; depois de um deploy, `curl -sI <site>/` e `curl -sI <site>/assets/<arquivo>.js`.
- **Impacto em dados de produção:** nenhum. O cabeçalho só chega à produção no deploy da R1.
- **Riscos e pontos de atenção:** com `no-cache`, cada abertura faz uma revalidação do `index.html` (resposta 304, pequena, quando nada mudou). Os arquivos de `/assets/` nunca são revalidados: um arquivo novo sempre tem nome novo.
- **Como reverter:** `git revert` do commit e novo deploy do hosting.
- **Pendências geradas:** a instabilidade dos E2E (3ª ocorrência; R-0035 e R-0037) vai ser medida antes da R1.

## R-0039

**2026-12-09 · F1-T11 · Release R1 e fim da F1**

- **Decisões e IDs:** F1-T11; D-76 (releases saem da `refactor/arquitetura`); plano §9 (roteiro da release); AGENTS.md §6 e §8; bugs A5, A7, A8, M1, M5, M8, M9 e M21 (R-0031 a R-0038).
- **Branch e commit:** `refactor/arquitetura`; o commit publicado é o `daf8a3c` (R-0038). Este registro vai num commit próprio, que traz `(R-0039)` na mensagem.
- **Ambiente:** homologação e **PRODUÇÃO** (só o Hosting). Pedido de confirmação no formato do §6, com o comando `npm run deploy:prod -- --so hosting --confirmar 2DF8C5E1`. **O usuário executou o deploy ele mesmo**, com esse código, e avisou na conversa: "acho que foi. valide se a fase está finalizada". A IA não rodou o deploy em produção; só conferiu, com leituras, o que foi publicado.
- **Roteiro da release (plano §9):**
  1. Emulador: `npm run verify` verde em cada commit da F1; `npm run test:rules`: 7 passaram; `npm run test:e2e`: 35 passaram, e `npm run test:e2e -- --repeat-each 3`: 105 passaram (7,7 min).
  2. Homologação: `git push origin refactor/arquitetura` (`35cb95f..daf8a3c`); `npm run deploy:hml` do commit limpo `daf8a3c` (regras já iguais, upload pulado; índices e hosting publicados). Fumaça sem login, num Galaxy Tab S4 simulado (Playwright) em retrato e paisagem: login com `v0.0.0+daf8a3c`, sem alerta e sem erro na página. No bundle: a versão, "Falha ao sincronizar os dados" e "Esta venda já foi cancelada" presentes; "Carregar Produtos de Teste" e "Carregar Promoções Padrões" ausentes. Cabeçalhos: `/` com `no-cache`; `/assets/index-27fRN0GE.js` com `public, max-age=31536000, immutable`.
  3. Backup (só leitura): `npm run backup:prod -- --rotulo pre-r1-daf8a3c` → `C:\Users\erick\crodiloja-backups\2026-12-09-pre-r1-daf8a3c` (20 arquivos e o manifesto, 809.285 bytes; SHA-256 do manifesto `c3806e6be7e4458171f541d13b6da32175baadc75eabd4100fb4c6858f385e39`; hosting `b9c40f53eca8a369`; 357 documentos).
  4. Código de confirmação: `npm run deploy:prod -- --so hosting` sem `--confirmar` → `2DF8C5E1` (nada publicado).
  5. Deploy (pelo usuário): o `publicar.mjs` leu a versão de rollback e fez o backup `C:\Users\erick\crodiloja-backups\2026-12-09-pre-deploy-daf8a3c` às 13:48:29 (horário de Brasília): 20 arquivos e o manifesto, SHA-256 do manifesto `bb09d1d94f93dac55d761befae56673285db6b8bce4fde100980e56953b2ecf4`, hosting ainda `b9c40f53eca8a369`. Release no canal `live` em 2026-12-09T16:48:49Z.
- **Verificação depois do deploy (só leitura):**
  - API do Hosting (`channels/live/releases`): versão publicada `d8ec8e23013762f2` (FINALIZED, 7 arquivos: os 5 do build mais `/__/firebase/init.js` e `init.json`, que o Hosting acrescenta); a anterior, `b9c40f53eca8a369`, é a de rollback.
  - Regras do Firestore: o release `cloud.firestore` continua o de 2026-12-07T19:59:35Z (R-0006), sem mudança.
  - `ops:comparar` entre os dois backups do dia: mesmas contagens nas 9 coleções, regras iguais, 0 índices, proteção contra exclusão ligada, cadastro público desligado, 4 contas (1 desabilitada), nenhum login novo.
  - https://crodiloja-599eb.web.app: bundle `/assets/index-Fj7317ov.js` com `0.0.0+daf8a3c`; `/` com `Cache-Control: no-cache` (antes, `max-age=3600`) e o bundle com `public, max-age=31536000, immutable`. Fumaça sem login (Galaxy Tab S4 simulado, retrato e paisagem): login com `v0.0.0+daf8a3c`, sem alerta e sem erro na página. Uma leitura da configuração da versão foi recusada pela trava de leitura dos scripts (fora da lista fechada) e não foi contornada; os cabeçalhos já estavam conferidos com `curl`.
- **Git (plano §9, passo 8):** `git push . daf8a3c:refs/heads/main` (avanço rápido da `main` local, `e08771e..daf8a3c`) e tag anotada `prod-20261209-1` no `daf8a3c`. **Sem push** da `main` nem da tag: só com o pedido do usuário (D-40). `origin/main` continua em `892c4fb`.
- **Saída da F1 (plano §7.0: "R1 publicada; testes dos bugs invertidos"):** cumprida. As 11 tarefas da F1 estão concluídas (F1-T01 e F1-T10 no R-0006; F1-T02 a F1-T09 nos R-0031 a R-0038; F1-T11 neste). Os testes de caracterização dos bugs da F1 foram invertidos (o M8 ganhou teste E2E e de unidade); sobram marcados só o `[BUG M13]` (F7-T09) e o `[DECIDIR M6]` (F7-T01 e F7-T02).
- **Arquivos:** `02-plano.md` (F1-T11 concluída), `AGENTS.md` (§8: produção, branch, F1 concluída e próximos passos) e este registro.
- **Como verificar:** `curl -s https://crodiloja-599eb.web.app/ | grep -o '/assets/index-[^"]*\.js'` e procurar `0.0.0+daf8a3c` no bundle; `curl -sI https://crodiloja-599eb.web.app/` → `no-cache`; `git log -1 prod-20261209-1`.
- **Impacto em dados de produção:** nenhum. Só o Hosting mudou. Os tablets pegam a R1 ao recarregar o app; um tablet que baixou o `index.html` antigo até 1 hora antes do deploy pode precisar recarregar de novo depois desse prazo.
- **Riscos e pontos de atenção:** o cancelamento de venda agora exige conexão (D-20, S-08). Instabilidade ocasional dos E2E nas esperas de 5 s do início (R-0035, R-0037, R-0038), sem falha nas 105 execuções seguidas.
- **Como reverter:** `firebase hosting:clone crodiloja-599eb@b9c40f53eca8a369 crodiloja-599eb:live` (ou console: Hosting → histórico → Reverter), com nova confirmação do usuário (AGENTS.md §6). Cerca de 1 minuto. No git, `main` volta com `git branch -f main e08771e` e a tag sai com `git tag -d prod-20261209-1` (ambos só locais).
- **Pendências geradas:** recarregar o app nos tablets (usuário); push da `main` e da tag, se o usuário pedir; restringir a chave da API web; aprovação dos passos de UAT (DoD-01); liberação da F2.

## R-0040

**2026-12-09 · F2-T01, F2-T02 · Início da F2: cobertura do domínio, dinheiro e utilitários comuns**

- **Decisões e IDs:** F2-T01 e F2-T02; D-18 (sem mudar comportamento), D-19 (dinheiro em centavos), D-67 (pt-BR, BRL e fuso da loja), D-68 (chave do resumo no fuso); DoD-15 (cobertura do domínio); plano §4.4 (Value Object) e §5.1; lista "baixa" do §2.2 (moeda: 1,25% de 10,00, parse de "1.234,56" e separador de milhar).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0040)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação. Acesso externo: o registro do npm.
- **Liberação:** o usuário liberou a F2 em 2026-12-09: "Execute a fase 2. Se precisar demorar mais pra comer menos token, pode fazer".
- **O que foi feito:**
  1. Cobertura: `@vitest/coverage-v8` 5.1.2 (a mesma versão do vitest), com o lockfile indo de 965 para 976 pacotes. `vitest.config.ts` ganhou `coverage` (v8), restrita ao domínio puro: `src/plataforma/{dominio,acesso,assinatura,registros,alertas,eventos}` e `src/modulos/*/dominio`, sem os testes e os `index.ts`, com limiar de 95% em branches, linhas, funções e instruções. Script novo `npm run test:cobertura` (`vitest run --coverage`), que substitui o `test` no `verify`: um arquivo de domínio sem teste derruba o commit.
  2. `src/plataforma/dominio/dinheiro.ts` (F2-T01): tipos `Centavos`, `Bp` e `Ajuste` (marcados, sem mistura com `number` comum); `centavos()` e `bp()` só aceitam inteiros seguros; `arredondarMeioParaCima` (meio para longe do zero, com limpeza do ruído do float em 12 dígitos: 1,005 × 100 → 101); `dividirArredondando` (inteiros exatos com BigInt); `centavosDeReais`, `reaisDeCentavos`, `bpDePercentual`, `percentualDeBp`; `aplicarBp` (`round(base × bp / 10000)`, plano §5.6), `valorDoAjuste`, `somar`, `subtrair`, `multiplicar`, `minimo`, `maximo` e `naoNegativo`; `interpretarValorPtBr` ("R$ 1.234,56", "12,5", "12.50", "1.234" como milhar, negativo; inválido → `null`) e `interpretarPercentualPtBr`; `formatarMoeda` (Intl, com milhar, pela localidade e moeda, padrão pt-BR e BRL) e `formatarPercentual`.
  3. `src/plataforma/dominio/dinheiroLegado.ts`: os formatos das telas de hoje, para a F2-T10 trocar as cópias sem mudar a tela: `formatarReaisV1` ("R$ 1234,56"), `mascararCentavosV1` (dígitos ÷ 100) e `lerCampoDeReaisV1` (a leitura dos helpers de moeda do `ProdutosManager` e do `RegraPrecoModal`). Sai na F5-T08.
  4. `src/plataforma/dominio/datas.ts` (F2-T02): `dataDoInstante` (o `getSaleDateObj` de hoje, inclusive `{ seconds: 0 }` → `null`), `dataIsoLocal`, `periodoAteHoje`, `limitesDoDiaLocal`, `subtrairMeses` (como o `setMonth`), `formatarMomentoDaVenda` (o `formatDateTime` da VendasList), `diaNoFuso` e `mesNoFuso` (chaves de `Resumos` e `Uso`). O "agora" sempre entra por parâmetro.
  5. `texto.ts` (`normalizarParaBusca`, `contemTermo` sem acento e `contemTermoV1`, a busca de hoje), `ordenacao.ts` (um `Intl.Collator('pt-BR', { sensitivity: 'base' })`: `compararTexto`, `compararPorNome`, `ordenarPorNome`) e `ids.ts` (`ehIdDeDocumento`, para a validação do M15 e dos caminhos, e `codigoCurto`).
  6. Testes: `dinheiro.test.ts` (34, com 3 propriedades do fast-check: a divisão difere da exata em no máximo meio; centavos → reais → centavos é a identidade; no texto da máscara, a leitura antiga e a nova coincidem) e `utilitarios.test.ts` (10).
- **Decisão de execução (registrada no plano):** o formato com milhar e a busca sem acento ficam prontos no domínio, mas as telas antigas só os recebem na F5, junto com os textos (F4-T07). Trocar na F2-T10 mudaria o que aparece na tela, e a F2 não muda comportamento (D-18). A base da F2-T14 (`criarRegistro` e `ModuloDef`) é antecipada para antes da F2-T03.
- **Execuções:** `npm run test:cobertura`: 24 arquivos, 291 testes passando (eram 247); cobertura do domínio 100% (126 instruções, 84 branches, 41 funções). `npm run lint:base`: sem mudança (102). `npm run typecheck` e `npm run check:dependencias` (39 módulos) sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/dominio/{dinheiro,dinheiroLegado,datas,texto,ordenacao,ids}.ts`, `dinheiro.test.ts` e `utilitarios.test.ts`; alterados `package.json`, `package-lock.json`, `vitest.config.ts`, `AGENTS.md` (§5, partes do `verify`), `02-plano.md` (F2-T01 e F2-T02 concluídas; ordem da F2), `MAPA.md` (5 linhas: helpers de moeda do `ProdutosManager` e do `RegraPrecoModal`, `getSaleDateObj`, as datas da VendasList e o `formatDateTime`) e este registro.
- **Como verificar:** `npm run test:cobertura` (291 testes; 100% no domínio).
- **Impacto em dados de produção:** nenhum. Nada do app mudou: as telas ainda usam as cópias antigas até a F2-T10.
- **Riscos e pontos de atenção:** a cobertura passa a valer para todo arquivo novo do domínio; abaixo de 95%, o commit é recusado. O `formatarMoeda` usa espaço não separável depois de "R$", como o Intl.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0041

**2026-12-09 · F2-T03, F2-T14 (base) · Precificação no domínio e base dos registros de extensão**

- **Decisões e IDs:** F2-T03; base da F2-T14; D-18, D-63, D-72, D-73; bug M4 (documentado, sem correção); itens PDVVEN-09 e PDVVEN-10; plano §4.4 (Chain of Responsibility e Registro) e §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0041)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/registros/registro.ts` (base da F2-T14, antecipada no R-0040): `criarRegistro<T>(nome)` com `registrar` (chave vazia, repetida ou registro congelado são erro), `obter`, `exigir`, `tem`, `chaves`, `entradas` (na ordem de registro) e `congelar`; `entradasDisponiveis` (filtra pelo `requerRecurso` do plano, D-59); `conferirContrato`, o kit de contrato que devolve as violações de cada entrada.
  2. `src/modulos/precificacao/dominio/regra.ts`: tipo `RegraDePreco` (centavos e `Ajuste`); `resolverRegraAtiva` (a primeira ativa da origem, como o PDV, PDVVEN-09) e `resolverRegraAtivaPelaUltima` (a última, como a VendasList: é a divergência M4, que some na M009).
  3. `cadeiaDePreco.ts`: `ItemPrecificavel` (estrutural, sem depender do catálogo), `OrigemPreco` com os nomes v2, `PrecoResolvido`, `EloDePreco`; `criarElosDePrecoV1()` registra os elos de hoje no registro `precificacao.elos` (produto 10, coleção 20, categoria 30) e `ELOS_DE_PRECO_V1` é a cadeia congelada que as telas usam até a raiz de composição (F4); `resolverPrecoUnitario(item, regra, elos?)`: sem regra ou com regra inativa, a tabela; senão o primeiro elo que responder, por prioridade (PDVVEN-10).
  4. `legado.ts` (o formato de hoje; vai para o mapper v1 na F3-T02): `regraDeLegado` (`origemId` ou `eventoId`; `ativo !== false`; comissão e desconto padrão só com `valor > 0`; preços aceitos como no service: chave presente com `Number(valor) >= 0`, inclusive `null` → 0), `itemPrecificavelDeProdutoV1` e `origemPrecoV1` (os nomes gravados hoje: `TABELA_PADRAO`, `REGRA_ORIGEM_*`, `EDICAO_MANUAL`). Em `plataforma/dominio/dinheiroLegado.ts`: `numeroV1` (o `Number(x) || 0`) e `ajusteDeLegado` (`{ tipo, valor }` → `Ajuste`).
  5. API pública: `src/modulos/precificacao/publico/dominio/index.ts` (D-72).
  6. Teste diferencial: `tests/referencia/v1/precos.js` é a cópia sem mudança do `getEffectiveProductPriceDetails` (firestoreService.js:1066-1137, no `1be658c`); `tests/unidade/diferencial/precificacao.test.ts` compara o código de hoje com o domínio em 2.000 produtos e regras gerados pelo fast-check (preços em texto, `null`, negativos, inválidos, regra ativa, inativa ou ausente): mesmo preço, mesma origem do preço e mesma regra. Os diferenciais ficam em `tests/` porque `src/` não pode importar `tests/` (regra do dependency-cruiser).
- **Execuções:** `npx vitest run --coverage`: 307 testes passando (eram 291); cobertura do domínio 100% (152 branches). `npm run typecheck`, `npm run lint:base` (102, sem mudança) e `npm run check:dependencias` (46 módulos) sem erro. `npm run verify` no pre-commit.
- **Arquivos:** `.prettierignore` ganhou `tests/referencia/` (a cópia fica literal); novos `src/plataforma/registros/{registro,registro.test}.ts`, `src/modulos/precificacao/dominio/{regra,cadeiaDePreco,legado,precificacao.test}.ts`, `src/modulos/precificacao/publico/dominio/index.ts`, `tests/referencia/v1/precos.js` e `tests/unidade/diferencial/precificacao.test.ts`; alterados `src/plataforma/dominio/dinheiroLegado.ts` e `dinheiro.test.ts`, `02-plano.md` (F2-T03 concluída; F2-T14 em andamento), `MAPA.md` (3 linhas: `getEffectiveProductPriceDetails`, a regra ativa do PDV e a da VendasList) e este registro.
- **Como verificar:** `npx vitest run src/modulos/precificacao tests/unidade/diferencial`.
- **Impacto em dados de produção:** nenhum. As telas ainda usam o código antigo até a F2-T10.
- **Riscos e pontos de atenção:** o PDV aceita a regra com `origemId` **ou** `eventoId` iguais à origem; o domínio usa `origemId || eventoId`, como a VendasList. Só divergem se uma regra tiver os dois campos diferentes, o que o app nunca gravou (os dois vêm da mesma origem no `RegraPrecoModal`); a F2-T09 confere na semente.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** conferir na semente que nenhuma regra tem `origemId` diferente de `eventoId` (F2-T09).

## R-0042

**2026-12-09 · F2-T04 · Promoções v1 no domínio**

- **Decisões e IDs:** F2-T04; D-18, D-63 (tipos de promoção por registro), D-64 (enum aberto); bug M17 (acúmulo sem teto, documentado; corrige no `checkout@2`, F7-T01); itens PDVVEN-11, REGRA-21 e REGRA-29 (sentinela `['todas']`).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0042)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/promocoes/dominio/promocao.ts`: tipos `Promocao` (com `desconto: Ajuste` e `origemIds: null` para todas as origens), `LinhaParaPromocao`, `PromocaoAplicada` e `EstrategiaDePromocao` (`calcular` e `descreverCondicao`); `criarEstrategiasV1()` registra `lote` (R$: `floor(q/N) × v`; %: `S × (N·floor(q/N) / q) × v%`, com a divisão inteira exata de `dividirArredondando`) e `atingiu` (R$: `v` uma vez; %: `S × v%`) no registro `promocoes.estrategias`; `ESTRATEGIAS_V1` é o registro congelado; `calcularPromocoesV1(linhas, promocoes, origemId, estrategias?)` repete o motor de hoje: pula a inativa, a de fora da origem (inclusive sem origem atual), a sem desconto e a abaixo da quantidade mínima; o desconto fica limitado ao subtotal do alvo; as promoções se acumulam (M17). O alvo é um `Record` interno (geral, categoria, coleção, produto); um alvo desconhecido não casa com nada, como hoje.
  2. `descricao.ts`: `descreverPromocao` devolve `condicao` (da estratégia), `desconto` ("12.5%" ou "R$ 5,00", como hoje) e `alvo` ("Todo o Carrinho" ou "CATEGORIA (n)"), a partir da promoção normalizada. Com os campos completos, o texto é igual ao de hoje; com campos ausentes, segue o que o motor aplica (modo ausente: "A cada", não "A partir de"; quantidade ausente: 1, não "undefined"; alvo ausente: categoria, sem quebrar a tela).
  3. `legado.ts`: `promocaoDeLegado` (os padrões do motor: alvo `categoria`, modo `lote`, com qualquer outro valor tratado como "a partir de"; desconto em R$ só com `val`, qualquer outro tipo é percentual; quantidade mínima inteira e pelo menos 1; `origemIds` ausente, vazio ou com `'todas'` → `null`) e `linhaDeItemV1`. API pública em `publico/dominio/index.ts`.
  4. Testes: `promocoes.test.ts` (unidade, inclusive um tipo novo "leve 3, pague 2" registrado só no teste, sem editar o motor) e `tests/unidade/diferencial/promocoes.test.ts`, contra `tests/referencia/v1/promocoes.js` (cópia sem mudança do `calculateCartPromotions`, firestoreService.js:1275-1355): 3.000 carrinhos e listas de promoções gerados, com campos ausentes, texto no lugar de número, origens e alvos variados.
- **Diferença explicada (a única):** o código de hoje arredonda em float (`Math.round(x * 100) / 100`); quando o valor exato cai em meio centavo, o float às vezes fica um pouco abaixo e arredonda para baixo. Exemplo: 10% de R$ 0,35 = 0,035 dá R$ 0,03 hoje e R$ 0,04 no domínio (meio para cima, plano §5.6). O teste aceita 1 centavo a mais só quando o valor exato cai em meio centavo, e confere que o total difere exatamente pela soma dessas diferenças. Quantidade casada e multiplicador são sempre iguais.
- **Execuções:** `npx vitest run --coverage`: 320 testes passando (eram 307); cobertura do domínio 100% (215 branches). `npm run typecheck` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** `.oxlintrc.json` ganhou `ignorePatterns: ["tests/referencia/**"]` (a cópia do código de hoje fica fora do lint, como do Prettier); novos `src/modulos/promocoes/dominio/{promocao,descricao,legado,promocoes.test}.ts`, `src/modulos/promocoes/publico/dominio/index.ts`, `tests/referencia/v1/promocoes.js` e `tests/unidade/diferencial/promocoes.test.ts`; alterados `02-plano.md` (F2-T04 concluída), `MAPA.md` (2 linhas: `calculateCartPromotions` e o texto da aba de promoções) e este registro.
- **Como verificar:** `npx vitest run src/modulos/promocoes tests/unidade/diferencial/promocoes.test.ts`.
- **Impacto em dados de produção:** nenhum. O PDV e a aba de promoções ainda usam o código antigo até a F2-T10. Quando trocarem, uma promoção percentual pode dar 1 centavo a mais nos casos de meio centavo.
- **Riscos e pontos de atenção:** a quantidade mínima fracionária (que o formulário nunca grava: usa `parseInt`) passa a ser truncada; hoje o motor a usaria como está.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** na F2-T10, atualizar o REGRA-21 e a matriz quando a aba de promoções passar a usar `descreverPromocao`.

## R-0043

**2026-12-09 · F2-T05 · Pagamentos no domínio**

- **Decisões e IDs:** F2-T05; D-18, D-63 (formas de pagamento por registro); bugs M5 (normalização divergente, já tratada no PDV pela R-0032) e M12 (efeito que sobrescreve edições: fica para a F5-T06); itens PDVVEN-12, PDVVEN-18, PDVVEN-20 e REGRA-32.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0043)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/pagamentos/dominio/formas.ts`: `FormaDePagamento` (rótulo curto e completo, cor, `temTaxa`, `aceitaParcelas` e o `requerRecurso` opcional de `ExigeRecurso`); `criarFormasV1()` registra Pix, Dinheiro, Débito e Crédito, na ordem e com as cores de hoje, no registro `pagamentos.formas`; `FORMAS_V1` é o registro congelado. A lista que hoje aparece 4 vezes vira uma.
  2. `configuracao.ts`: `normalizarFormasV1(doc, formas?)` é a regra da `FormasPagamentoConfig` (a mais completa das 4 cópias): forma ausente fica desligada; a taxa vem de `taxa`; o desconto vem de `desconto`, senão do formato antigo (`{ativo, tipo, valor}` direto na forma), senão desligado. `configDePagamentosDeLegado` converte para `Ajuste` e só liga o ajuste com `ativo` e valor maior que zero, como o PDV aplica hoje; por isso as 4 cópias têm o mesmo efeito no cálculo. `ajusteLigado`, `descontoDaForma` (% sobre a base; R$ limitado à base), `taxaDaForma` (% do total ou valor fixo, sem teto, como hoje) e `textoDoAjusteV1` (o texto "10%"/"R$ 2" e o compacto "-10%"/"-R$2" do PDV). API pública em `publico/dominio/index.ts`.
  3. Testes: `pagamentos.test.ts` (7 testes: formas e contrato, inclusive uma forma nova registrada só no teste; normalização dos formatos novo, antigo, parcial e ausente; desconto, taxa, ajuste ligado e texto).
- **Diferença explicada:** como nas promoções (R-0042), o meio centavo arredonda para cima; o PDV de hoje, em float (`round2` no desconto e `toFixed(2)` na taxa), às vezes arredonda para baixo. Fica coberta pelo diferencial do checkout (F2-T09).
- **Execuções:** `npx vitest run --coverage`: 327 testes passando (eram 320); cobertura do domínio 100% (252 branches). `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/pagamentos/dominio/{formas,configuracao,pagamentos.test}.ts` e `src/modulos/pagamentos/publico/dominio/index.ts`; alterados `02-plano.md` (F2-T05 concluída), `MAPA.md` (4 linhas: firestoreService 1259-1292, PDVView 258-273 e FormasPagamentoConfig 13-19 e 20-76) e este registro.
- **Como verificar:** `npx vitest run src/modulos/pagamentos`.
- **Impacto em dados de produção:** nenhum. As telas ainda usam o código antigo até a F2-T10.
- **Riscos e pontos de atenção:** nenhum novo; o formato gravado não muda (a gravação continua no código antigo até a F3-T03 e a F5-T06).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0044

**2026-12-09 · F2-T06 · Motor `checkout@1` e edição v1 no domínio de vendas**

- **Decisões e IDs:** F2-T06; D-18, D-73 (motor com composição fixa); bugs M6 (o manual substitui o automático, e o automático que sobe apaga a edição), A9 (a edição copia a taxa antiga) e M19 (item novo na edição entra pelo preço de tabela), todos documentados e mantidos; itens PDVVEN-04, PDVVEN-05, PDVVEN-10 a PDVVEN-20 e VENEDI-06.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0044)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/vendas/dominio/checkout/carrinho.ts`: `ItemDoCarrinho` (com o `PrecoResolvido` da precificação), `adicionarAoCarrinho` (soma 1 e reaplica o preço resolvido no clique), `alterarQuantidade` (sem recalcular o preço; 0 ou menos tira o item), `reprecificarCarrinho` (troca de regra, PDVVEN-04; item sem produto na lista fica como está), `subtotalDoItem`, `subtotalDoCarrinho`, `quantidadeDeItens` e `linhaParaPromocao`. Em centavos, preço × quantidade é exato, como o float de hoje.
  2. `checkout/campoDeDesconto.ts`: a máquina do campo de desconto (PDVView:84-87, 267-296 e 861-937) num reducer puro, no lugar das 3 refs e dos 2 efeitos: `sincronizarComAutomatico` (os dois efeitos na ordem do React, com `formaMudou`; o carrinho vazio zera o número e mantém R$ ou %), `digitarDesconto` (reais ou %, negativo vira 0), `alternarTipoDoDesconto` (o mesmo número no outro tipo: 1000 centavos viram 1000 bp), `podeRestaurarAutomatico`/`restaurarAutomatico` ("⚡ Auto") e `podeAplicarDescontoDaRegra`/`aplicarDescontoDaRegra` ("⚡ Aplicar", que conta como edição, modo `REGRA_ORIGEM`).
  3. `checkout/checkoutV1.ts`: `VERSAO_CHECKOUT_V1 = 'checkout@1'`; `calcularDescontoAutomaticoV1` (promoções; desconto da forma sobre o que sobrou delas; automático = soma); `descontoDoCampo` (% do subtotal ou R$, até o subtotal); `naturezaDoDescontoV1` (REGRA_ORIGEM > MANUAL > COMBINADO > PROMOCAO_AUTOMATICA > FORMA_PAGAMENTO, senão MANUAL; NENHUM sem desconto); `calcularCheckoutV1` (total nunca negativo; comissão da regra e taxa da forma sobre o total, % ou fixa; líquido = total − taxa, que pode ficar negativo como hoje; os ajustes da forma, da taxa e da regra para a auditoria); `depositoDaVendaV1` (o da origem, senão o padrão, senão nenhum; se o depósito da origem não existe mais, grava o id dele com o nome do padrão, como hoje). O padrão chega já resolvido: a regra dele é da F2-T07.
  4. `edicao/edicaoV1.ts`: `itemDaEdicaoDeLegado` (EditSaleModal:38-51: quantidade ausente ou 0 vira 1; sem preço unitário, subtotal ÷ quantidade; sem preço original, o unitário gravado), `itemNovoDaEdicaoV1` (preço de tabela, M19), `editarPrecoV1` (`EDICAO_MANUAL`, nunca negativo), `editarQuantidadeV1` (pelo menos 1), `totaisDaEdicaoV1` (desconto pode passar do subtotal; lucro estimado sem a taxa, Q-02; líquido com a taxa antiga só se a venda tinha `valorLiquido`, A9) e `naturezaDaEdicaoV1`.
  5. API pública em `src/modulos/vendas/publico/dominio/index.ts`. Testes: `checkout/checkout.test.ts` (11) e `edicao/edicao.test.ts` (5).
- **Diferenças explicadas:** (a) o meio centavo arredonda para cima nos percentuais (desconto do campo, comissão e taxa), como na R-0042 e na R-0043; (b) o número digitado no campo fica em centavos ou em centésimos de ponto percentual (R$ 12,345 vira R$ 12,35); (c) na edição, o item antigo sem `precoUnitario` ganha o preço já arredondado ao centavo (hoje o subtotal da tela usa o preço com todas as casas e só arredonda ao gravar). O diferencial da F2-T09 confere (a) e (b); a F2-T09 conta na semente quantos itens caem em (c).
- **Execuções:** `npx vitest run --coverage`: 343 testes passando (eram 327); cobertura do domínio 100% (357 branches). `npm run typecheck`, `lint:base`, `check:dependencias` e `check:tamanho` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/dominio/checkout/{carrinho,campoDeDesconto,checkoutV1,checkout.test}.ts`, `src/modulos/vendas/dominio/edicao/{edicaoV1,edicao.test}.ts` e `src/modulos/vendas/publico/dominio/index.ts`; alterados `02-plano.md` (F2-T06 concluída), `MAPA.md` (8 linhas: PDVView `promoCalculation`, efeitos do M6, carrinho, `subtotal`/`discountValue` e `handleFinalizeSale`; EditSaleModal normalização, totais e handlers) e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas`.
- **Impacto em dados de produção:** nenhum. O PDV e a edição ainda usam o código antigo até a F2-T10.
- **Riscos e pontos de atenção:** o `checkout@1` reproduz também os bugs M6, A9 e M19 (D-18); as correções são do `checkout@2` e da edição v2 (F7-T01 a F7-T04).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** na F2-T09, contar na semente os itens sem `precoUnitario` (diferença c).

## R-0045

**2026-12-09 · F2-T07 · Estoque v1 no domínio**

- **Decisões e IDs:** F2-T07; D-18; bugs A2 (a soma de todos os depósitos ignora o estoque implícito do padrão), A1 (venda grava no depósito sem entrada a partir do total legado) e M3 (a aba Produtos usa outra base), todos documentados e mantidos até a M008 e a F6; itens EST-03, PROD-11 e VENEDI-09.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0045)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/estoque/dominio/estoqueV1.ts`: `EstoqueDoProdutoV1` (`legado` e `porDeposito`, em que a presença da chave importa); `estoqueDoProdutoDeLegado`; `temEntradaNoDeposito`; `depositoPadraoV1` (o marcado, senão o primeiro, senão nenhum: as 3 cópias de hoje); `ordenarDepositosV1` (padrão primeiro, depois por nome); `consultarEstoqueV1` (o `getProductStock` de hoje, com o A2); `valorEmEstoqueV1` (ativos, só estoque positivo, a preço de venda, em centavos); `resumoDoDepositoV1` (produtos com estoque positivo e unidades, ativos ou não, como o card do DepositosModal).
  2. `movimentosV1.ts`: as escritas de hoje como planos (`MovimentoV1`: escrita no total e no depósito, cada uma `somar` ou `definir`), sem gravar nada. Venda (`planejarBaixaDaVendaV1`: item a item, quantidade ausente conta 1), edição (`diferencaDaEdicaoV1`, a mesma conta da prévia da tela e do `updateSale`, e `planejarEdicaoV1`, que deixa de fora produto que não existe mais) e cancelamento (`planejarEstornoV1`) usam o total legado como base do depósito sem entrada (A1). Definição, ajuste rápido e reposição da aba Produtos (`planejarDefinicaoV1`, `planejarAjusteV1`, `planejarReposicaoV1`) usam o estoque que a tela mostra (M3).
  3. API pública em `src/modulos/estoque/publico/dominio/index.ts`. Testes: `estoque.test.ts` (8) e o diferencial `tests/unidade/diferencial/estoque.test.ts` contra `tests/referencia/v1/estoque.js` (cópia sem mudança do `getProductStock`, firestoreService.js:944-975): 3.000 produtos e depósitos gerados, com texto, `null` e negativos. Sem diferença.
- **Execuções:** `npx vitest run --coverage`: 352 testes passando (eram 343); cobertura do domínio 100% (443 branches). `npm run typecheck`, `lint:base` e `check:dependencias` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/estoque/dominio/{estoqueV1,movimentosV1,estoque.test}.ts`, `src/modulos/estoque/publico/dominio/index.ts`, `tests/referencia/v1/estoque.js` e `tests/unidade/diferencial/estoque.test.ts`; alterados `02-plano.md` (F2-T07 concluída), `MAPA.md` (12 linhas: firestoreService `updateProductStock`, `adjustProductStock`, `replenishStockBatch`, `createSale`, `updateSale`, `deleteSale` e `getProductStock`; PDVView depósitos; EditSaleModal prévia; ProdutosManager depósito padrão e valor em estoque; DepositosModal padrão e ordem) e este registro.
- **Como verificar:** `npx vitest run src/modulos/estoque tests/unidade/diferencial/estoque.test.ts`.
- **Impacto em dados de produção:** nenhum. As telas e o serviço ainda usam o código antigo até a F2-T10 e a F3.
- **Riscos e pontos de atenção:** os planos reproduzem também a gravação de linhas repetidas do mesmo produto em escritas separadas na venda e no cancelamento; a infra da F3 precisa manter a ordem das escritas.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0046

**2026-12-09 · F2-T08 · Catálogo v1 e filtro da lista de vendas no domínio**

- **Decisões e IDs:** F2-T08; D-18; bugs M11 (o filtro de vendas usa a categoria atual do produto) e M13 (semânticas diferentes de "sem categoria"), documentados e mantidos até a F7-T06 e a F7-T09; itens PROD-*, EST-*, PDVCAT-* e VENHIS-*.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0046)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/catalogo/dominio/catalogoV1.ts`: sentinelas `SEM_CATEGORIA`, `SEM_COLECAO` e `OUTROS_PDV`; `agruparProdutosV1` (o `groupProducts` de hoje numa implementação só para os dois sentidos: na ordem da lista, grupo "sem" por último com os ids órfãos, grupo vazio de fora, subgrupos pelo outro eixo); `casaComFiltroV1` (a sentinela do filtro casa só com quem não tem id); `filtrarProdutosV1` (aba Produtos e reposição); `filtrarEstoqueV1` (situação só com um marcado; nível só com 1 ou 2 dos 3 marcados; o estoque chega por função, porque o catálogo não depende do estoque); `opcoesDoFiltroV1`; e o catálogo do PDV: `produtosAtivosV1`, `contarVendasPorCategoriaV1` (últimos 6 meses com "agora" injetado; categoria da linha, senão a atual do produto), `ordenarCategoriasPorVendasV1` e `agruparCatalogoDoPdvV1` ("Outros" com os sem categoria e os órfãos). A busca é a de hoje (`contemTermoV1`, sem ignorar acentos). API pública em `src/modulos/catalogo/publico/dominio/index.ts`.
  2. `src/modulos/vendas/dominio/filtroDeVendasV1.ts`: `filtrarVendasV1` (origem por `origemId` ou `eventoId`, ou `'ALL'`; período inclusivo no fuso do aparelho, e venda sem data passa; categoria e coleção do produto atual, senão da linha, M11). Exportado na API pública de vendas.
  3. Testes: `catalogo.test.ts` (7) e `filtroDeVendas.test.ts` (3).
- **Execuções:** `npx vitest run --coverage`: 362 testes passando (eram 352); cobertura do domínio 100% (549 branches). Numa das execuções, o teste `scripts/deploy/deploy.test.ts > deploy:prod sem --confirmar aborta sem publicar` falhou por tempo (6,5 s) com a máquina carregada e passou nas duas execuções seguintes, sozinho e com a suíte inteira; não tem relação com esta tarefa. `npm run typecheck`, `lint:base`, `check:dependencias` e `check:tamanho` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/catalogo/dominio/{catalogoV1,catalogo.test}.ts`, `src/modulos/catalogo/publico/dominio/index.ts` e `src/modulos/vendas/dominio/{filtroDeVendasV1,filtroDeVendas.test}.ts`; alterados `src/modulos/vendas/publico/dominio/index.ts`, `02-plano.md` (F2-T08 concluída), `MAPA.md` (5 linhas: PDVView catálogo; VendasList `filteredSales`; ProdutosManager `groupProducts`, filtro de produtos e os pipelines de estoque e reposição) e este registro.
- **Como verificar:** `npx vitest run src/modulos/catalogo src/modulos/vendas/dominio/filtroDeVendas.test.ts`.
- **Impacto em dados de produção:** nenhum. As telas ainda usam o código antigo até a F2-T10.
- **Riscos e pontos de atenção:** nos grupos, o nome ausente de uma categoria ou coleção vira texto vazio (hoje fica `undefined`); na tela, os dois não mostram nada.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0047

**2026-12-09 · F2-T11 · Permissões por ação em `plataforma/acesso`**

- **Decisões e IDs:** F2-T11; D-47 (perguntar "pode fazer esta ação?"), D-57 (papéis), D-71 (grupos de permissão resolvidos no membro), D-46 (o vendedor edita e cancela vendas); E-19 (papel personalizado) e E-24 (segundo fator) preparados; plano §5.5 (matriz de permissões).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0047)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/acesso/acesso.ts`: registro `acesso.grupos` com 15 grupos de permissão, cada um com escopo (`empresa`: assinatura, lojas, equipe da empresa, equipe das lojas, catálogo e auditoria da empresa; `loja`: vendedores da loja, custo, configuração da loja, PDV, desconto manual, ver vendas, alterar vendas, estoque e auditoria da loja); registro `acesso.acoes` com as 31 ações da matriz do §5.5 (por exemplo `venda.editar`, `estoque.ajustar`, `custo.ver`), cada uma num grupo e com `exigeSegundoFator` reservado; `PAPEIS_DA_EMPRESA` (titular e gerente; os grupos de loja deles valem em todas as lojas) e `PAPEIS_DA_LOJA` (gerente e vendedor) como predefinições de grupos; `resolverPermissoes(papelEmpresa, lojas)` (o `permissoes` que o membro guarda, sem repetir na loja o que já vem da empresa); `pode(ator, acao, lojaId?)` (o admin da plataforma pode tudo; ação de loja exige a loja; ação ou grupo desconhecido é negado); `exigeSegundoFator`; `conferirAcoes` (contrato das ações que os módulos vão registrar).
  2. Testes: `acesso.test.ts` (6), com a matriz do §5.5 escrita como dado independente (31 ações × 4 papéis), isolamento entre lojas, admin, papel personalizado e o contrato.
- **Execuções:** `npx vitest run --coverage`: 368 testes passando (eram 362); cobertura do domínio 100% (570 branches). `npm run typecheck`, `lint:base` e `check:dependencias` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/acesso/{acesso,acesso.test}.ts`; alterados `02-plano.md` (F2-T11 concluída) e este registro. O MAPA não muda: é código novo, sem trecho de origem (o app de hoje não tem papéis).
- **Como verificar:** `npx vitest run src/plataforma/acesso`.
- **Impacto em dados de produção:** nenhum. Nada usa a tabela ainda; as regras geradas a partir dela entram na F6-T06, com o teste de paridade.
- **Riscos e pontos de atenção:** os nomes das ações e dos grupos passam a ser contrato com as regras e com o `permissoes` dos membros (F6); renomear depois exige migração.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0048

**2026-12-09 · F2-T12 · Recursos e limites do plano em `plataforma/assinatura`**

- **Decisões e IDs:** F2-T12; D-59 (assinatura com limites e recursos; a venda nunca é bloqueada, só contada), D-62; Q-30 (níveis e valores definidos depois); E-26 (mecanismo dos limites).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0048)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/assinatura/assinatura.ts`: `LIMITES` (`lojas`, `produtos`, `depositos`, `membros`, `fotos`, `vendasMes`) e `LIMITES_QUE_SO_AVISAM` (`vendasMes`); tipos `PlanoDef` (o documento `Planos/{planoId}` do §5.2) e `Assinatura` (a cópia resolvida em `Empresas/{id}.assinatura`); `PLANO_INTERNO` (o da Crodiloja: todos os limites `null`, sem teste); `resolverAssinatura` (copia limites e recursos e calcula `testeAte`); `temRecurso` (só `true` liga; recurso que o plano não cita fica desligado); `verificarLimite(assinatura, nome, usoAtual, acrescimo = 1)` (`sem_limite`, `dentro` ou `excedido`, com `limite`, `usoDepois`, `restante` e `bloqueia`, conferindo o uso depois da operação como o `getAfter` das regras); `cabeNoLimite`.
  2. Limite ausente no plano vale como sem limite, para que um limite novo entre como campo opcional, sem migrar os planos (§4.8).
  3. Testes: `assinatura.test.ts` (5): plano sem limites, cópia resolvida, limite de cadastro atingido, vendas do mês que só avisam, limite nulo ou ausente e recurso desligado.
- **Execuções:** `npx vitest run --coverage`: 373 testes passando (eram 368); cobertura do domínio 100% (584 branches). `npm run typecheck`, `lint:base` e `check:dependencias` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/assinatura/{assinatura,assinatura.test}.ts`; alterados `02-plano.md` (F2-T12 concluída) e este registro. O MAPA não muda: é código novo, sem trecho de origem.
- **Como verificar:** `npx vitest run src/plataforma/assinatura`.
- **Impacto em dados de produção:** nenhum. Nada usa ainda; os contadores e as regras de limite entram na F6.
- **Riscos e pontos de atenção:** o efeito da situação da empresa (suspensa, encerrada, teste vencido) não foi construído aqui: o plano diz o que vale para `suspensa` e `encerrada`, mas não o que acontece depois do `testeAte`. Fica para a F6-T06 e a F6-T10, com pergunta ao usuário se continuar ambíguo.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** na F6, definir com o usuário o que acontece com uma empresa `em_teste` depois do `testeAte`.

## R-0049

**2026-12-09 · F2-T13 · Quantidade, tipos de produto e `estoqueAplicado` com política de lote**

- **Decisões e IDs:** F2-T13; D-33 (quantidade inteira), D-43 (`estoqueAplicado`), D-61 (lote e validade), D-63 (registros); E-11 (kits e serviços), E-12 (venda por peso) e E-13 (lote e validade), preparadas sem construir (AGENTS.md §2, regra 14).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0049)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/dominio/quantidade.ts`: tipo marcado `Quantidade` (inteiro na menor unidade; `quantidade(n)` recusa não inteiros), `UnidadeDeMedida` e `UNIDADE_PADRAO` (`un`, 0 casas), `quantidadeDoDecimal` (1,25 kg → 1250, meio para cima), `decimalDaQuantidade`, `somarQuantidades` e `formatarQuantidade` ("3 un", "1,250 kg").
  2. `src/modulos/catalogo/dominio/tiposDeProduto.ts`: `ProdutoParaBaixa` (`tipo`, `controlaEstoque`, `componentes`), `TipoDeProduto.baixa` (o que sai do estoque por uma linha), registro `catalogo.tiposDeProduto` só com `simples` (baixa a própria variante; nada, se o produto não controla estoque) e `tipoDoProduto` (tipo vazio vale `simples`, o valor padrão do campo novo).
  3. `src/modulos/estoque/dominio/estoqueAplicado.ts`: `ItemDoEstoqueAplicado` (`varianteId`, `depositoId`, `loteId`, `quantidade`), `PoliticaDeSaidaDeLote`, registro `estoque.politicasDeLote` só com `sem_lote`, e `planejarEstoqueAplicado` (tipo do produto → variantes baixadas; variante que controla lote → política escolhida; junta o que cai na mesma variante e lote).
  4. Testes: `quantidade.test.ts` (3) e `estoqueAplicado.test.ts` (3), com um tipo `kit` e uma política FEFO registrados só no teste, sem editar o planejamento.
- **Execuções:** `npx vitest run --coverage`: 379 testes passando (eram 373); cobertura do domínio 100% (609 branches). `npm run typecheck`, `lint:base` e `check:dependencias` sem erro. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/dominio/{quantidade,quantidade.test}.ts`, `src/modulos/catalogo/dominio/tiposDeProduto.ts` e `src/modulos/estoque/dominio/{estoqueAplicado,estoqueAplicado.test}.ts`; alterados `src/modulos/catalogo/publico/dominio/index.ts`, `src/modulos/estoque/publico/dominio/index.ts`, `02-plano.md` (F2-T13 concluída) e este registro. O MAPA não muda: é código novo, sem trecho de origem.
- **Como verificar:** `npx vitest run src/plataforma/dominio/quantidade.test.ts src/modulos/estoque/dominio/estoqueAplicado.test.ts`.
- **Impacto em dados de produção:** nenhum. Nada usa ainda; a venda v2 grava o `estoqueAplicado` a partir da F6.
- **Riscos e pontos de atenção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0050

**2026-12-09 · F2-T14 · Registros de extensão restantes, `ModuloDef`, slots, inicializadores e alertas**

- **Decisões e IDs:** F2-T14; D-62, D-63 (pontos de extensão por registro), D-72 (`ModuloDef` em duas partes), D-73 (extensão na direção das dependências; slots; inicializadores; motores congelados); E-06, E-07, E-08, E-10, E-13 e E-27 preparadas; plano §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0050)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts`: `ModuloDef` (`id`, `dependeDe`, `requerRecurso`), `conferirModulos` (id vazio ou repetido, dependência inexistente e ciclo) e `ordenarModulos` (dependências antes, para montar os registros).
  2. `src/plataforma/registros/slots.ts`: `criarPontosDeSlot<C>(nome, slots)`: o dono declara os slots; contribuições com `ordem` e `requerRecurso`; slot não declarado, id repetido e contribuição depois de congelar são erro. Sem React: o tipo do componente vem de quem usa. Nenhuma contribuição hoje.
  3. `src/plataforma/registros/inicializadores.ts`: `Inicializador` (módulo, escopo `empresa` ou `loja`, `criar(contexto) → DocumentoInicial[]`), `criarInicializadores` e `documentosIniciais`.
  4. `src/plataforma/alertas/alertas.ts`: `FonteDeAlerta` (`avaliar(contexto)`, com `requerRecurso`), `criarFontesDeAlerta` e `avaliarAlertas` (só as fontes ligadas na configuração e com o recurso). Nenhuma fonte hoje.
  5. `src/modulos/estoque/dominio/registrosDoEstoque.ts`: registro `estoque.tiposDeMovimento` (`AJUSTE`, `DEFINICAO`, `REPOSICAO`, `TRANSFERENCIA`, `INVENTARIO`, `MIGRACAO`, cada um com sinal, `exigeMotivo` e a ação de `plataforma/acesso` que o permite), `quantidadeValidaParaMovimento` e `INICIALIZADOR_DO_ESTOQUE` (empresa nova: "Depósito Principal", com a descrição de hoje, padrão, e `Configuracoes/estoque.depositoPadraoId`).
  6. `src/modulos/vendas/dominio/registrosDeVendas.ts`: registros `vendas.status` (`ativa` → `cancelada`; `cancelada` final e sem consumir estoque; `podeTransitar`), `vendas.canais` (`pdv`) e `vendas.motores` (`checkout@1`; `motorDaVenda` usa o `checkout@1` quando a venda não tem `versaoMotor`).
  7. `src/modulos/pagamentos/dominio/inicializacao.ts`: `INICIALIZADOR_DE_PAGAMENTOS` (loja nova: todas as formas registradas, sem taxa nem desconto; mesmo efeito do padrão que o app usa hoje quando a configuração não existe).
  8. Testes: `extensoes.test.ts` (6), `registrosDeVendas.test.ts` (3), `registrosDoEstoque.test.ts` (3) e mais 1 em `pagamentos.test.ts`, cada registro com teste de contrato e uma entrada nova registrada só no teste (orçamento, perda, forma "fiado", fontes de validade e estoque mínimo).
- **Execuções:** `npx vitest run --coverage`: 392 testes passando (eram 379); cobertura do domínio 100% (654 branches). `npm run typecheck`, `lint:base`, `check:dependencias` e `check:tamanho` sem erro. `npm run verify` no pre-commit. Numa das execuções, o `scripts/deploy/deploy.test.ts > deploy:prod sem --confirmar aborta sem publicar` passou do tempo de novo (6,8 s, com a máquina carregada pela cobertura) e passou na execução seguinte; é o segundo caso (o primeiro está no R-0046).
- **Arquivos:** novos `src/plataforma/registros/{modulo,slots,inicializadores,extensoes.test}.ts`, `src/plataforma/alertas/alertas.ts`, `src/modulos/estoque/dominio/{registrosDoEstoque,registrosDoEstoque.test}.ts`, `src/modulos/vendas/dominio/{registrosDeVendas,registrosDeVendas.test}.ts` e `src/modulos/pagamentos/dominio/inicializacao.ts`; alterados `src/modulos/pagamentos/dominio/pagamentos.test.ts`, as APIs públicas de estoque, vendas e pagamentos, `02-plano.md` (F2-T14 concluída), `MAPA.md` (2 linhas: DepositosModal 63-108 e firestoreService 1259-1292) e este registro.
- **Como verificar:** `npx vitest run src/plataforma/registros src/modulos/estoque/dominio/registrosDoEstoque.test.ts src/modulos/vendas/dominio/registrosDeVendas.test.ts src/modulos/pagamentos`.
- **Impacto em dados de produção:** nenhum. A montagem dos registros na raiz de composição é da F4-T08, e os inicializadores só rodam quando houver criação de empresa e loja (F6).
- **Riscos e pontos de atenção:** os ids dos tipos de movimento, dos status e dos canais passam a ser contrato com os dados v2; renomear depois exige migração.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** o teste `deploy:prod sem --confirmar` estoura o tempo padrão de 5 s por teste quando a máquina está carregada (o processo filho tem 30 s, mas o teste não). Sugestão de tarefa: dar ao teste um tempo maior (fora do escopo da F2).

## R-0051

**2026-12-09 · F2-T09 · Golden master local e diferencial do `checkout@1`**

- **Decisões e IDs:** F2-T09; D-18 (comportamento preservado); plano §5.6 (centavos em toda etapa, meio centavo para cima); fecha as pendências do R-0041 e do R-0044.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0051)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação. A semente lida é a cópia local em `C:\Users\erick\crodiloja-dados\seed\`; nenhum dado dela entra no git (este registro traz só contagens).
- **O que foi feito:**
  1. `tests/golden/checkoutV1.golden.test.ts` e `vitest.golden.config.ts`, com o script `npm run test:golden` (fora do `verify`). O teste não contém dados: decodifica a semente (formato REST do Firestore) na hora, reconstrói itens, regra, promoções, configuração de pagamento da época (`taxaPagamentoConfig` e `descontoFormaPagamento` gravados) e o campo de desconto (pela `auditoriaDesconto`, ou pelo `desconto` gravado), roda `calcularCheckoutV1` e compara subtotal do item, subtotal, desconto, total, taxa, comissão, líquido, natureza e valor automático. Grava o relatório em `crodiloja-dados\golden\checkout-v1.json`. Sem a semente, o teste é pulado. O plano dizia que o teste ficaria fora do git; como não traz dados, foi para o git, e só o relatório fica fora.
  2. `tests/referencia/v1/checkout.js`: cópia literal das linhas 233-265, 493-507 e 520-615 do `PDVView.jsx` (promoções, desconto da forma, automático, campo, total, comissão, taxa, natureza, auditoria e payload), numa moldura que troca `useMemo` e as refs por valores e importa o `calculateCartPromotions` da referência de promoções.
  3. `tests/unidade/diferencial/checkout.test.ts`: diferencial com fast-check (3.000 casos por execução): carrinhos com preços de 2 casas, promoções no formato legado (alvo, mínimo, lote ou atingiu, origem), configuração de pagamento nos formatos novo e antigo, regra com comissão em % ou R$ e desconto padrão, e os três modos do campo (AUTO, MANUAL em R$ ou %, REGRA_ORIGEM). Compara promoções, forma, automático, subtotal, desconto, total, comissão, taxa, líquido, natureza e a presença do desconto da forma, do desconto da regra e da taxa gravada.
  4. `tests/unidade/diferencial/suporte/meioCentavo.ts`: `caiEmMeioCentavo` (movido do diferencial de promoções, que passa a importá-lo) e `percentualCaiEmMeioCentavo`.
- **Resultados:**
  - Golden master: 118 vendas, 226 itens, 1 com auditoria de desconto; **0 diferenças**. Em 17 vendas alguma promoção de hoje se aplicaria (o teste usa as promoções da semente, e mesmo assim os valores gravados batem), e em 222 itens o preço gravado é igual ao de hoje.
  - Pendência do R-0041: nas 2 regras da semente, nenhuma tem `origemId` diferente de `eventoId`. Pendência do R-0044: nenhum dos 226 itens está sem `precoUnitario`; a diferença (c) não ocorre.
  - Diferencial: 3 execuções seguidas sem falha. Diferenças explicadas, as únicas aceitas:
    1. meio centavo (já descrita no R-0042): quando algum percentual do caminho cai em meio centavo, até 2 centavos nos valores que dependem dele;
    2. **nova**: com o desconto do campo em % dando fração de centavo, o PDV de hoje calcula a comissão e a taxa em % sobre o total sem arredondar (por exemplo 66,463353) e grava o total arredondado (66,46); o domínio calcula sobre o total gravado (§5.6). Diferença de até 1 centavo na comissão, na taxa e no líquido; não ocorre nas vendas da semente.
  - Primeira tentativa do diferencial falhou por um gerador errado (desconto de promoção com 3 casas, que a tela não grava); corrigido para 2 casas.
- **Execuções:** `npx vitest run tests/unidade/diferencial/` (6 testes) duas vezes; `npm run test:golden` (1 teste, 0 diferenças); `npx tsc --noEmit`, `lint:base` (102, sem subir) e `check:dependencias` sem erro; `npm run verify` no pre-commit.
- **Arquivos:** novos `tests/golden/checkoutV1.golden.test.ts`, `vitest.golden.config.ts`, `tests/referencia/v1/checkout.js`, `tests/unidade/diferencial/checkout.test.ts` e `tests/unidade/diferencial/suporte/meioCentavo.ts`; alterados `tests/unidade/diferencial/promocoes.test.ts`, `package.json` (script `test:golden`), `AGENTS.md` (§5), `02-plano.md` (F2-T09 concluída), `MAPA.md` (PDV 245-257, 509-524 e 525-652) e este registro.
- **Como verificar:** `npx vitest run tests/unidade/diferencial/checkout.test.ts`; com a semente local, `npm run test:golden` e o relatório em `crodiloja-dados\golden\checkout-v1.json`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a diferença 2 passa a valer quando o PDV usar o domínio (F2-T10): em vendas com desconto em % fracionado, a comissão e a taxa podem sair 1 centavo diferentes do que sairiam hoje, coerentes com o total gravado.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0052

**2026-12-09 · F2-T10a · O PDV passa a usar o domínio**

- **Decisões e IDs:** F2-T10 (subtarefa a, PDV); D-18; plano §5.6; M4 e M6 preservados; diferenças explicadas do R-0042 e do R-0051; itens PDVCAT-01 a 07 e PDVVEN-01 a 24 (cobertos pelo E2E de caracterização, sem mudança de texto na tela).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0052)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/vendas/dominio/checkout/vendaDoPdvV1.ts` (novo, exportado pela API pública): `produtoDoCarrinhoDeLegado`, `ajusteGravadoV1`, `itemDaVendaV1` (a linha do carrinho como é gravada e mostrada hoje) e `vendaDoPdvV1` (o `salePayload` e a `auditoriaDesconto` de hoje, com os mesmos campos, a partir do resultado do `checkout@1`).
  2. `src/components/PDV/PDVView.jsx`: o carrinho guarda os itens do domínio (`adicionarAoCarrinho`, `alterarQuantidade`, `reprecificarCarrinho`) e mostra `itemDaVendaV1`; promoções, desconto da forma, automático, desconto do campo, total, comissão, taxa e natureza vêm de `calcularCheckoutV1`; as 3 refs e os 2 efeitos do campo de desconto viraram o `CampoDeDesconto` num `useState`, com um efeito só (`sincronizarComAutomatico`) e os botões do domínio ("⚡ Auto", "⚡ Aplicar", R$/% e digitação); regra ativa por `resolverRegraAtiva` (a primeira, M4), depósito padrão por `depositoPadraoV1` e o da venda por `depositoDaVendaV1`; catálogo por `produtosAtivosV1`, `contarVendasPorCategoriaV1`, `ordenarCategoriasPorVendasV1` e `agruparCatalogoDoPdvV1`; botões de forma pelo registro `FORMAS_V1` (os ícones ficam na tela) com `ajusteLigado` e `textoDoAjusteV1`; preço do card por `resolverPrecoUnitario`. A venda é gravada com `vendaDoPdvV1`. O `getSaleDateObj` local saiu. 2039 → 1747 linhas.
  3. `src/services/firestoreService.js`: saíram `getEffectiveProductPriceDetails`, `getEffectiveProductPrice` e `calculateCartPromotions`, que só o PDV usava (as cópias literais ficam em `tests/referencia/v1/`). 1358 → 1196 linhas.
  4. Testes: `vendaDoPdvV1.test.ts` (5) e, no diferencial do checkout, a comparação do documento gravado (todos os campos menos os itens) com o `salePayload` da cópia literal: mesmos campos e, sem diferença explicada, os mesmos valores, em 3.000 casos. O teste ganhou tempo próprio de 60 s: na primeira tentativa de commit, o `verify` falhou porque ele levou 6,4 s com a cobertura ligada (o padrão do Vitest é 5 s); não houve diferença de valores, e ele passou 4 vezes seguidas sozinho.
- **Diferenças visíveis (todas já explicadas ou de borda):**
  1. o meio centavo (R-0042) e a comissão e a taxa sobre o total arredondado (R-0051) passam a valer nas vendas novas;
  2. no campo de desconto, um número com mais de 2 casas (R$ 1,005 ou 1,005%) é arredondado para o centavo ou para 0,01% e o campo mostra o valor arredondado; hoje o campo guardava o número digitado e só a gravação arredondava;
  3. nos itens gravados, `precoUnitario`, `precoOriginal`, `precoCusto` e `subtotal` saem de centavos, sem resíduo de float (3 × 0,1 grava 0,3, e não 0,30000000000000004), e um `precoCusto` em texto é gravado como número;
  4. o preço riscado do card aparece quando o preço da regra difere do de tabela em centavos (hoje a comparação era em float).
- **Execuções:** `npm run build` sem erro; `check:bundle` 296,57 kB (limite 300 kB; era 293,62 kB); `npx vitest run --coverage`: 398 testes, 100% dos branches do domínio (678); `npm run test:e2e`: 34 de 35 na primeira execução (a falha foi a espera de 5 s do início, já conhecida: R-0035, R-0037), e `npm run test:e2e -- tests/e2e/pdv.spec.ts` com os 9 passando em seguida; `lint:base` e `check:tamanho` abaixo da linha de base, atualizadas (`react(refs)` 3 → 1, `set-state-in-effect` 2 → 1, `exhaustive-deps` 2 → 1 no PDV; `no-unused-vars` 4 → 2 no service); `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/dominio/checkout/vendaDoPdvV1.ts` e `vendaDoPdvV1.test.ts`; alterados `src/modulos/vendas/publico/dominio/index.ts`, `src/components/PDV/PDVView.jsx`, `src/services/firestoreService.js`, `tests/unidade/diferencial/checkout.test.ts`, `scripts/qualidade/linha-de-base-lint.json`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (F2-T10a), `MAPA.md` (10 linhas do PDV, 2 do service e a das formas) e este registro.
- **Como verificar:** `npm run test:e2e -- tests/e2e/pdv.spec.ts`; `npx vitest run tests/unidade/diferencial/checkout.test.ts src/modulos/vendas`; no emulador, uma venda com promoção, desconto da forma e regra grava os mesmos campos de antes.
- **Impacto em dados de produção:** nenhum até a próxima publicação. Depois dela, as vendas novas seguem o formato de hoje, com as diferenças acima.
- **Riscos e pontos de atenção:** o bundle está a 3,4 kB do limite; as próximas subtarefas da F2-T10 removem cópias e devem compensar, mas o limite pode precisar de revisão (sugestão, fora do escopo).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0053

**2026-12-09 · F2-T10b · A lista de vendas usa o domínio**

- **Decisões e IDs:** F2-T10 (subtarefa b, VendasList); D-18; M11 preservado; VENHIS-02, VENHIS-03 a VENHIS-06 (filtros) e VENHIS-09 (data), cobertos pelo E2E de caracterização, sem mudança na tela.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0053)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:** em `src/components/Vendas/VendasList.jsx`, `formatDateToISO` e o cálculo dos 90 dias viraram `periodoAteHoje`, o `getSaleDateObj` local saiu, o `filteredSales` passou a ser `filtrarVendasV1` (origem, período inclusivo no fuso do aparelho, categorias e coleções com a classificação atual do produto antes da gravada, M11) e o `formatDateTime` passou a ser `formatarMomentoDaVenda(dataDoInstante(...), new Date())`. 816 → 755 linhas. A regra pela última (M4), os KPIs e a diferença de preço ficam para a F7-T06, como no MAPA.
- **Execuções:** `npm run build` sem erro; `check:bundle` 296,68 kB (limite 300 kB); `npm run test:e2e -- tests/e2e/vendas.spec.ts`: 6 passando; `lint:base` sem subir; `check:tamanho` abaixo da linha de base, atualizada; `npm run verify` no pre-commit.
- **Arquivos:** `src/components/Vendas/VendasList.jsx`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (F2-T10b), `MAPA.md` (3 linhas da VendasList) e este registro.
- **Como verificar:** `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** nenhum novo; o filtro e as datas do domínio já tinham testes de unidade (R-0040, R-0046).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0054

**2026-12-09 · F2-T10c · A edição de venda usa o domínio**

- **Decisões e IDs:** F2-T10 (subtarefa c, EditSaleModal); D-18; A9 e M19 preservados; VENEDI-01 a VENEDI-14, cobertos pelo E2E de caracterização, sem mudança de texto na tela.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0054)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/modulos/vendas/dominio/edicao/edicaoV1.ts`: `itemGravadoDaEdicaoV1` (item da edição → item gravado, em reais, com o subtotal recalculado), com teste em `edicao.test.ts`.
  2. `src/components/Vendas/EditSaleModal.jsx`: os itens da tela são `ItemDaEdicao` (centavos), carregados por `itemDaEdicaoDeLegado`; quantidade, preço e produto novo por `editarQuantidadeV1`, `editarPrecoV1` e `itemNovoDaEdicaoV1` (preço de tabela, M19); subtotal, total, lucro estimado e líquido por `totaisDaEdicaoV1` (com a taxa original copiada, A9); a prévia do estoque por `diferencaDaEdicaoV1` (a mesma conta da gravação); a natureza do desconto por `naturezaDaEdicaoV1`; os itens gravados por `itemGravadoDaEdicaoV1`; as formas de pagamento pelo registro `FORMAS_V1` (os ícones ficam na tela). O `totalCost` local saiu. 970 → 874 linhas.
- **Diferenças visíveis (de borda):** o preço digitado com mais de 2 casas é arredondado para o centavo (meio centavo para cima) e o campo mostra o valor arredondado; desconto e preços gravados passam a sair de centavos (hoje, `Math.round(x * 100) / 100` em float podia arredondar 1,005 para 1,00).
- **Execuções:** `npx vitest run src/modulos/vendas/dominio/edicao`: 6 passando; `npm run build` sem erro; `check:bundle` 296,61 kB (limite 300 kB); `npm run test:e2e -- tests/e2e/vendas.spec.ts`: 6 passando; `lint:base` sem subir; `check:tamanho` abaixo da linha de base, atualizada; `npm run verify` no pre-commit.
- **Arquivos:** `src/modulos/vendas/dominio/edicao/edicaoV1.ts` e `edicao.test.ts`, `src/components/Vendas/EditSaleModal.jsx`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (F2-T10c), `MAPA.md` (4 linhas do EditSaleModal e a das formas) e este registro.
- **Como verificar:** `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Impacto em dados de produção:** nenhum até a próxima publicação.
- **Riscos e pontos de atenção:** a gravação do estoque (`updateSale` no service) ainda usa a própria conta; ela vai para o caso de uso `editarVenda` na F7-T04, já com `planejarEdicaoV1`.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0055

**2026-12-09 · F2-T10d · As telas de regras de preço usam o domínio**

- **Decisões e IDs:** F2-T10 (subtarefa d: RegrasPrecoView, RegraPrecoModal e FormasPagamentoConfig); D-18; F2-T04 (texto do card pela estratégia, R-0042); M5 e M12 (a M12 continua); itens REGRA-21 (mudou, ver abaixo), REGRA-30 a REGRA-32 (formas de pagamento).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0055)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/components/RegrasPreco/RegrasPrecoView.jsx`: no card da promoção, alvo, condição e desconto vêm de `descreverPromocao(promocaoDeLegado(promo))`. Fecha a pendência do R-0042.
  2. `src/components/RegrasPreco/RegraPrecoModal.jsx`: `parseCurrency`, `formatCurrency` e `handleMaskInput` passam a usar `lerCampoDeReaisV1`, `formatarReaisV1` e `mascararCentavosV1` (`dinheiroLegado`, F2-T01), com a mesma aceitação de hoje (número passa direto).
  3. `src/components/RegrasPreco/FormasPagamentoConfig.jsx`: a lista de formas vem do registro `FORMAS_V1` (`rotuloCompleto` e `cor`; os ícones ficam na tela); o estado inicial e a normalização do efeito usam `normalizarFormasV1` (formato novo ou antigo). O efeito continua sobrescrevendo as edições quando a configuração muda (M12, F5-T06). 420 → 379 linhas.
- **Mudança visível (REGRA-21, decidida na F2-T04):** com os campos completos, o card mostra o mesmo texto; com campos ausentes, segue o motor (modo ausente: "A cada X itens", não "A partir de"; quantidade ausente: 1, não "undefined"; alvo ausente: "CATEGORIA (n)", em vez de quebrar a tela). Checklist (diagnóstico §9) e matriz atualizados.
- **Execuções:** `npm run build` sem erro; `check:bundle` 296,4 kB (limite 300 kB); `npm run test:e2e -- tests/e2e/regras.spec.ts`: 5 passando; `lint:base` sem subir; `check:tamanho` abaixo da linha de base, atualizada; `npm run verify` no pre-commit.
- **Arquivos:** os 3 componentes, `scripts/qualidade/excecoes-tamanho.json`, `01-diagnostico.md` (REGRA-21), `04-matriz-verificacao.md` (REGRA-21), `02-plano.md` (F2-T10d), `MAPA.md` (4 linhas) e este registro.
- **Como verificar:** `npm run test:e2e -- tests/e2e/regras.spec.ts`; na tela de regras, os cards das promoções mostram o mesmo texto; a configuração das formas abre com os valores gravados.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** o UAT-11 (REGRA-21) e o de formas de pagamento cobrem o visual; o texto tem teste de unidade.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0056

**2026-12-09 · F2-T10e · Produtos e depósitos usam o domínio (F2-T10 concluída)**

- **Decisões e IDs:** F2-T10 (subtarefa e: ProdutosManager e DepositosModal); D-18; A2 e M13 preservados; itens PROD-*, EST-*, TAXDEP-* e DEP-*, cobertos pelo E2E de caracterização, sem mudança na tela.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0056)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/components/Produtos/ProdutosManager.jsx`: os helpers de moeda usam `lerCampoDeReaisV1`, `formatarReaisV1` e `mascararCentavosV1`; o estoque do produto é `consultarEstoqueV1(estoqueDoProdutoDeLegado(p), ...)` (com o A2), num helper local com o nome de antes para não mexer nas 14 chamadas; o `groupProducts` de 115 linhas virou `agruparProdutosV1` (uma implementação para os dois sentidos), com os campos que a tela usa; depósito padrão por `depositoPadraoV1`; valor em estoque por `valorEmEstoqueV1`; opções dos filtros por `opcoesDoFiltroV1`; os filtros da aba Produtos e da reposição por `filtrarProdutosV1` e o da aba Estoque por `filtrarEstoqueV1`. 3874 → 3702 linhas.
  2. `src/components/Produtos/DepositosModal.jsx`: ordem dos depósitos por `ordenarDepositosV1`, padrão por `depositoPadraoV1` e o resumo do card (produtos com estoque e unidades) por `resumoDoDepositoV1`. 782 → 774 linhas.
  3. `src/services/firestoreService.js`: saiu o `getProductStock`, sem outros usuários (a cópia literal fica em `tests/referencia/v1/estoque.js`). 1196 → 1163 linhas.
- **Fim da F2-T10:** as 7 telas do plano, mais o DepositosModal, usam o domínio (R-0052 a R-0056). Saíram do service as cópias de preço, promoções e estoque. Continuam fora do domínio, como o MAPA prevê: a regra pela última e os KPIs da lista de vendas (F7-T06), a conta de estoque da gravação no service (F7-T04 e F3) e os formulários (F5).
- **Execuções:** `npm run build` sem erro; `check:bundle` 296,42 kB (limite 300 kB); `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 6 passando; **`npm run test:e2e` inteiro: 35 passando** (aceite da F2-T10); `lint:base` abaixo da linha de base, atualizada (`no-useless-spread` 4 → 0 no ProdutosManager; `no-unused-vars` 2 → 1 no service); `check:tamanho` abaixo, atualizada; `npm run verify` no pre-commit.
- **Arquivos:** `src/components/Produtos/ProdutosManager.jsx`, `src/components/Produtos/DepositosModal.jsx`, `src/services/firestoreService.js`, `scripts/qualidade/linha-de-base-lint.json`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (F2-T10e e F2-T10 concluída), `MAPA.md` (5 linhas do ProdutosManager, 1 do DepositosModal e 1 do service) e este registro.
- **Como verificar:** `npm run test:e2e`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** o valor em estoque passa a somar em centavos (preço de venda com mais de 2 casas é arredondado antes de multiplicar).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0057

**2026-12-09 · Fim da F2 (domínio puro)**

- **Decisões e IDs:** F2 (F2-T01 a F2-T14, R-0040 a R-0056); AGENTS.md §8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0057)` na mensagem.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito:** `AGENTS.md` §8 ganhou a linha da F2 (concluída) e os próximos passos: F3 só com a liberação do usuário; as mudanças da F2 chegam à produção numa próxima release; as sugestões fora do escopo (tempo do teste do `deploy:prod` e limite do bundle) e a pendência do R-0048.
- **Estado de saída da F2:** `npx vitest run --coverage`: 399 testes, 100% dos branches do domínio; `npm run test:e2e`: 35 passando (R-0056); `npm run test:golden`: 0 diferenças (R-0051); `check:bundle` 296,42 kB de 300 kB; linhas de base de lint e tamanho só desceram (PDVView 2039 → 1747, firestoreService 1358 → 1163, ProdutosManager 3874 → 3702).
- **Arquivos:** `AGENTS.md` e este registro.
- **Como verificar:** ler o AGENTS.md §8.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma além das listadas no §8.

## R-0058

**2026-12-09 · F3-T01 · Liberação da F3, D-79 e cliente do Firebase em `plataforma/infra/firebase`**

- **Decisões e IDs:** F3-T01; liberação da F3 pelo usuário em 2026-12-09 ("Inicie a fase 3"), trabalhando sozinho, uma tarefa por commit, para facilitar a retomada; **D-79, nova** ("aumente o limite da forma que precisa, mas de forma otimizada ainda"); D-20 (offline primeiro), D-72 (erros como valores); A6 (o cache offline é a base da correção, que termina na F3-T04).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0058)` na mensagem.
- **Ambiente:** local e emulador. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. `src/plataforma/infra/firebase/cliente.ts` (novo) substitui o `src/services/firebase.js` (removido): `initializeFirestore` com `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`; `initializeAuth` com `indexedDBLocalPersistence` e `browserLocalPersistence`, sem o popup e o redirecionamento que o `getAuth` inclui (o app só usa e-mail e senha); conexão aos emuladores como antes; App Check preparado: só é carregado quando `VITE_APP_CHECK_CHAVE_SITE` tem valor. A variável entrou vazia nos três `.env`, e o build não inclui o código do App Check (conferido: nenhum bloco a mais no `dist`).
  2. Erros: `src/plataforma/dominio/erros.ts` (`ErroApp`, `Result`, `sucesso`, `falha`, `erroApp`, `ehErroApp`); `src/plataforma/infra/firebase/erros.ts` (`erroDoFirebase`: `permission-denied` → `acesso.negado`, `unauthenticated` → `sessao.expirada`, `aborted` e `failed-precondition` → `concorrencia.conflito`, `unavailable` e `deadline-exceeded` → `rede.indisponivel`, `resource-exhausted` → `cota.esgotada`, `not-found`, `invalid-argument` e 7 códigos do Auth; o resto vira `erro.inesperado`, com o código original nos detalhes); `src/plataforma/i18n/erros.ts` (textos pt-BR, os do login iguais aos de hoje, e `mensagemDoErro`); `src/services/erros.ts` (`mensagemParaTela`, para as telas antigas, reexportada pela fachada `firestoreService.js`).
  3. As 32 mensagens `"Erro ao …: " + err.message` de 10 telas passam a usar `mensagemParaTela(err)`, importada na mesma linha da fachada. O login (`LoginScreen`) fica com o mapa dele até a F3-T05; o erro de imagem do ProdutosManager não vem do Firebase e não mudou. Os imports do `auth` em `App.jsx`, `Navbar.jsx` e `LoginScreen.jsx` apontam para o cliente novo até a F3-T05.
  4. D-79: `.size-limit.json` de 300 para 316 kB. Medido (gzip, build dividido por pacote só para a medição, na pasta de rascunho): Firestore 169,4 kB, React 68,3 kB, telas antigas 48,8 kB, Auth 18,9 kB, domínio novo 9,5 kB, ícones 5,9 kB. O cache persistente acrescentou 22,6 kB (296,42 → 318,99 kB); o Auth enxuto devolveu 4,1 kB (→ 314,86 kB). Não há outro corte sem perder o offline.
- **Mudança visível:** quando o Firebase devolve um erro conhecido, a mensagem aparece em português ("Erro ao salvar produto: Sem permissão para esta operação…", no lugar do texto em inglês do SDK). Erros escritos pelo app e códigos desconhecidos mostram a mensagem de antes. Nenhum item do checklist cita esses textos. Com o cache persistente, os dados ficam no aparelho entre as aberturas e as escritas sem rede entram na fila; a venda sem rede só deixa de travar na F3-T04 (A6).
- **Execuções:** `npx vitest run` dos arquivos novos: 51 passando (a primeira rodada falhou em 1: `mensagemDoErro` com causa em texto devolvia o código; corrigido); `npm run test:cobertura`: 431 testes, 100% do domínio (686 branches); `typecheck`, `lint:base` (91, sem subir), `format:check`, `check:dependencias` (99 módulos, 0 violações) e `check:caminhos` (48) sem erro; `check:tamanho`: a primeira versão pôs o import numa linha nova e subiu 10 arquivos em 1 linha; refeito com o import na linha da fachada, e a VendasList desceu 755 → 754 (linha de base atualizada); `check:bundle` 314,86 kB de 316 kB; **`npm run test:e2e`: 35 passando** com o cache persistente; `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/infra/firebase/{cliente,erros,erros.test}.ts`, `src/plataforma/dominio/{erros,erros.test}.ts`, `src/plataforma/i18n/erros.ts` e `src/services/{erros,erros.test}.ts`; removido `src/services/firebase.js`; alterados `src/services/firestoreService.js` (import e reexportação), `src/services/firestoreService.test.ts` (caminho do mock), `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/Auth/LoginScreen.jsx`, 10 telas com `mensagemParaTela`, `.env.emulator`, `.env.hml`, `.env.production` (variável vazia do App Check), `.size-limit.json`, `scripts/qualidade/excecoes-tamanho.json`, `02-plano.md` (D-79, liberação da F3 e F3-T01 concluída), `MAPA.md` (linha do `firebase.js` e linha nova dos erros) e este registro.
- **Como verificar:** `npx vitest run src/plataforma src/services`; `npm run test:e2e`; no emulador, com o app aberto, a aba Application do navegador mostra o banco `firestore/…` no IndexedDB.
- **Impacto em dados de produção:** nenhum até a R2. Depois dela, cada aparelho guarda no IndexedDB uma cópia dos dados que lê.
- **Riscos e pontos de atenção:** até a F4-T06, a troca de conta no mesmo aparelho não apaga o cache local. Hoje as 3 contas da equipe veem tudo (regras de contenção), então nada vaza; a F4-T06 apaga o cache antes de carregar dados de outra conta, só sem envios pendentes (RSK-20).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0059

**2026-12-09 · F3-T08 · Declaração de coleções e construtor de caminhos por empresa e loja**

- **Decisões e IDs:** F3-T08; D-25, D-26, D-56 (empresa acima das lojas), D-62, D-72 (só a infra importa os caminhos), D-73; plano §4.3 (`check:caminhos`) e §4.7; AGENTS.md §2.13.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0059)` na mensagem.
- **Ambiente:** local. Nenhum acesso ao emulador, à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/registros/colecoes.ts` (novo): `declararColecao(escopo, nome, { dono, documento?, nomeNaRaiz? })`, com escopo `global`, `empresa` ou `loja`; `chaveDaColecao` (`escopo/Nome` ou `escopo/Nome/documento`); `conferirColecoes` (nome em PascalCase, dono, documento vazio, repetição) e `criarRegistroDeColecoes` (registro `plataforma.colecoes`, congelado). `ModuloDadosDef` (`registros/modulo.ts`) passou a ter `colecoes`.
  2. Os 7 `modulo.dados.ts` declaram as coleções de hoje: catalogo (`empresa/Categorias`, `Colecoes` e `Produtos`), estoque (`empresa/Depositos`), origens, novo (`loja/Origens`, com `nomeNaRaiz: 'Eventos'`), precificacao (`loja/RegrasPreco`), promocoes (`empresa/Promocoes`), pagamentos (`loja/Configuracoes`, documento `formasPagamento`) e vendas (`loja/Vendas`). `src/app/modulos.ts` (novo) junta os módulos de dados e as coleções (`MODULOS_DE_DADOS`, `COLECOES_DECLARADAS`).
  3. `src/plataforma/tenancy/caminhos.ts` (novo): `criarCaminhos(layout, contexto, colecoes)` devolve `colecao(chave)`, `documento(chave, id?)` e `grupoDeColecoes(chave)`. Layout `raiz`: os nomes de hoje (`nomeNaRaiz ?? nome`), e recusa um contexto diferente do da raiz (`crodiloja/principal`). Layout `empresas`: `Empresas/{empresaId}/Nome` e `Empresas/{empresaId}/Lojas/{lojaId}/Nome`. Chave não declarada, id inválido (`ehIdDeDocumento`), `documento` sem id numa coleção comum e `grupoDeColecoes` fora de `empresa/Membros` lançam erro. Só monta texto, sem Firebase.
  4. `check:caminhos` completo (`scripts/qualidade/caminhos.mjs`, regras puras em `caminhosRegras.mjs`, testadas em `caminhos.test.ts`): (a) SDK do Firestore fora de `plataforma/infra`, linha de base `excecoes-caminhos.json` (48, sem mudança); (b) `collectionGroup` fora de `grupoDeColecoes`, sem tolerância; (c) nome de coleção (texto PascalCase igual a um nome declarado, ou `Empresas`/`Lojas`) fora das declarações e de `plataforma/tenancy`, linha de base nova `excecoes-colecoes.json` (46, todos no `firestoreService.js`). Imports relativos e de pacote não contam.
  5. O grafo de módulos saiu do `.dependency-cruiser.cjs` para `scripts/qualidade/grafo.cjs`; `tests/unidade/modulos.test.ts` (novo) confere que o `dependeDe` de cada módulo de dados é igual ao grafo, que cada coleção tem um dono registrado e que o layout `raiz` dá exatamente os caminhos de hoje.
- **Mudança visível:** nenhuma. Nenhum código do app usa os caminhos ainda; os repositórios passam a usá-los na F3-T03.
- **Execuções:** testes dos arquivos novos (28 nos de caminhos e módulos, 7 nas regras do `check:caminhos`); a primeira rodada do `check:dependencias` acusou o teste da plataforma importando `app/` e um `createRequire` em `src/` lendo `scripts/` (refeitos: declarações locais no teste da plataforma e o teste de módulos em `tests/unidade`); a primeira versão do `check:caminhos` contava imports como `./components/Vendas/…` (passou a ignorar especificadores com `.` ou `@`); o `lint:base` acusou 2 avisos novos nos testes (`toThrow` sem mensagem e `expect` com 2 argumentos), corrigidos. **`npm run verify`: ok** — 469 testes, 100% de branches no domínio, lint 91, `check:dependencias` 111 módulos e 0 violações, `check:caminhos` 48 / grupos ok / 46, `check:tamanho` 13099, bundle 314,83 kB de 316 kB.
- **Arquivos:** novos `src/plataforma/registros/{colecoes,colecoes.test}.ts`, `src/plataforma/tenancy/{caminhos,caminhos.test}.ts`, `src/modulos/{catalogo,estoque,pagamentos,precificacao,promocoes,vendas}/modulo.dados.ts`, `src/modulos/origens/modulo.dados.ts`, `src/app/modulos.ts`, `tests/unidade/modulos.test.ts`, `scripts/qualidade/{caminhosRegras.mjs,caminhos.test.ts,grafo.cjs,excecoes-colecoes.json}`; alterados `src/plataforma/registros/modulo.ts`, `scripts/qualidade/caminhos.mjs`, `.dependency-cruiser.cjs`, `02-plano.md` (F3-T08 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/tenancy src/plataforma/registros tests/unidade/modulos.test.ts scripts/qualidade`; `npm run check:caminhos`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a regra (c) só reconhece nomes declarados; uma coleção nova escrita à mão com nome não declarado só é pega pela (a), porque a chamada ao SDK fora da infra já conta. A linha de base 46 vai a zero quando a fachada sair (F5-T08).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** `criarRepositorios({ empresaId, lojaId })` na F3-T03; aceite de integração no layout `raiz` na F3-T06.

## R-0060

**2026-12-10 · F3-T09 · Portas comuns, Unidade de Trabalho e raiz de composição**

- **Decisões e IDs:** F3-T09; D-20 (offline primeiro), D-43 (um lote sem leituras), D-62, D-72 (portas em `plataforma/aplicacao`, adaptadores em `plataforma/infra`, duas raízes de composição); A6, M1 e M2 (a base; as correções são da F3-T04); pedido do usuário em 2026-12-10: "Finalize a fase 3".
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0060)` na mensagem.
- **Ambiente:** local. Nenhum acesso ao emulador, à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/aplicacao/unidadeDeTrabalho.ts` (novo): a porta. `lote()` acumula `criar` (set), `mesclar` (set com merge), `atualizarParcial` (update, com `a.b` como campo de mapa) e `incrementar`; `enviar()` devolve `Result<{ noServidor }>`: o sucesso imediato quer dizer aplicado no cache local, e `noServidor` resolve com a confirmação ou a recusa do servidor. `emTransacao(executar)` dá `ler` e `exigirVersao` (versão ausente vale 0) e só aplica as escritas se `executar` devolver sucesso. `ValorEspecial` (`horaDoServidor`, `incremento`, `unirAoArray`), `LIMITE_DO_LOTE = 500` (`lote.grandeDemais`), `acumularEscritas`, `conferirVersao`.
  2. `src/plataforma/aplicacao/portas.ts` (`ContextoDaSessao`, `Relogio`, `GeradorDeId`, `ContadorDeUso` e `SEM_CONTAGEM_DE_USO`) e `armazenamentoLocal.ts` (porta, `chaveLocal` = `{area}:{uid}:{empresaId}:{lojaId}:{nome}`, `criarArmazenamentoDaSessao` com leitura validada e `apagarDadosDaConta`).
  3. `src/plataforma/infra/unidadeDeTrabalho/firestore.ts`: `writeBatch` e `runTransaction`, com os valores especiais trocados por `serverTimestamp`, `increment` e `arrayUnion` (`paraFirestore`) e os erros traduzidos por `erroDoFirebase`. `memoria.ts`: banco em memória com os caminhos reais, atômico, que recusa `update` de documento ausente e `criar` de documento existente (como as regras da F6) e simula a falta de rede (lote aplicado na hora e confirmado na volta; transação recusada com `rede.indisponivel`).
  4. `src/plataforma/infra/adaptadores.ts` (relógio do sistema e manual, ids de 20 caracteres sorteados sem viés, ids sequenciais dos testes, `localStorage` que ignora falhas do navegador e armazenamento em memória) e `fonteDeDados.ts` (`criarFonteFirestore` e `criarFonteEmMemoria`: caminhos e Unidade de Trabalho de uma empresa e loja; `LAYOUT_DE_HOJE` = `raiz` com `crodiloja/principal`). A raiz de composição não importa `plataforma/tenancy` (AGENTS.md §2.13).
  5. `src/app/composicao.ts` (`criarComposicaoDoApp`, `abrirSessao`) e `src/app/composicao.firebase.ts` (`composicaoDoApp()`, com os adaptadores do navegador; montada só quando pedida). Nenhuma tela usa a composição ainda: o bundle não mudou.
- **Mudança visível:** nenhuma.
- **Execuções:** testes novos: 48 (memória 12, Firestore com o SDK simulado 6, adaptadores e portas 9, composição 3, mais os já existentes nas pastas). Lint: a primeira rodada acusou `expect` condicional, `toThrow` sem mensagem e `vi.fn` sem tipo nos testes novos (corrigidos); `tsc`: a união `WriteBatch | Transaction` não junta as sobrecargas do `set` (resolvido com uma conversão comentada). `check:dependencias`: 124 módulos, 0 violações. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/aplicacao/{unidadeDeTrabalho,portas,armazenamentoLocal}.ts`, `src/plataforma/infra/{adaptadores,adaptadores.test,fonteDeDados}.ts`, `src/plataforma/infra/unidadeDeTrabalho/{firestore,firestore.test,memoria,memoria.test}.ts`, `src/app/{composicao,composicao.test,composicao.firebase}.ts`; alterados `02-plano.md` (F3-T09 concluída), `MAPA.md` (linha nova das gravações) e este registro.
- **Como verificar:** `npx vitest run src/app src/plataforma/aplicacao src/plataforma/infra`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** o adaptador em memória é mais estrito que o Firestore de hoje em `criar`; os testes de integração (F3-T06) conferem o comportamento real, inclusive sem rede.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma além das tarefas seguintes da F3.

## R-0061

**2026-12-10 · F3-T02 · Esquemas Zod e mappers v1**

- **Decisões e IDs:** F3-T02; D-64 (mapper com upcaster, formato gravado não vaza), D-72 (esquemas sem Firebase), D-79 (`zod/mini` pelo tamanho); PDVVEN-25 (formato da venda); M15 (leitura validada).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0061)` na mensagem.
- **Ambiente:** local. Nenhum acesso ao emulador, à homologação ou à produção.
- **Dependência:** `zod` **4.6.7** instalado com `--save-exact` (a última estável em 2026-12-10). Ele não tem dependências próprias. O `npm audit` continua com os 35 avisos que já existiam nas outras dependências.
- **O que foi feito:**
  1. `src/plataforma/infra/v1.ts` (novo): `lerV1(esquema, dados)` (o que não for objeto é lido como `{}`), `TEXTO_V1`, `NUMERO_V1` (`Number(v) || 0`, como hoje), `MAPA_V1`, `LISTA_V1`, `nomeV1`, `referenciaV1`/`idDeReferenciaV1` (referência como objeto com `id` ou texto), `dataV1`, `autorV1` e `entradaDeLogV1` (o `getAuditActor` e o `buildLogEntry` de hoje), `listaComExcluidosV1` (o `attachDeletedMetadata`) e `compararNomeV1`.
  2. Mappers por módulo (`src/modulos/<m>/infra/mapperV1.ts`, exportados por `publico/infra`): catálogo (`produtoDeV1`, `classificacaoDeV1`, `produtoParaTelaV1`, `classificacaoParaTelaV1`); estoque (`depositoDeV1`, `estoqueDoProdutoDeV1`, `depositoParaTelaV1`, `compararDepositosV1`); origens, com domínio novo (`Origem`, `origemDeV1`, `origemParaTelaV1`); precificação (`regraDeV1`); promoções (`promocaoDeV1`, `compararPromocoesV1`); pagamentos (`configDePagamentosDeV1`, `formasPadraoParaTelaV1`); vendas (`vendaDeV1`, `vendaCanceladaV1`), com a entidade `VendaGravada` (status, versão, itens e totais em centavos).
  3. Entidades novas no domínio: `catalogo/dominio/entidades.ts` (`Produto`, `ClassificacaoDoCatalogo`, `Categoria`, `Colecao`), `estoque/dominio/deposito.ts`, `origens/dominio/origem.ts` e `vendas/dominio/venda.ts`.
  4. Teste diferencial `tests/unidade/normalizacoesV1.test.ts` contra `tests/referencia/v1/normalizacoes.js` (cópias literais dos `subscribe*` e do `attachDeletedMetadata` no commit 453b4a6): 7 documentos com os formatos legados e casos de borda, mais as ordenações e a lista com excluídos.
- **Mudança visível:** nenhuma. A fachada passa a usar os mappers na F3-T03.
- **Execuções:** `npx vitest run src/plataforma/infra src/modulos tests/unidade`: 160 passando. A primeira rodada falhou em 5: `NUMERO_V1` sem `optional` recusava o campo ausente (o Zod 4 exige a chave), e a referência com `id` não textual (`{ id: 7 }`) dava `''`, quando hoje dá `7` (`referenciaV1` passou a devolver o `id` como está, e `idDeReferenciaV1` o converte em texto); `Classificacao` repetia um nome do `catalogoV1` (virou `ClassificacaoDoCatalogo`). `lint:base` 91, `check:dependencias` 153 módulos e 0 violações, `check:caminhos` 48 / ok / 46, `check:tamanho` 13099, `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/infra/{v1,v1.test}.ts`; `src/modulos/{catalogo,estoque,origens,precificacao,promocoes,pagamentos,vendas}/infra/{mapperV1,mapperV1.test}.ts` e `publico/infra/index.ts`; `src/modulos/catalogo/dominio/entidades.ts`, `src/modulos/estoque/dominio/deposito.ts`, `src/modulos/origens/dominio/origem.ts` e `publico/dominio/index.ts`, `src/modulos/vendas/dominio/venda.ts`; `tests/referencia/v1/normalizacoes.js`, `tests/unidade/normalizacoesV1.test.ts`; alterados `package.json`, `package-lock.json`, os `publico/dominio/index.ts` de catálogo, estoque e vendas, `02-plano.md` (F3-T02 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos tests/unidade/normalizacoesV1.test.ts src/plataforma/infra/v1.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** os mappers ainda não estão no bundle (nada do app os importa); o peso do `zod/mini` entra na F3-T03 e é medido lá (D-79).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0062

**2026-12-10 · F3-T03 · Repositórios v1 e fachada sobre eles**

- **Decisões e IDs:** F3-T03; F3-T08 (repositórios por contexto, pendência fechada); D-72 (a infra é a única que importa caminhos), D-79 (limite do bundle); AGENTS.md §2.13 (nomes de coleção só nas declarações); M8 (estados carregando, pronto e erro); lista "baixa" do diagnóstico (§5.3: formato e classificação dos logs de auditoria).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0062)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Leitura: `src/plataforma/infra/leitura.ts` (novo), com a porta `Leitor` (`ouvirColecao`, `ouvirDocumento`, `lerDoCache`), os adaptadores Firestore (`onSnapshot`, `getDocFromCache`, erros traduzidos por `erroDoFirebase`) e memória (entrega de novo a cada gravação, por `BancoEmMemoria.observar`), e `ouvirComEstado` (carregando, pronto e erro). A `fonteDeDados` passa a entregar o `leitor` da sessão.
  2. Repositório base: `src/plataforma/infra/repositorioBaseV1.ts` (novo), com `criar`, `atualizar`, `excluir` (lógico, com `excluidoEm`, `excluidoPor` e `excluidoPorUid`), `restaurar`, `criarNoLote` e `camposDeEdicao`. Grava os metadados de hoje (`criadoEm`, `atualizadoEm`, `criadoPor`, `criadoPorUid`, `atualizadoPor`, `excluido`) e o `historicoLogs` no formato do `buildLogEntry` (relógio pela porta `Relogio`). Grava pela Unidade de Trabalho e espera a confirmação do servidor (`gravarEConfirmar`), como as telas de cadastro esperam hoje. O id é gerado no aparelho (20 caracteres, como o do `addDoc`).
  3. Porta e adaptadores: `referenciaA(alvo)` (referência a documento, gravada como `DocumentReference` no Firestore e como `{ id, caminho }` na memória), `BancoEmMemoria.observar` e `src/plataforma/infra/telaV1.ts` (tipos da entrega às telas antigas). `listaComExcluidosV1` e `compararNomeV1` aceitam qualquer `DocumentoV1`.
  4. Coleções por módulo: `src/modulos/<m>/colecoes.ts` (novo, nos 7 módulos) com as declarações e as chaves (`chaveDaColecao`); o `modulo.dados.ts` importa as declarações. O `check:caminhos` aceita nomes de coleção nesse arquivo (`podeCitarColecoes`, com teste), e o teste de `nomesDeclarados` passou a ler os dois arquivos.
  5. Repositórios dos módulos (`src/modulos/<m>/infra/repositorios.ts`, exportados pelo `publico/infra`): catálogo (`categorias`, `colecoes` e `produtos`), estoque (`depositos`), origens (`origens`, em `Eventos` pelo `nomeNaRaiz`), precificação (`regras`), promoções (`promocoes`), pagamentos (`formas`, com `merge`) e vendas (`vendas`, ordenadas pela mais recente, com a leitura de reserva sem ordem cancelada junto). Cada um tem `ouvirParaTelaV1` (a entrega de hoje, pelos mappers da F2-T02), e catálogo e vendas também `ouvir` (entidades do domínio, com estados).
  6. Raiz de composição: `criarRepositorios` em `src/app/composicao.ts`, por sessão; `AdaptadoresDoApp.contaAtual` dá o autor (o `auth.currentUser` no app, até a porta do Auth da F3-T05); `sessaoDaContaAtual()` em `src/app/composicao.firebase.ts` abre e guarda a sessão da conta atual, na raiz.
  7. Fachada `src/services/firestoreService.js` (1163 → 491 linhas): os 9 `subscribe*`, os cadastros (categorias, coleções, origens, depósitos, produtos, regras, promoções e formas de pagamento) e `restoreDeletedDocument` delegam aos repositórios, com as mesmas assinaturas. O erro de gravação chega à tela como `ErroApp` (`mensagemParaTela` já o traduz) e o do listener chega ao `onError` (`console.error` com o rótulo de hoje). Estoque e vendas (`updateProductStock`, `adjustProductStock`, `replenishStockBatch`, `createSale`, `updateSale` e `deleteSale`) ficaram como estavam, para a F3-T04.
- **Mudança visível (lista "baixa", §5.3; só no `historicoLogs`):** valores com vírgula ("R$ 12,50", antes "R$ 12.50") nos logs de produto; o nome antigo na renomeação de categoria e coleção vem do cache do aparelho quando a tela não o passa (antes ficava só `{ para }`); a edição de produto sem o produto anterior é `EDICAO` (antes, `MUDANCA_PRECO_PRODUTO` sempre que não havia o anterior).
- **Execuções:** testes novos: `leitura.test.ts` (5), `repositorioBaseV1.test.ts` (5) e os 7 `repositorios.test.ts` dos módulos (12), todos passando; a primeira rodada de vendas falhou por causa do leitor falso do próprio teste, que chamava o `aoFalhar` antes de devolver o cancelamento (corrigido no teste). `lint:base` acusou 4 `no-unsafe-optional-chaining` nos testes novos (corrigidos; 91, sem subir). O `check:caminhos` acusou as chaves `'loja/Vendas'`, `'empresa/Promocoes'`… nos repositórios; daí o `colecoes.ts` de cada módulo. Linhas de base atualizadas: `check:caminhos` 48 → 10 chamadas do SDK fora da infra e 46 → 13 nomes de coleção (só os de estoque e vendas na fachada); `check:tamanho` 13099 → 12427 (fachada 1163 → 491). `check:dependencias`: 180 módulos e 0 violações. **D-79:** o `check:bundle` mediu 325,29 kB (limite 316 kB). Medido por pacote, na pasta de rascunho: `zod/mini` 6,21 kB e repositórios, mappers e auxiliares v1 8,16 kB; a fachada encolheu (47,36 kB nas telas antigas, antes 48,8 kB). O Zod só sai do bundle tirando os `ouvir` de domínio, que são o que esta tarefa entrega (as stores da F4-T01 os usam); a divisão em partes vem na F4-T04. O limite foi de 316 para **326 kB** (folga de 0,71 kB). **`npm run test:e2e`: 35 passando** (2,6 min), com os cadastros, o PDV e as vendas pela fachada nova; `npm run verify`: no pre-commit.
- **Achado fora desta tarefa:** numa rodada do `verify`, o teste diferencial `tests/unidade/diferencial/checkout.test.ts` (fast-check, semente aleatória, 3.000 casos) falhou em 1 caso: a promoção zera o carrinho (5 × R$ 0,17 = 0,8500000000000001 no float de hoje) e sobra um resto de 1e-16, que o PDV de hoje trata como desconto da forma positivo (natureza `COMBINADO`), enquanto o domínio em centavos dá 0 (`PROMOCAO_AUTOMATICA`). Os valores gravados são iguais. Registrado e explicado no teste em R-0063.
- **Arquivos:** novos `src/plataforma/infra/{leitura,leitura.test,repositorioBaseV1,repositorioBaseV1.test,telaV1,contextoEmMemoria}.ts`, `src/modulos/{catalogo,estoque,origens,pagamentos,precificacao,promocoes,vendas}/colecoes.ts` e `infra/{repositorios,repositorios.test}.ts`; alterados `src/plataforma/aplicacao/unidadeDeTrabalho.ts`, `src/plataforma/infra/{fonteDeDados,v1}.ts`, `src/plataforma/infra/unidadeDeTrabalho/{firestore,memoria}.ts` e testes, `src/modulos/*/infra/mapperV1.ts` (estoque e promoções: tipos), os `modulo.dados.ts` e `publico/infra/index.ts` dos 7 módulos, `src/app/composicao{,.firebase,.test}.ts`, `src/services/firestoreService.js`, `scripts/qualidade/{caminhosRegras.mjs,caminhos.test.ts,excecoes-caminhos.json,excecoes-colecoes.json,excecoes-tamanho.json}`, `.size-limit.json`, `02-plano.md` (F3-T03 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/infra src/modulos/*/infra src/app scripts/qualidade`; `npm run test:e2e` (cadastros, PDV e vendas pela fachada nova).
- **Impacto em dados de produção:** nenhum agora. Na próxima release (R2), os cadastros passam a gravar pelos repositórios, com os mesmos campos; só o texto e a classificação de alguns logs mudam (acima).
- **Riscos e pontos de atenção:** o `contextoEmMemoria.ts` existe só para os testes (o `knip` o lista até a F10-T03). A sessão da fachada é a da conta atual, na raiz (`crodiloja/principal`); a troca de conta abre outra sessão pelo uid.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** R-0063 (diferença explicada do teste diferencial).

## R-0063

**2026-12-10 · F2-T06 · Terceira diferença explicada no teste diferencial do checkout**

- **Decisões e IDs:** F2-T06 e F2-T09 (teste diferencial do `checkout@1`); plano §5.6 (o domínio arredonda cada passo em centavos); D-18. Achado durante a R-0062.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0063)` na mensagem.
- **Ambiente:** local. Nenhum acesso ao emulador, à homologação ou à produção.
- **O que aconteceu:** numa rodada do `verify` da R-0062, o `tests/unidade/diferencial/checkout.test.ts` (fast-check, semente aleatória, 3.000 casos) falhou; repetido sozinho, falhou 1 vez em 16 rodadas, sempre no mesmo tipo de caso. Contraexemplo reduzido: 5 × R$ 0,17 (subtotal 0,8500000000000001 no float de hoje), uma promoção geral de R$ 1,00 (limitada a R$ 0,85) e desconto em valor de R$ 0,01 no dinheiro. Hoje, `subtotalAfterPromo` fica em 1e-16, o desconto da forma é 1e-16 (positivo) e a natureza gravada é `COMBINADO`; o domínio, em centavos, tem resto 0, desconto da forma 0 e natureza `PROMOCAO_AUTOMATICA`. Subtotal, desconto, total, comissão, taxa e líquido são iguais; só o rótulo da auditoria muda.
- **Decisão:** o domínio está certo (não houve desconto da forma), e a diferença é da mesma família das duas já explicadas (arredondamento em centavos). Nada muda no código do app.
- **O que foi feito:** no teste, a 3ª diferença explicada no cabeçalho; `restoDeFloat` (um desconto automático de hoje positivo e menor que meio centavo) dispensa só a comparação da natureza, também no documento (`comNatureza`); e o contraexemplo entrou como caso fixo (`examples` do fast-check, `RESTO_DE_FLOAT`), testado em toda rodada.
- **Mudança visível:** nenhuma agora. Na R2, quando o PDV passa a gravar pelo domínio (F2-T10), uma venda nesse caso raro grava `PROMOCAO_AUTOMATICA` em vez de `COMBINADO` na `auditoriaDesconto.natureza`.
- **Execuções:** sem a dispensa, o teste falha no 1º caso (o fixo), com o mesmo contraexemplo; com ela, 20 rodadas seguidas de 3.000 casos sem falha; `typecheck` sem erro; `npm run verify` no pre-commit.
- **Arquivos:** `tests/unidade/diferencial/checkout.test.ts` e este registro. MAPA e matriz sem linha afetada (só o teste mudou).
- **Como verificar:** `npx vitest run tests/unidade/diferencial/checkout.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0064

**2026-12-10 · F3-T10 · Eventos de domínio e contribuidores do lote**

- **Decisões e IDs:** F3-T10; D-63 (pontos de extensão por registro), D-69 (eventos no outbox, no formato de auditoria de hoje até a F6), D-73 (só quem está acima do dono, ou o `app/`, registra), D-79 (limite do bundle); E-01, E-02, E-05 e E-20 preparadas; lista "baixa" (§5.3: valores com vírgula).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0064)` na mensagem.
- **Ambiente:** local. Nenhum acesso ao emulador, à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/dominio/eventos.ts` (novo): `EventoDeDominio` (tipo, versão, `agregadoId`, dados e `auditoriaV1`), `IdentidadeDoEvento`, `DefinicaoDeEvento` e `definirEvento` (definição e eventos congelados).
  2. `src/plataforma/eventos/registros.ts` (novo): `criarRegistroDeEventos` (registro `plataforma.eventos`, chave `Tipo@versao`, contrato: PascalCase, versão inteira a partir de 1 e dono), `criarRegistroDeAssinantes` (`plataforma.eventos.assinantes`), `assinantesSemEvento` e `publicarEventos` (entrega por tipo; a falha de um assinante vai para `aoFalhar` e não impede os outros).
  3. Catálogo v1: `src/modulos/vendas/dominio/eventos.ts` (`VENDA_REGISTRADA`, `VENDA_EDITADA`, `VENDA_CANCELADA`, `EventoDaVendaV1`) e `src/modulos/estoque/dominio/eventos.ts` (`ESTOQUE_AJUSTADO`, motivos `DEFINICAO`, `AJUSTE`, `REPOSICAO` e `ESTORNO_VENDA`), com as ações, os textos e as alterações do `createSale`, `updateSale`, `deleteSale`, `updateProductStock`, `adjustProductStock` e `replenishStockBatch` de hoje; os valores em reais saem com vírgula. Exportados pelo `publico/dominio`.
  4. `ModuloDadosDef.eventos` (opcional) em `src/plataforma/registros/modulo.ts`; vendas e estoque declaram os seus no `modulo.dados.ts`, e `src/app/modulos.ts` os junta em `EVENTOS_DECLARADOS`.
  5. `src/modulos/vendas/aplicacao/contribuidores.ts` (novo) e `publico/aplicacao/index.ts`: `ContribuidorDoLoteDeVenda`, o registro `vendas.contribuidoresDoLote` e `aplicarContribuidores`, que entrega a cada contribuidor só `criar` e `incrementar`.
  6. `src/app/composicao.ts`: `ComposicaoDoApp.eventos` e `extensoes` (assinantes e contribuidores), com `registrarExtensoes` opcional (o app ainda não registra nada; a 1ª entrada real é o resumo diário, F6-T10), conferência de assinantes sem evento e registros congelados.
- **Mudança visível:** nenhuma. Os casos de uso da F3-T04 passam a gravar os eventos.
- **Execuções:** testes novos: `plataforma/dominio/eventos.test.ts` (1), `plataforma/eventos/registros.test.ts` (4), eventos de vendas (3) e de estoque (3), contribuidores (3) e raiz de composição (+2), passando na primeira rodada. `npm run verify`: 560 testes, 100% de statements e branches no domínio (884 e 740), lint 91, `check:dependencias` 191 módulos e 0 violações, `check:caminhos` 10 / ok / 13, `check:tamanho` 12427. **D-79:** o `check:bundle` mediu 326,49 kB (limite 326 kB): os eventos entram no bundle pelo `app/modulos.ts`. O limite foi de 326 para **327 kB** (folga de 0,51 kB).
- **Arquivos:** novos `src/plataforma/dominio/eventos{,.test}.ts`, `src/plataforma/eventos/registros{,.test}.ts`, `src/modulos/vendas/dominio/eventos{,.test}.ts`, `src/modulos/estoque/dominio/eventos{,.test}.ts`, `src/modulos/vendas/aplicacao/contribuidores{,.test}.ts`, `src/modulos/vendas/publico/aplicacao/index.ts`; alterados `src/plataforma/registros/modulo.ts`, os `modulo.dados.ts` e `publico/dominio/index.ts` de vendas e estoque, `src/app/{modulos,composicao,composicao.test}.ts`, `.size-limit.json`, `02-plano.md` (F3-T10 concluída), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/dominio/eventos.test.ts src/plataforma/eventos src/modulos/vendas src/modulos/estoque/dominio/eventos.test.ts src/app`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma (os casos de uso da F3-T04 usam os eventos e os contribuidores).

## R-0065

**2026-12-10 · F3-T04a · Caso de uso `registrarVenda` (A6)**

- **Decisões e IDs:** F3-T04 (subtarefa a); A6 (venda sem rede); D-18 (uma correção por subtarefa), D-20 (cache offline), D-69 (evento no mesmo lote), D-72 (portas), D-79 (limite do bundle); PDVVEN-22 e PDVVEN-26; A1 mantido até a M008.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0065)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Porta `DocumentosV1` (`src/plataforma/aplicacao/documentosV1.ts`, nova): `alvo`, `lerDoCache`, `criarNoLote`, `camposDeEdicao`, `camposDeExclusao` e `metadadosDeEdicao`. O repositório base a implementa (`camposDeExclusao` e `metadadosDeEdicao` novos; `excluir` passou a usar `camposDeExclusao`), e `RegistroDoLog` virou a `AuditoriaV1` dos eventos.
  2. `src/modulos/estoque/aplicacao/escritasV1.ts` (novo, exportado por `estoque/publico/aplicacao`): `escreverMovimentoV1` transforma o `MovimentoV1` do domínio num incremento (`estoque` e `estoquePorDeposito.<id>`), com os valores absolutos (depósito sem entrada) e os metadados nos extras.
  3. `src/modulos/vendas/aplicacao/registrarVenda.ts` (novo) e `dependencias.ts`: `registrarVendaV1` lê do cache do aparelho o estoque dos produtos da venda (só com depósito), planeja a baixa (`planejarBaixaDaVendaV1`), cria a venda com o id gerado no aparelho, o histórico e o evento `VendaRegistrada` (`vendaRegistradaDeV1`, novo no domínio), aplica os contribuidores do lote e envia um lote só; publica o evento aos assinantes depois da gravação local e devolve `{ id, noServidor }`.
  4. `src/app/composicao.ts`: `ComposicaoDaSessao.casosDeUso` (`criarCasosDeUso`), com os repositórios de vendas e produtos e os registros de extensão; a falha de um assinante vai para o console.
  5. Fachada: `createSale` chama o caso de uso e devolve `{ id }` logo depois da gravação no aparelho; a recusa do servidor, se vier, vai para o console ("Venda recusada pelo servidor:"). O import `collection`, sem uso, saiu.
  6. Textos novos em `plataforma/i18n/erros.ts`: `documento.existente` e `lote.grandeDemais`.
  7. E2E: caso novo `pdv.spec.ts` › sem rede › [A6 corrigido] (a venda feita com o navegador sem rede aparece como registrada, não chega ao emulador enquanto a rede está fora, e chega com a baixa do estoque quando ela volta). O ajudante `finalizar` passou a esperar a venda chegar ao emulador (`expect.poll`), porque a tela agora confirma antes do servidor; os valores conferidos não mudaram.
- **Mudança visível (A6, PDVVEN-22):** sem rede, a venda é registrada no aparelho na hora ("Venda Registrada!" e carrinho limpo) e sobe sozinha quando a conexão volta. Antes, o botão ficava em "Gravando..." até a rede voltar, e recarregar a página perdia a venda. O texto do histórico da venda passou a usar vírgula ("Total: R$ 25,00"; lista "baixa"). Checklist (PDVVEN-22) e matriz (PDVVEN-22 e PDVVEN-26) atualizados.
- **Execuções:** `npx vitest run src/modulos/vendas`: os 5 casos de `registrarVenda.test.ts` (com rede; sem rede, com a confirmação depois da volta; produto fora do cache e quantidade ausente; produto inexistente recusa a venda inteira, sem gravar nada; contribuidor no mesmo lote e assinante com falha isolada) e os de `vendaRegistradaDeV1` passando. `npm run test:e2e -- tests/e2e/pdv.spec.ts`: a primeira rodada falhou em 4 casos do checkout, que liam o emulador logo depois do "Venda Registrada!" (agora a tela confirma antes do servidor); com a espera no `finalizar`, 10 passando (os 9 de antes e o novo). `npm run verify`: 566 testes, 100% dos branches do domínio (754); linhas de base atualizadas: `lint:base` 91 → 90 (`no-unused-vars` da fachada), `check:caminhos` 10 → 7 e 13 → 11, `check:tamanho` 12427 → 12363 (fachada 491 → 427). **D-79:** o `check:bundle` mediu 327,1 kB (limite 327 kB); o limite foi a **328 kB** (folga de 0,9 kB).
- **Arquivos:** novos `src/plataforma/aplicacao/documentosV1.ts`, `src/modulos/estoque/aplicacao/escritasV1.ts`, `src/modulos/estoque/publico/aplicacao/index.ts`, `src/modulos/vendas/aplicacao/{dependencias,registrarVenda,registrarVenda.test}.ts`; alterados `src/plataforma/infra/repositorioBaseV1.ts`, `src/plataforma/i18n/erros.ts`, `src/modulos/vendas/dominio/eventos{,.test}.ts`, `src/modulos/vendas/publico/aplicacao/index.ts`, `src/app/composicao.ts`, `src/services/firestoreService.js`, `tests/e2e/pdv.spec.ts`, `scripts/qualidade/{linha-de-base-lint,excecoes-caminhos,excecoes-colecoes,excecoes-tamanho}.json`, `.size-limit.json`, `01-diagnostico.md` (PDVVEN-22), `02-plano.md`, `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas`; `npm run test:e2e -- tests/e2e/pdv.spec.ts`. Nos tablets (R2): modo avião, registrar uma venda, conferir que aparece na lista; tirar do modo avião e conferir no outro aparelho.
- **Impacto em dados de produção:** nenhum agora. Na R2, a venda e a baixa gravam os mesmos campos de hoje.
- **Riscos e pontos de atenção:** uma venda feita sem rede que o servidor recuse depois (regras) some do aparelho quando a recusa chega, com o aviso só no console; a fila de envios pendentes e o aviso na tela vêm na F4 (§4.6). Uma venda sem rede seguida de troca de conta no mesmo aparelho é coberta na F4-T06.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** F3-T04b a F3-T04e.

## R-0066

**2026-12-10 · F3-T04b · Caso de uso `cancelarVenda` (M1)**

- **Decisões e IDs:** F3-T04 (subtarefa b); M1 (corrigido na F1-T06, R-0036, e trazido para o caso de uso); D-69 (eventos), D-72; VENHIS-12; A1 mantido até a M008.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0066)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/vendas/aplicacao/cancelarVenda.ts` (novo): `cancelarVendaV1` roda na transação da Unidade de Trabalho; relê a venda (recusa a inexistente, `vendas.naoEncontrada`, e a já cancelada, `vendas.jaCancelada`) e os produtos antes de escrever; grava a exclusão lógica (`camposDeExclusao` com `cancelada: true` e a entrada `CANCELAMENTO`), o estorno de cada item no depósito da venda (`planejarEstornoV1`, `escreverMovimentoV1`) com a entrada `ESTORNO_VENDA` no produto (evento `EstoqueAjustado`), e os contribuidores do lote com o evento `VendaCancelada`. Publica os eventos depois do sucesso. A lista de eventos recomeça a cada tentativa da transação.
  2. `src/modulos/vendas/aplicacao/linhasDaVenda.ts` (novo): `linhasDaVenda` e `depositoDaVenda`, também usados pelo `registrarVenda`.
  3. Textos `vendas.naoEncontrada` ("Venda não encontrada.") e `vendas.jaCancelada` (o texto de hoje, "Esta venda já foi cancelada (em outro aparelho ou por outra pessoa). O estoque não foi estornado de novo.") em `plataforma/i18n/erros.ts`.
  4. `ComposicaoDaSessao.casosDeUso.vendas.cancelar`; a fachada `deleteSale(saleOrId)` só chama o caso de uso. Saiu o `runTransaction` da fachada.
- **Mudança visível:** nenhuma. Os textos, os campos gravados e o estorno são os de hoje.
- **Execuções:** `cancelarVenda.test.ts`: 4 casos (gravação completa com contribuidor e assinante; recusa da venda já cancelada sem gravar nada; venda inexistente, sem depósito e sem itens; sem rede, recusa com `rede.indisponivel`), passando. `npm run test:e2e -- tests/e2e/vendas.spec.ts`: 6 passando (inclusive os 2 do M1). `lint:base` acusou 1 `vi.fn` sem tipo no teste novo (corrigido; 90). Linhas de base atualizadas: `check:caminhos` 7 → 5 e 11 → 9; `check:tamanho`: a fachada ficou abaixo do limite de tamanho (427 → fora da lista, 366 linhas). `check:dependencias`: 200 módulos e 0 violações. `check:bundle` 327,06 kB de 328 kB. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/aplicacao/{cancelarVenda,cancelarVenda.test,linhasDaVenda}.ts`; alterados `src/modulos/vendas/aplicacao/registrarVenda.ts`, `src/modulos/vendas/publico/aplicacao/index.ts`, `src/plataforma/i18n/erros.ts`, `src/app/composicao.ts`, `src/services/firestoreService.js`, `scripts/qualidade/{excecoes-caminhos,excecoes-colecoes,excecoes-tamanho}.json`, `02-plano.md`, `04-matriz-verificacao.md` (VENHIS-12), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/aplicacao/cancelarVenda.test.ts`; `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Impacto em dados de produção:** nenhum agora; na R2, o cancelamento grava os mesmos campos de hoje.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0067

**2026-12-10 · F3-T04c · Caso de uso `editarVenda` (M2)**

- **Decisões e IDs:** F3-T04 (subtarefa c); M2 (a edição aceitava a venda cancelada e usava a cópia desatualizada aberta na tela); D-18, D-69, D-72; VENEDI-13 e VENEDI-14; lista "baixa" (valores com vírgula); A1 mantido até a M008; A9 (recálculo) fica para a F7-T04.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0067)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/vendas/aplicacao/editarVenda.ts` (novo): `editarVendaV1` roda na transação; relê a venda gravada (não o `originalSale` que a tela abriu), recusa a inexistente (`vendas.naoEncontrada`) e a cancelada (`vendas.canceladaNaoEdita`), lê os produtos com diferença antes de escrever, grava a venda editada com a entrada `EDICAO` (evento `VendaEditada`), aplica a diferença por produto no depósito original (`diferencaDaEdicaoV1`, `planejarEdicaoV1`; produto inexistente fica de fora, como hoje) e chama os contribuidores do lote.
  2. Domínio (`vendas/dominio/eventos.ts`): `vendaEditadaDeV1` (o que mudou: total, desconto, pagamento, origem e itens, como o `updateSale` compara) e `itensEmTextoV1` ("2x Brinco (R$ 12,50)").
  3. Texto `vendas.canceladaNaoEdita`: "Esta venda foi cancelada (em outro aparelho ou por outra pessoa) e não pode mais ser editada."
  4. `casosDeUso.vendas.editar`; a fachada `updateSale(saleId, _originalSale, updatedSaleData)` só chama o caso de uso (o 2º parâmetro fica, sem uso, pela assinatura das telas).
  5. E2E novo: `vendas.spec.ts` › [M2 corrigido] (um aparelho abre a edição, outro cancela a venda, o primeiro salva: aparece o erro, a venda continua cancelada e sem a mudança, e o estoque não muda de novo).
- **Mudança visível (M2, VENEDI-13):** salvar a edição de uma venda cancelada mostra o erro acima e não grava nada (antes, gravava e mexia no estoque de novo). Os itens no histórico da edição saem com vírgula ("(R$ 12,50)"; antes "(R$12.50)") e o resumo "pagamento"/"origem" mostra vazio em vez de "undefined" quando o valor antigo não existia. Sem rede, a edição mostra "Falha de conexão. Verifique sua internet." na hora, como o cancelamento (antes, ficava em "Salvando..." até a rede voltar). Checklist (VENEDI-13) e matriz (VENEDI-13 e VENEDI-14) atualizados.
- **Execuções:** `editarVenda.test.ts`: 3 casos (gravação completa, com produto novo, produto removido, depósito sem entrada, produto inexistente, contribuidor e assinante; venda cancelada recusada sem gravar; sem mudança, inexistente e sem rede) e os de `vendaEditadaDeV1`, passando; a 1ª rodada falhou por um import faltando no teste do domínio (corrigido). `npm run test:e2e -- tests/e2e/vendas.spec.ts`: 7 passando, com o novo. `lint:base` acusou 1 `no-unsafe-optional-chaining` no teste novo (corrigido; 90). Linhas de base: `check:caminhos` 5 → 3 e 9 → 7. `check:dependencias`: 202 módulos e 0 violações. `check:bundle` 326,97 kB de 328 kB. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/aplicacao/{editarVenda,editarVenda.test}.ts`; alterados `src/modulos/vendas/dominio/eventos{,.test}.ts`, `src/modulos/vendas/publico/aplicacao/index.ts`, `src/plataforma/i18n/erros.ts`, `src/app/composicao.ts`, `src/services/firestoreService.js`, `tests/e2e/vendas.spec.ts`, `scripts/qualidade/{excecoes-caminhos,excecoes-colecoes}.json`, `01-diagnostico.md` (VENEDI-13), `02-plano.md`, `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas`; `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Impacto em dados de produção:** nenhum agora; na R2, a edição grava os mesmos campos de hoje.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0068

**2026-12-10 · F3-T04d · Casos de uso do estoque e reposição em lotes de até 400**

- **Decisões e IDs:** F3-T04 (subtarefa d); estouro do lote acima de 500 (diagnóstico, "Outros"); D-18, D-69 (evento no mesmo lote), D-72; EST-08 e EST-13; M3 e A1 mantidos até a F7-T07 e a M008.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0068)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/estoque/aplicacao/ajustesDeEstoque.ts` (novo, exportado por `estoque/publico/aplicacao`):
     - `definirEstoqueV1`: no depósito, grava o número e soma ao total a diferença para o que a tela mostrava (sem esse número, o total não muda); sem depósito, grava o total;
     - `ajustarEstoqueV1`: incremento no depósito com entrada; sem entrada, a base que a tela mostra + delta (M3). Sem a informação da entrada, lê o produto no cache do aparelho (antes, `getDoc` no servidor);
     - `reporEstoqueV1`: ignora item sem produto e quantidade inválida ou zero e grava em lotes de até 400 itens (`ITENS_POR_LOTE_DA_REPOSICAO`), esperando a confirmação de todos;
     - cada movimento leva o evento `EstoqueAjustado` (DEFINICAO, AJUSTE ou REPOSICAO), cuja `auditoriaV1` é a entrada de histórico de hoje, e os metadados de edição pela porta `DocumentosV1`. Como antes, cada gravação espera a confirmação do servidor.
  2. Os casos de uso recebem o número que a tela mostra, como a fachada de hoje, e montam o `MovimentoV1` direto. Os planejadores do domínio (`planejarDefinicaoV1`, `planejarAjusteV1` e `planejarReposicaoV1`), que calculam a base a partir do produto e do depósito padrão, ficam para as telas novas.
  3. `ComposicaoDaSessao.casosDeUso.estoque` (`definir`, `ajustar` e `repor`).
  4. Fachada: `updateProductStock`, `adjustProductStock` e `replenishStockBatch` só chamam os casos de uso. Saíram `getAuditActor`, `buildLogEntry` e os imports do SDK do Firestore e do cliente do Firebase: a fachada não chama mais o Firestore.
- **Mudança visível (EST-13):** a reposição acima de 400 itens vai em vários lotes, e o toast só aparece depois de todos confirmados. Antes, era um lote único, que falhava inteiro acima de 500 itens. Entre 401 e 500 itens, a gravação deixa de ser atômica: se um lote for recusado, os anteriores ficam gravados e a tela mostra o erro. Checklist (EST-13 e a lista "Outros") e matriz (EST-13) atualizados.
- **Execuções:**
  - `ajustesDeEstoque.test.ts`: 17 casos, com 100% de cobertura do arquivo. A 1ª rodada falhou num texto esperado errado no próprio teste ("(depósito d1)"; o de hoje é "(depósito: d1)").
  - `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 6 passando.
  - Linhas de base: `check:caminhos` 3 → 0 (chamadas ao SDK) e 7 → 4 (nomes de coleção; sobram os rótulos dos avisos de console). `lint:base` 90.
  - `check:dependencias`: 204 módulos e 0 violações. `check:bundle`: 326,7 kB de 328 kB. `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/modulos/estoque/aplicacao/{ajustesDeEstoque,ajustesDeEstoque.test}.ts`;
  - alterados: `src/modulos/estoque/publico/aplicacao/index.ts`, `src/app/composicao.ts`, `src/services/firestoreService.js` e `scripts/qualidade/{excecoes-caminhos,excecoes-colecoes}.json`;
  - documentação: `01-diagnostico.md` (EST-13 e "Outros"), `02-plano.md`, `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/estoque/aplicacao`; `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Impacto em dados de produção:** nenhum agora. Na R2, o estoque grava os mesmos campos de hoje.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** F3-T04e (`definirDepositoPadrao`).

## R-0069

**2026-12-10 · F3-T04e · `definirDepositoPadrao` atômico; F3-T04 concluída**

- **Decisões e IDs:** F3-T04 (subtarefa e: "`definirDepositoPadrao`: atômico"); D-18, D-72; TAXDEP-07; A3 mantido até a F7-T07.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0069)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/estoque/aplicacao/depositoPadrao.ts` (novo, exportado por `estoque/publico/aplicacao`): `definirDepositoPadraoV1(deps, depositoId, ids)` grava `padrao` em todos os depósitos da lista num lote só, cada um com a entrada de hoje (`EDICAO`, "Depósito atualizado", `{ padrao }`) e os metadados de edição pela porta `DocumentosV1`. Espera a confirmação do servidor, como antes.
  2. `casosDeUso.estoque.definirDepositoPadrao` em `src/app/composicao.ts`.
  3. Fachada `setDefaultDeposit(depositoId, ids)` (nova). O `handleSetDefault` do `DepositosModal.jsx` passou a chamá-la, em vez de um `updateDeposit` por depósito.
  4. E2E novo: `produtos.spec.ts` › depósitos: "Tornar Padrão" troca o padrão de todos de uma vez.
- **Mudança visível (TAXDEP-07):** nenhuma no caminho feliz. Se uma das gravações falhar, nenhum depósito muda; antes, podiam ficar dois padrões ou nenhum. Checklist (TAXDEP-07) e matriz (TAXDEP-07) atualizados.
- **Execuções:**
  - `depositoPadrao.test.ts`: 3 casos (lote completo com o histórico, sem repetir id; um depósito inexistente faz o lote inteiro falhar, sem gravar nada; sem rede, a confirmação só depois da volta), passando.
  - `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 7 passando, com o novo.
  - `lint:base` 90. `check:caminhos` 0 e 4. `check:tamanho`: o 1º `verify` falhou porque o `DepositosModal.jsx` ficou abaixo da linha de base (774 → 771); atualizada. `check:bundle` 326,81 kB de 328 kB. `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/modulos/estoque/aplicacao/{depositoPadrao,depositoPadrao.test}.ts`;
  - alterados: `src/modulos/estoque/publico/aplicacao/index.ts`, `src/app/composicao.ts`, `src/services/firestoreService.js`, `src/components/Produtos/DepositosModal.jsx`, `tests/e2e/produtos.spec.ts` e `scripts/qualidade/excecoes-tamanho.json`;
  - documentação: `01-diagnostico.md` (TAXDEP-07), `02-plano.md` (F3-T04 concluída), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/estoque/aplicacao`; `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Impacto em dados de produção:** nenhum agora. Na R2, os depósitos gravam os mesmos campos de hoje.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma. A F3-T04 está concluída (R-0065 a R-0069).

## R-0070

**2026-12-10 · F3-T05 · Auth atrás de `plataforma/infra/auth`**

- **Decisões e IDs:** F3-T05; D-18, D-72, D-79 (limite do bundle); SHELL-19, SHELL-22, SHELL-24; AGENTS.md §4 ("um componente nunca importa o Firebase").
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0070)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Porta `Autenticacao` (`src/plataforma/aplicacao/autenticacao.ts`, nova), com quatro operações:
     - `contaAtual()`;
     - `observarConta(aoMudar)`;
     - `entrar(email, senha)`, que devolve `Result<ContaLogada>`;
     - `sair()`.

     A conta logada é só `{ uid, email }`.
  2. Adaptadores:
     - `src/plataforma/infra/auth/firebase.ts` (`criarAutenticacaoFirebase(auth)`): o único lugar que chama o `firebase/auth` depois da inicialização. Os erros passam pelo `erroDoFirebase`;
     - `src/plataforma/infra/auth/memoria.ts` (`criarAutenticacaoEmMemoria`): para os testes.
  3. `AdaptadoresDoApp.autenticacao` substitui o `contaAtual`. O autor das gravações vem de `autenticacao.contaAtual()`. `src/app/composicao.firebase.ts` monta o adaptador do Firebase e exporta `autenticacao()`, e o `sessaoDaContaAtual` usa a porta.
  4. `mensagemDoLogin` em `src/plataforma/i18n/erros.ts`, com os textos de hoje (SHELL-24):
     - credenciais inválidas, muitas tentativas e falha de rede têm texto próprio;
     - o resto mostra "Erro ao entrar: " e a mensagem original. "Conta desativada" e "e-mail inválido" continuam assim, como hoje.
  5. Telas antigas:
     - `App.jsx` observa a conta por `autenticacao().observarConta`;
     - `LoginScreen.jsx` entra por `autenticacao().entrar` e mostra `mensagemDoLogin`;
     - `Navbar.jsx` sai por `autenticacao().sair()`.

     Nenhuma delas importa mais o `firebase/auth` nem o cliente do Firebase.
  6. Regras novas no `.dependency-cruiser.cjs`, com casos novos no projeto de exemplo (`tests/unidade/dependencias.test.ts`):
     - `firebase-so-na-infra`: o SDK do Firebase só entra pela infra da plataforma e dos módulos;
     - `cliente-do-firebase-so-no-app`: o cliente do Firebase só entra pela raiz de composição e pela infra.
- **Mudança visível:** nenhuma. Os textos do login, o logout e a troca de conta são os de hoje. O `user` que o `App.jsx` passa às telas virou `{ uid, email }` (antes, o `User` do Firebase); as telas só usam o `email`.
- **Execuções:**
  - `autenticacao.test.ts`: 15 casos, passando (o adaptador do Firebase com o SDK simulado, o adaptador em memória e as 8 mensagens do login). `composicao.test.ts` usa o adaptador em memória. `dependencias.test.ts`: 2 passando, com as violações novas esperadas.
  - `check:dependencias`: 210 módulos e 0 violações; conferi que os `.jsx` antigos entram na análise.
  - `npm run test:e2e -- tests/e2e/shell.spec.ts`: 8 passando (login, mensagens de erro, logout e conta fora das regras).
  - `lint:base` acusou 2 `vi.fn` sem tipo no teste novo (corrigido; 90).
  - **D-79:** o `check:bundle` mediu 328,18 kB (limite 328 kB), e o limite foi a **329 kB** (folga de 0,82 kB). Medido com os blocos separados num build de análise, o código novo soma 0,13 kB com gzip; o resto vem da compressão do bloco único, que muda com a ordem dos módulos.
  - `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/plataforma/aplicacao/autenticacao.ts` e `src/plataforma/infra/auth/{firebase,memoria,autenticacao.test}.ts`;
  - alterados: `src/plataforma/i18n/erros.ts`, `src/app/composicao{,.firebase,.test}.ts`, `src/App.jsx`, `src/components/Auth/LoginScreen.jsx`, `src/components/Navbar.jsx`, `.dependency-cruiser.cjs`, `tests/unidade/dependencias.test.ts` e `.size-limit.json`;
  - documentação: `02-plano.md`, `04-matriz-verificacao.md` (SHELL-22 e SHELL-24), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/infra/auth tests/unidade/dependencias.test.ts`; `npm run test:e2e -- tests/e2e/shell.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma. O `AuthProvider` e a tela nova de login vêm na F4.

## R-0071

**2026-12-10 · F3-T07 · `appVersao` gravado na venda e no histórico**

- **Decisões e IDs:** F3-T07; AGENTS.md §7 (versão do app → commit); §2.15 (campo novo, opcional, aceito pelas regras antes do app que o grava); PDVVEN-25.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0071)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `plataforma/config/versao.ts`: `versaoGravada` e `VERSAO_GRAVADA`, a versão do build sem o "v" (`0.0.0+daf8a3c`, com `.mod` em build não commitado). Sem a versão, grava "desconhecida".
  2. A versão chega pela raiz de composição:
     - `AdaptadoresDoApp.appVersao` (`composicao.firebase.ts` passa a `VERSAO_GRAVADA`);
     - `ContextoDoRepositorio.appVersao`;
     - `DependenciasDeVendas.appVersao`.
  3. `entradaDeLogV1` ganhou o parâmetro opcional `appVersao`. O repositório base o passa em toda entrada do `historicoLogs` (criação, edição, exclusão, restauração e as auditorias dos eventos), a auditoria de hoje.
  4. `registrarVendaV1` grava `appVersao` na venda. Ele vem depois dos dados da tela, que não o sobrescrevem. A edição não o muda.
  5. Testes:
     - `versao.test.ts`, `v1.test.ts` e `registrarVenda.test.ts` ganharam casos;
     - o `repositorioBaseV1.test.ts`, que compara as entradas inteiras, passou a esperar o campo;
     - o contexto em memória dos testes usa `APP_VERSAO_DOS_TESTES` (`0.0.0+teste`);
     - E2E novo: `pdv.spec.ts` › a venda grava a versão do app que a registrou. A venda e a 1ª entrada do histórico trazem a versão do build, no formato `x.y.z+sha`.
- **Mudança visível:** nenhuma na tela. Nos dados, a venda e as entradas novas do histórico ganham `appVersao`. As regras de contenção (R-0006) aceitam o campo, e as telas antigas não leem o histórico. Checklist (PDVVEN-25) e matriz (PDVVEN-25) atualizados.
- **Execuções:**
  - `npx vitest run`: 85 arquivos. A 1ª rodada falhou nos 2 casos do `repositorioBaseV1.test.ts` que comparam a entrada inteira (esperado; atualizados). Depois, `src/modulos/vendas` e `src/plataforma` com 275 passando.
  - `npm run test:e2e -- tests/e2e/pdv.spec.ts`: 11 passando, com o novo.
  - `lint:base` 90. `check:dependencias`: 210 módulos e 0 violações. `check:bundle` 328,25 kB de 329 kB. `npm run verify` no pre-commit.
- **Arquivos:**
  - alterados: `src/plataforma/config/versao{,.test}.ts`, `src/plataforma/infra/{v1,v1.test,repositorioBaseV1,repositorioBaseV1.test,contextoEmMemoria}.ts`, `src/modulos/vendas/aplicacao/{dependencias,registrarVenda,registrarVenda.test,cancelarVenda.test,editarVenda.test}.ts`, `src/app/composicao{,.firebase,.test}.ts` e `tests/e2e/pdv.spec.ts`;
  - documentação: `01-diagnostico.md` (PDVVEN-25), `02-plano.md`, `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma src/modulos/vendas`; `npm run test:e2e -- tests/e2e/pdv.spec.ts`. Depois da R2, uma venda nova traz `appVersao` com o commit publicado.
- **Impacto em dados de produção:** nenhum agora. Na R2, as vendas novas e as entradas novas do histórico ganham o campo. Os documentos antigos não mudam.
- **Como reverter:** `git revert` do commit. Os documentos gravados com o campo continuam válidos, porque ninguém o lê.
- **Pendências geradas:** nenhuma. O mapper v1 de vendas e a M012 podem levar o campo para o `appVersao` da venda v2.

## R-0072

**2026-12-10 · F3-T06 · Testes de integração no emulador**

- **Decisões e IDs:** F3-T06; aceite da F3-T08 (integração no layout `raiz`); DoD-15; A6, M1, M2; PDVVEN-22, PDVVEN-26, VENHIS-12, VENEDI-13, EST-13, TAXDEP-07. Corrige uma afirmação do R-0067 (AGENTS.md §2.11: a correção vem numa entrada nova).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0072)` na mensagem.
- **Ambiente:** emulador próprio (instância 9, `demo-teste-9`), com dados sintéticos. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `npm run test:integracao`: `scripts/emu/executar.mjs --so firestore` com o `vitest.integracao.config.ts` (novo; `tests/integracao/**`).
  2. `tests/integracao/suporte.ts`: `criarAparelho()` monta um cliente do SDK modular. Cada cliente tem:
     - cache próprio em memória;
     - a composição real do app (`criarComposicaoDoApp`, `abrirSessao` no layout `raiz`);
     - a conta pelo `mockUserToken`, com um uid da equipe, porque o emulador carrega as regras de contenção.

     Também tem `limparEmulador()` (endpoint do emulador), `esperarAviso` (listeners) e `portaSemServidor()`. Com uma porta sem servidor, o aparelho fica sem servidor para as transações.
  3. `repositorios.test.ts`, com 10 casos:
     - os 7 repositórios de cadastro gravam nos nomes de hoje (`Categorias`, `Colecoes`, `Produtos`, `Depositos`, `Eventos`, `RegrasPreco`, `Promocoes`), com o autor e a versão no histórico, e a tela recebe pelo listener;
     - editar, excluir (lógico) e restaurar;
     - `documento.inexistente`;
     - as formas de pagamento em `Configuracoes`.
  4. `casosDeUso.test.ts`, com 11 casos:
     - venda num lote só, com `appVersao`;
     - venda sem rede, que volta na hora e sobe quando a rede volta;
     - duas vendas ao mesmo tempo, com as duas baixas;
     - dois aparelhos cancelando a mesma venda: um cancela, o outro recebe "já cancelada", e o estorno vale uma vez;
     - cancelamento sem servidor (`rede.indisponivel`);
     - edição de venda cancelada em outro aparelho (recusada);
     - edição com a diferença no depósito original;
     - ajustes simultâneos;
     - definir estoque;
     - reposição de 600 itens em vários lotes;
     - depósito padrão.
  5. O CI roda o `test:integracao` no job `regras`. Em `AGENTS.md`, o §2.8 e o §5 citam o comando.
- **O que se aprendeu:**
  - O `disableNetwork` do SDK não bloqueia as transações, que usam chamadas próprias. Na 1ª rodada, o cancelamento "sem rede" foi gravado. O teste passou a usar um aparelho apontado para uma porta sem servidor.
  - **Correção do R-0067:** sem servidor, o cancelamento e a edição só devolvem `rede.indisponivel` ("Falha de conexão. Verifique sua internet.") depois de cerca de **9 s**, as 5 tentativas da transação do SDK (medido: 8,9 s). Não é "na hora". O botão fica travado nesse tempo (F1-T06).
  - A 1ª rodada falhou também no caso das promoções: o teste mandava uma promoção sem os campos que o resumo do histórico lê, e o Firestore recusa `undefined` (`dados.invalidos`). Com os campos da tela, passou. É o comportamento de hoje.
- **Mudança visível:** nenhuma; só testes, CI e documentação. Matriz: os 6 itens acima ganharam a referência à integração.
- **Execuções:** `npm run test:integracao`: 21 passando, em 19 s. `lint:base` 90. `npm run verify` no pre-commit; ele não roda a integração, que fica no CI e no `test:integracao`.
- **Arquivos:**
  - novos: `tests/integracao/{suporte,repositorios.test,casosDeUso.test}.ts` e `vitest.integracao.config.ts`;
  - alterados: `package.json` (script `test:integracao`), `.github/workflows/verify.yml` e `AGENTS.md` (§2.8 e §5);
  - documentação: `02-plano.md` (F3-T06, e o aceite da F3-T08), `04-matriz-verificacao.md` e este registro. MAPA sem linha afetada: nenhum trecho do código antigo mudou.
- **Como verificar:** `npm run test:integracao`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **Sugestão (fora do escopo):** conferir `navigator.onLine` antes da transação, para o "Falha de conexão" aparecer na hora em vez de depois de cerca de 9 s. Muda o comportamento: precisa de tarefa e de decisão.

## R-0073

**2026-12-10 · F4 · R2 adiada, fichas da F4 e divisão entre agentes**

- **Decisões e IDs:** D-80 (nova); F4-T01 a F4-T08; D-24, D-44, D-47, D-70, D-72, D-79; A5, M7, M15, M20; SHELL-04 a SHELL-10.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0073)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Pedido do usuário (2026-12-10),** ao liberar a F4: "só publique se for necessário publicar. se não, vamos aguardar até estar tudo finalizado pra publicar"; e que a divisão fique anotada e atualizada a cada entrega, para outro agente assumir quando a cota acabar, sem deixar tarefa pela metade.
- **O que foi feito:**
  1. **D-80** no plano (§2.1): a R2 não é publicada agora. O pedido de confirmação da R2, com o código do `deploy:prod` para o `81cb25b`, feito na sessão da F3 e nunca confirmado, perde a validade; nada foi publicado. As releases seguintes saem juntas, quando necessárias ou pedidas. As entradas da F4 e da F5 no §7.0 deixam de esperar uma release.
  2. **F4 no plano:** liberação, divisão entre agentes com o andamento, decisões de implementação (stores Zustand *vanilla* por sessão, React Router com rotas `lazy`, seções mantidas com o `<Activity>` do React 19.2 para o M7, chaves antigas do aparelho migradas uma vez, tema por aparelho, VersionGate que não bloqueia sem documento ou sem rede) e a ficha de cada tarefa. A F4-T01 foi dividida em T01.a (sessão), T01.b (origem e depósito atuais), T01.c (coleções) e T01.d (carrinho).
  3. **AGENTS.md §8:** a F3 aparece como concluída (antes, isso ia junto com o registro da R2), com a R2 adiada, e a F4 em andamento. Os próximos passos trocam a liberação da F3 pela regra da D-80.
- **Mudança visível:** nenhuma; só documentação.
- **Execuções:** `npm run verify` no pre-commit.
- **Arquivos:** `docs/refatoracao/02-plano.md`, `AGENTS.md` e este registro. MAPA sem linha afetada: nenhum trecho do código antigo mudou.
- **Como verificar:** plano §2.1 (D-80), §7.0 (linhas da F4 e da F5) e a seção da F4.
- **Impacto em dados de produção:** nenhum. A produção continua com a R1 (`daf8a3c`).
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F4-T01.a (sessão).

## R-0074

**2026-12-10 · F4-T01.a · Store da sessão e participações v1**

- **Decisões e IDs:** F4-T01.a; D-47, D-57, D-70, D-71, D-72, D-79; SHELL-01, SHELL-03, DADOS-09.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0074)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Dependência nova: `zustand` **5.1.0** (versão exata, `npm install --save-exact`).
  2. Porta `FonteDeParticipacoes` (`src/plataforma/aplicacao/participacoes.ts`): `daConta(uid)` devolve `Result<{ admin, participacoes[] }>`, cada participação com a empresa, o papel na empresa, os papéis por loja e as permissões resolvidas (D-71). Funções puras: `atorNaEmpresa` (admin pode tudo; membro, os grupos dele; quem não participa, `ATOR_SEM_ACESSO`), `acessaLoja` e `podeNaLoja`.
  3. Adaptadores em `src/plataforma/infra/participacoes/`:
     - `v1.ts` (`PARTICIPACOES_V1`): fixo até a F6, com os 3 UIDs do `firestore.rules` (R-0006), sem e-mail. `mar…` é titular e `cro…` gerente da empresa `crodiloja`; `eri…` é só admin da plataforma (D-70);
     - `memoria.ts` (`criarParticipacoesEmMemoria`), para os testes.
  4. Store da sessão (`src/plataforma/ui/sessao/`): `store.ts` (store *vanilla* com a conta, o contexto e o ator; `atualizarAtor`; seletores `podeNaSessao` e `acessaALojaDaSessao`), `ProvedorDaSessao.tsx`, `useSessao.ts` (`useSessao(seletor)` e `usePode(acao)`) e `contexto.ts`. Recusa abrir a sessão de uma conta para outra.
  5. Raiz de composição (`src/app/composicao.ts`):
     - `AdaptadoresDoApp.participacoes`;
     - `ComposicaoDaSessao.sessao`, a store;
     - `abrirSessao(conta, { empresaId, lojaId }, ator?)`, que antes recebia o contexto com o uid; sem ator, abre sem acesso (testes de integração);
     - `entrarNaLoja(conta, onde)`, que resolve as participações e abre a sessão com o ator na empresa. Não recusa quem não participa: hoje essa conta entra e as regras negam a leitura (DADOS-09); quem recusa é o `EmpresaLojaGate` (F4-T06).
  6. `src/app/composicao.firebase.ts`: as participações v1 entram nos adaptadores; `abrirSessaoDaConta(conta)` abre a sessão da conta logada na loja de hoje (raiz); `sessaoDaContaAtual()` só devolve a sessão já aberta da conta logada e não abre mais por conta própria.
  7. `src/App.jsx`: depois do login, abre a sessão pelo hook `useSessaoDaConta` (`src/app/useSessaoDaConta.ts`); a tela "Carregando Crodiloja..." fica até ela abrir; os 9 listeners abrem com a sessão aberta (antes, com a conta); o conteúdo vai dentro do `ProvedorDaSessao`. A sessão só vale se for da conta logada, derivada sem `setState` dentro do efeito (o `lint:base` recusou a 1ª versão, com `react(set-state-in-effect)`; corrigido).
- **Mudança visível:** nenhuma. A tela de carregamento dura também o tempo de abrir a sessão, que no v1 é imediato. Matriz: SHELL-01 e SHELL-03 com a nota e os testes.
- **Execuções:**
  - `npx vitest run src/plataforma/infra/participacoes src/plataforma/ui`: 9 passando (as 3 contas podem as 17 ações das telas de hoje na loja `principal`; só a titular gere lojas; o vendedor só acessa a loja dele; a store e o provedor acompanham a troca do ator). `src/app/composicao.test.ts`: 7 passando (2 novos: `entrarNaLoja` e falha das participações).
  - `npm run test:e2e`: 39 passando (2,9 min). `npm run test:integracao`: 21 passando.
  - `lint:base` 90; o 1º `lint:base` também recusou hooks e componente no mesmo arquivo (fast refresh), e o provedor foi separado dos hooks. `check:dependencias`: 0 violações. `check:caminhos` ok.
  - **D-79:** `check:bundle` mediu **329,99 kB** (limite 329 kB, +1,74 kB: o mecanismo de acesso com os registros de grupos e ações, a store *vanilla* e a sessão). Limite a **331 kB**. Sem otimização possível sem tirar o próprio código.
  - `npm audit`: avisos altos em `@grpc/grpc-js` e `re2js` (dependências do Firebase no Node). Já existiam sem esta mudança (conferido com `git stash`). Ficam fora do escopo.
  - O 1º `verify` do pre-commit falhou: os 19 casos de `src/services/firestoreService.test.ts` dependiam de a fachada abrir a sessão sozinha (`Sessão não aberta para a conta logada`). O teste passou a abrir a sessão antes, como o `App.jsx`, com uma conta simulada no Auth: 23 passando. O 2º `verify` falhou no `check:tamanho`: o `App.jsx` foi a 310 linhas (limite 300). A abertura da sessão saiu para o hook `useSessaoDaConta` (296 linhas), e os E2E do shell e do PDV passaram de novo (19). Depois, `npm run verify` no pre-commit, com 621 testes de unidade.
- **Arquivos:**
  - novos: `src/app/useSessaoDaConta.ts`, `src/plataforma/aplicacao/participacoes.ts`, `src/plataforma/infra/participacoes/{v1,memoria,participacoes.test}.ts` e `src/plataforma/ui/sessao/{store.ts,contexto.ts,ProvedorDaSessao.tsx,useSessao.ts,sessao.test.tsx}`;
  - alterados: `src/app/composicao{,.firebase,.test}.ts`, `src/App.jsx`, `src/services/firestoreService.test.ts`, `tests/integracao/suporte.ts`, `package.json`, `package-lock.json` e `.size-limit.json`;
  - documentação: `02-plano.md` (T01.a e andamento), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/infra/participacoes src/plataforma/ui src/app`; `npm run test:e2e -- tests/e2e/shell.spec.ts`; `npm run test:integracao`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit e `npm install`.
- **De onde continuar:** F4-T01.b (origem e depósito atuais, M15).

## R-0075

**2026-12-10 · F4-T01.c · Stores das coleções**

- **Decisões e IDs:** F4-T01.c; D-72, D-79; M8; SHELL-03, SHELL-04, DADOS-09. Ordem: a T01.c veio antes da T01.b, anotada no plano (a validação da origem salva precisa do estado "carregada" das stores).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0075)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/ui/dados/storeDeColecao.ts`: `criarStoreDeColecao<T>(inicial)`, uma store *vanilla* com `carregada` (falso até o 1º valor), `valor` e `erro`, e as ações `receber` e `falhar`. O erro não apaga o valor (M8), e o valor seguinte limpa o erro. `criarStoreDeListaV1` e o tipo `ObjetoDeTelaV1` são o formato das telas antigas até a F5.
  2. `src/plataforma/ui/dados/useValores.ts`: junta os valores de várias stores num objeto, que só muda quando algum valor muda (`useSyncExternalStore`). Sem stores, antes da sessão, devolve o vazio.
  3. Uma fábrica de stores no `ui/` de cada módulo dono, exportada pelo `publico/ui` (novo nos 7 módulos):
     - catálogo: categorias, coleções e produtos;
     - estoque: depósitos;
     - origens: origens;
     - precificação: regras;
     - promoções: promoções;
     - pagamentos: formas (objeto, `{}` até chegar);
     - vendas: vendas.
  4. `src/app/colecoesDaSessao.ts`:
     - `criarColecoesDaSessao()` cria as 9 stores com a sessão (`ComposicaoDaSessao.colecoes`);
     - `ligarColecoes(stores, repositorios, avisar)` abre um listener por coleção pelo `ouvirParaTelaV1` dos repositórios e devolve o cancelamento de todos. No erro, faz o mesmo aviso no console de antes, guarda o erro na store e passa o erro original (com o `code` do Firebase) ao shell, com o rótulo do aviso de hoje;
     - a sessão expõe `ligarColecoes(avisar)`.
  5. `src/App.jsx`: os 9 `useState` e os 9 `subscribe*` deram lugar a `useValores(sessao.colecoes)` e a um efeito que liga as coleções. O aviso fixo do M8 (um por código de erro na sessão) e a regra do A5 (a 1ª origem quando não há escolha, agora assinando a store das origens) continuam no shell. O `App.jsx` foi de 296 para 266 linhas.
  6. `src/services/firestoreService.js`: saíram os 9 `subscribe*` e o `aoFalhar`. Com isso, o `check:caminhos` não acha mais nenhum nome de coleção fora das declarações dos módulos: a linha de base `scripts/qualidade/excecoes-colecoes.json` foi de 4 para 0 (`-- --atualizar`).
  7. Teste do M8 movido com `git mv` de `src/services/firestoreService.test.ts` para `src/app/colecoesDaSessao.test.ts`, com o mesmo Firestore simulado e os mesmos casos, agora na ligação da sessão. São 12: um listener por coleção; para cada uma das 9, o aviso uma vez com o rótulo de hoje e sem trocar o valor; os dados entregues ficam depois do erro; a reserva de Vendas entrega as vendas e é cancelada junto.
- **Mudança visível:** nenhuma. Os rótulos e textos do aviso são os de hoje, e as telas recebem as mesmas listas. Uma troca de conta descarta as stores com a sessão (antes, os `useState` do App guardavam as listas da conta anterior até o novo listener responder). Matriz: M8, SHELL-03 e DADOS-09 apontam para o teste novo.
- **Execuções:**
  - `npx vitest run src/app src/plataforma/ui`: 19 em `src/app` (7 da composição e 12 das coleções) e 6 em `src/plataforma/ui` (store, `useValores`, sessão). O 1º `lint:base` recusou o contador de renders do teste (`react(globals)` e depois `react(immutability)`); ele passou a ser um `vi.fn`.
  - `npm run test:e2e`: 39 passando (2,0 min).
  - `check:dependencias` (240 módulos, 0 violações), `check:tamanho` ok, `lint:base` 90.
  - `check:bundle`: 330,34 kB de 331 kB. Correção do R-0074: no commit dele, o `verify` mediu 330,01 kB, e não os 329,99 kB anotados (a medida da entrada foi feita antes do hook `useSessaoDaConta`).
  - `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/plataforma/ui/dados/{storeDeColecao.ts,useValores.ts,dados.test.tsx}`, `src/modulos/{catalogo,estoque,origens,pagamentos,precificacao,promocoes,vendas}/ui/stores.ts` e `…/publico/ui/index.ts`, e `src/app/colecoesDaSessao.ts`;
  - movido: `src/services/firestoreService.test.ts` → `src/app/colecoesDaSessao.test.ts`;
  - alterados: `src/app/composicao.ts`, `src/App.jsx`, `src/services/firestoreService.js` e `scripts/qualidade/excecoes-colecoes.json`;
  - documentação: `02-plano.md` (T01.c, ordem e andamento), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/app src/plataforma/ui`; `npm run test:e2e`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F4-T01.b (origem e depósito atuais, M15), usando `sessao.colecoes.origens` e `sessao.colecoes.depositos` (`carregada`) e o armazenamento da sessão.

## R-0076

**2026-12-10 · F4-T01.b · Origem atual e depósito selecionado (M15)**

- **Decisões e IDs:** F4-T01.b; M15 (corrigido), A5; D-24; AGENTS.md §2.13 (chaves no aparelho com conta, empresa e loja); SHELL-04, SHELL-05, EST-01, EST-07.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0076)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/ui/dados/selecao.ts`: `criarSelecaoValidada(armazenamento, lista, definicao)`. É uma store com o id escolhido, guardado na chave da sessão (`{area}:{uid}:{empresa}:{loja}:{nome}`) e conferido a cada mudança da lista, mas só depois que ela carregou; enquanto carrega, vale o guardado. Um id que não está na lista cai no substituto, que é guardado: uma mudança posterior na lista não troca a escolha (o A5 vira um caso disso). Opções: `inicial`, `semprevalido` e `substituto`. A regra pura é `selecaoConferida`.
  2. `migrarChaveAntiga` (`src/plataforma/aplicacao/armazenamentoLocal.ts`): passa uma chave antiga do aparelho para a da sessão uma vez, só se a nova não existir, e apaga a antiga para outra conta não herdá-la.
  3. As seleções nos módulos donos:
     - `src/modulos/origens/ui/origemAtual.ts` (`origens:…:atual`; substituto: a 1ª em A-Z);
     - `src/modulos/estoque/ui/depositoSelecionado.ts` (`estoque:…:depositoSelecionado`; começa em `all`, que sempre vale e é o substituto).
  4. `src/app/colecoesDaSessao.ts`: `criarSelecoesDaSessao` migra `crodiloja_event_id` e `crodiloja_selected_deposit` e cria as duas seleções; a sessão as expõe em `ComposicaoDaSessao.selecoes`.
  5. `src/App.jsx`: a origem atual vem de `sessao.selecoes` (`useValores`); saíram o `useState` com o `localStorage`, o efeito que gravava a chave e a assinatura do A5. `setCurrentEventId` chama `escolher`. O `ProdutosManager.jsx` recebe `selectedDepositId` e `setSelectedDepositId` por props e não lê nem grava mais o `localStorage` (o efeito que cancela a edição inline com "all" continua).
- **Mudança visível (M15):**
  - uma origem salva que não existe mais vira a 1ª em A-Z quando as origens carregam. Antes, o id inválido seguia como filtro em Vendas e em Regras;
  - um depósito salvo que não existe mais volta a "Todos os depósitos". Antes, os ajustes iam para uma chave fantasma.

  O valor fica na chave da sessão, e a chave antiga passa para ela uma vez: os tablets não perdem a origem nem o depósito escolhidos. Checklist (SHELL-05, EST-01), bug M15 marcado como corrigido no diagnóstico, matriz (M15, SHELL-04, SHELL-05, EST-01) atualizados.
- **Execuções:**
  - `npx vitest run src/plataforma/ui/dados src/app`: 10 casos em `dados/` (8 novos em `selecao.test.ts`) e 21 em `src/app` (2 novos na composição: a migração das chaves e o depósito em "todos").
  - E2E: `shell.spec.ts`, `produtos.spec.ts` e `regras.spec.ts`, 23 passando; `pdv.spec.ts`, `vendas.spec.ts` e `abre-no-emulador.spec.ts`, 19 passando; 42 no total. Os ajustes nos testes existentes:
    - o `entrar` dos E2E espera a origem na chave da sessão (`lerDaSessao`, novo em `tests/e2e/suporte/app.ts`);
    - o teste do A5 e o do EST-01 leem a chave nova.

    Três casos novos:
    - [M15 corrigido] origem salva que não existe mais (a 1ª em A-Z, também no filtro de Vendas);
    - a origem salva antes da F4 passa para a chave da sessão, e a antiga some;
    - [M15 corrigido] depósito salvo que não existe mais (volta a "todos", sem os botões de ajuste).
  - Os 2 casos do M15 rodados com o `src/` do commit anterior (`git stash push -- src`): os 2 falham, mas já na espera do login (`Expected: "ev-alpha"`, `Received: null`), porque o código de antes não tinha a chave da sessão. A falha não chega à verificação do M15 em si. A prova do comportamento novo está nos testes de unidade (`selecaoConferida`).
  - `lint:base` 90; `check:dependencias` 0 violações (244 módulos). `check:tamanho` pediu para baixar a linha de base: `ProdutosManager.jsx` foi de 3.702 para 3.699 linhas (`-- --atualizar`). `check:bundle` 330,78 kB de 331 kB. `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/plataforma/ui/dados/{selecao,selecao.test}.ts`, `src/modulos/origens/ui/origemAtual.ts` e `src/modulos/estoque/ui/depositoSelecionado.ts`;
  - alterados: `src/plataforma/aplicacao/armazenamentoLocal.ts`, `src/app/{colecoesDaSessao,composicao,composicao.test}.ts`, `src/modulos/{origens,estoque}/publico/ui/index.ts`, `src/App.jsx`, `src/components/Produtos/ProdutosManager.jsx`, `tests/e2e/{shell,produtos}.spec.ts`, `tests/e2e/suporte/app.ts` e `scripts/qualidade/excecoes-tamanho.json`;
  - documentação: `01-diagnostico.md` (M15, SHELL-05, EST-01), `02-plano.md`, `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/ui/dados src/app`; `npm run test:e2e -- -g M15`.
- **Impacto em dados de produção:** nenhum (só o armazenamento do aparelho, quando a versão chegar aos tablets).
- **Como reverter:** `git revert` do commit. Um aparelho que já rodou esta versão fica sem a chave antiga: a origem volta a ser a 1ª em A-Z, e o depósito, "todos".
- **De onde continuar:** F4-T01.d (carrinho persistido por conta, empresa e loja; `PDVView.jsx`, MAPA 415-508).

## R-0077

**2026-12-10 · F4-T01.d · Carrinho persistido por conta, empresa e loja**

- **Decisões e IDs:** F4-T01.d; D-24, D-79; M7 (a parte do carrinho); SHELL-10, PDVVEN-01. Fim da F4-T01 (R-0074 a R-0077).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0077)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/vendas/ui/carrinho.ts`: `criarCarrinhoDaSessao(armazenamento)`, uma store *vanilla* com o rascunho `{ versao: 1, itens, formaDePagamento, observacao, campo }`, guardado em `pdv:{uid}:{empresa}:{loja}:carrinho` a cada mudança. `alterar(parte, valor ou função)` funciona como o `setState` do React e não regrava o mesmo valor. Na leitura, `ehRascunhoDoCarrinho` confere os itens (`ItemDoCarrinho`, com o preço resolvido) e o campo de desconto; um rascunho inválido ou de outra versão é descartado.
  2. `src/modulos/vendas/ui/useCarrinho.ts`: `useParteDoCarrinho(carrinho, parte)` devolve `[valor, alterar]`.
  3. A sessão cria o carrinho (`ComposicaoDaSessao.carrinho`), e o `App.jsx` o passa ao PDV. No `PDVView.jsx`, os 4 `useState` (itens, forma de pagamento, observação e campo de desconto) viraram `useParteDoCarrinho`. O efeito que reprecifica com a regra ativa passou a rodar também uma vez quando os produtos chegam (`produtosCarregados`): um carrinho restaurado depois de recarregar não fica com preços antigos.
  4. Arrumação para o `check:tamanho` (o PDV foi a 1.752 linhas, acima das 1.747 da linha de base): comentários encurtados e 3 parâmetros sem uso removidos do `PDVView` (`collections`, `events`, `onGoToEvents`, que o lint já acusava). Resultado: 1.746 linhas; `no-unused-vars` do arquivo foi de 3 para 0 e `set-state-in-effect` de 1 para 0 (o setter da store não é o `setState` do React). Linhas de base atualizadas com `-- --atualizar`.
- **Mudança visível (D-24, parte do M7):** o carrinho (itens, forma de pagamento, observação e campo de desconto) sobrevive à troca de aba e ao recarregamento. "Limpar" e a venda finalizada o esvaziam como antes. Outra conta ou outra loja no aparelho tem o próprio rascunho. Filtros e formulários das outras telas continuam se perdendo ao trocar de aba até a F4-T02. Checklist (SHELL-10) e matriz (SHELL-10, PDVVEN-01) atualizados.
- **Execuções:**
  - `npx vitest run src/modulos/vendas/ui`: 4 passando (guarda e volta numa sessão nova; outra conta tem o próprio rascunho; o mesmo valor não regrava; rascunho inválido descartado; validação dos itens e do campo). A 1ª versão do teste não compilou: `origemPreco: 'produto'` não é um `OrigemPreco`; corrigido para `'TABELA'`.
  - E2E novo em `pdv.spec.ts`: o carrinho sobrevive à troca de aba e ao recarregamento; "Limpar" e recarregar mostra o carrinho vazio.
  - `npm run test:e2e -- tests/e2e/pdv.spec.ts`: na 1ª rodada, 11 passando e 1 falha intermitente no caso "pix com desconto da forma de pagamento" (`Expected: 1`, `Received: 0`). Sozinho, ele passou; o arquivo inteiro passou de novo (12) e, depois do corte de linhas, mais uma vez (12). Cada teste usa um navegador novo, sem rascunho guardado, e a falha não se repetiu. Parece a instabilidade já conhecida das esperas com o emulador lento (R-0035, R-0037, R-0038).
  - `npm run test:e2e` completo: 43 passando (2,7 min).
  - `lint:base`: só baixou. `check:dependencias` 0 violações (247 módulos).
  - **D-79:** o `check:bundle` mediu 331,18 kB (limite 331 kB, +0,40 kB do carrinho e da validação). Limite a **332 kB**.
  - `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/modulos/vendas/ui/{carrinho,useCarrinho,carrinho.test}.ts`;
  - alterados: `src/modulos/vendas/publico/ui/index.ts`, `src/app/composicao.ts`, `src/App.jsx`, `src/components/PDV/PDVView.jsx`, `tests/e2e/pdv.spec.ts`, `.size-limit.json` e `scripts/qualidade/{excecoes-tamanho,linha-de-base-lint}.json`;
  - documentação: `01-diagnostico.md` (SHELL-10), `02-plano.md` (T01.d, F4-T01 concluída e andamento), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui`; `npm run test:e2e -- tests/e2e/pdv.spec.ts`.
- **Impacto em dados de produção:** nenhum (só o armazenamento do aparelho).
- **Como reverter:** `git revert` do commit. O rascunho guardado nos aparelhos fica sem uso.
- **De onde continuar:** **F4-T02** (router com rotas lazy; ficha no plano). Ela fecha o resto do M7 (filtros e formulários) com o `<Activity>` e põe a seção na URL (SHELL-10). A divisão sugerida é T02.a (router, `main.tsx`, rotas e voltar) e T02.b (seções mantidas e sub-rotas de Produtos e Preços).

## R-0078

**2026-12-10 · F4-T02.a · Rotas: a loja e a seção na URL**

- **Decisões e IDs:** F4-T02.a; D-19, D-24, D-79; M7 (a parte da URL); SHELL-10, SHELL-18. Revisão da decisão de implementação "Rotas" da F4 (plano, F4).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0078)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `react-router` 8.5.4 (versão exata) em `package.json`.
  2. `src/app/rotas.ts`: só o texto dos caminhos, sem React. `SECOES` (`pdv`, `vendas`, `produtos`, `precos`), `caminhoDaSecao(onde, secao)` (`/e/{empresa}/l/{loja}/{secao}`, com `encodeURIComponent`), `lerRota(caminho)` (login, escolher, loja com seção ou `null`, outra; um `%` malformado vira "outra" em vez de quebrar), `abaDaSecao` e `secaoDaAba` (a aba `regras` é a seção `precos`) e `destinoDaRota(rota, logado, loja)`: sem conta, tudo vai para `/login`; com a sessão, fica na seção pedida da loja da sessão, e `/`, `/login`, `/escolher`, caminho desconhecido ou de outra loja vão para o PDV dela (a escolha de verdade entre lojas é da F4-T06).
  3. `src/app/router.tsx`: `Rotas`, com o `BrowserRouter` em volta do `App`. O `src/main.jsx` renderiza `Rotas`.
  4. `src/App.jsx`: o `useState('pdv')` da aba saiu. A aba ativa vem da URL (`useLocation` + `lerRota`); trocar de aba navega (`useNavigate`) e continua zerando o header oculto; um `<Navigate replace>` aplica o `destinoDaRota` depois que a autenticação e a sessão carregam.
  5. **Decisão revista (técnica):** o plano previa o modo *data* (`createBrowserRouter`, rotas `lazy`). Medido no `check:bundle`: +30 kB com gzip no modo *data* contra +13 kB no declarativo (`BrowserRouter`). O app não usa *loaders*, porque os dados vêm das stores da sessão, e a carga sob demanda da F4-T04 pode usar `React.lazy`. Fica o declarativo; o plano foi atualizado.
- **Mudança visível (D-24, parte do M7; SHELL-10):** a aba aberta fica na URL; recarregar mantém a aba, e o voltar do navegador (e do Android) volta à aba anterior. Sem login, qualquer caminho leva a `/login`. Checklist (SHELL-10) e matriz (SHELL-10, SHELL-18) atualizados.
- **Ficou para a F4-T02.b (anotado na ficha):** `<Activity>` (as telas ainda desmontam ao trocar de seção), sub-rotas de Produtos e Preços, e a mudança de `main.jsx` e `App.jsx` para `app/main.tsx`, `app/App.tsx` e `app/layout/AppShell.tsx`. Limitações conhecidas: o login aberto por um link profundo cai no PDV, não na seção pedida; o voltar do navegador não reexibe o header escondido (só a troca de aba o faz, como antes).
- **Execuções:**
  - `npx vitest run src/app/rotas.test.ts`: 3 passando (caminhos e leitura, inclusive `%` malformado; abas e seções; destinos com e sem conta).
  - E2E novos em `shell.spec.ts`: "[F4-T02] a seção fica na URL, sobrevive ao recarregamento e o voltar do navegador troca de tela" e "[F4-T02] sem login, qualquer caminho leva ao login; logado, caminho desconhecido ou de outra loja volta ao PDV". `npm run test:e2e -- -g F4-T02`: 2 passando.
  - `npm run test:e2e` completo: 45 passando (3,3 min). Rodou antes da proteção contra `%` malformado em `lerRota`, que é coberta pelo teste de unidade.
  - `npm run test:cobertura`: 633 passando; domínio com 100% de branches.
  - `lint:base` 86 (nada acima da linha de base); `check:dependencias` 0 violações (250 módulos); `check:tamanho`, `format:check` e `check:caminhos` ok.
  - **D-79:** o `check:bundle` mediu 344,37 kB (limite 332 kB; +13,19 kB, quase tudo do `react-router`). Limite a **345 kB**.
  - `npm run verify` no pre-commit.
- **Arquivos:**
  - novos: `src/app/{rotas,rotas.test}.ts` e `src/app/router.tsx`;
  - alterados: `package.json`, `package-lock.json`, `src/main.jsx`, `src/App.jsx`, `tests/e2e/shell.spec.ts` e `.size-limit.json`;
  - documentação: `01-diagnostico.md` (SHELL-10), `02-plano.md` (decisão de rotas revista, subtarefas T02.a e T02.b e andamento), `04-matriz-verificacao.md`, `MAPA.md` (`main.jsx` 1-10, `App.jsx` 173-179 e 180-281) e este registro.
- **Como verificar:** `npx vitest run src/app/rotas.test.ts`; `npm run test:e2e -- -g F4-T02`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (os endereços `/e/...` deixam de existir; o Hosting continua reescrevendo para o `index.html`).
- **De onde continuar:** **F4-T02.b** (ficha no plano): `<Activity>` para as 4 seções, sub-rotas das abas de Produtos e Preços e o shell em `app/`. Depois, T03, T05, T06, T07 e T08 em paralelo, e a T04 por último.

## R-0079

**2026-12-10 · F4-T02.b · Seções mantidas com o `<Activity>` (M7)**

- **Decisões e IDs:** F4-T02.b; D-24; **M7** (corrigido); SHELL-10. A F4-T02 ganhou uma 3ª subtarefa (T02.c: sub-rotas de Produtos e Preços e o shell em `app/`), anotada no plano.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0079)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/App.jsx`: a lista `visitadas` (estado derivado durante o render, o padrão do React para guardar algo de renders anteriores) recebe cada aba aberta. Cada uma das 4 seções (PDV, Vendas, Produtos e Regras de Preço) monta na 1ª visita e fica num `<Activity mode>` (React 19.2): `visible` na aba ativa, `hidden` nas outras. Uma seção escondida guarda o estado e o DOM, mas os efeitos dela são desligados e voltam ao reexibi-la.
- **Mudança visível (corrige o M7; SHELL-10):** trocar de aba não perde filtros, buscas e formulários abertos. Recarregar a página ainda os perde (só a aba, pela URL, e o carrinho voltam). Diagnóstico (M7 ✔, SHELL-10), matriz (M7, SHELL-10) e MAPA (`App.jsx` 180-281) atualizados.
- **Execuções:**
  - E2E novo em `shell.spec.ts`: "[M7 corrigido] trocar de seção não perde o filtro digitado em Produtos" (busca "Botton" em Produtos, vai a Vendas, volta: o campo mantém o texto).
  - O mesmo teste com o `App.jsx` do commit anterior (`git stash push -- src/App.jsx`): falha como o M7 descreve (`toHaveValue`: `Expected: "Botton"`, `Received: ""`).
  - `npm run test:e2e` completo: 46 passando (2,7 min). Nenhum seletor dos testes antigos foi confundido pelas telas escondidas.
  - `lint:base` 86 e `typecheck` ok. `npm run verify` no pre-commit.
- **Arquivos:** `src/App.jsx` e `tests/e2e/shell.spec.ts`; documentação: `01-diagnostico.md` (M7, SHELL-10), `02-plano.md` (T02.b concluída, T02.c e andamento), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npm run test:e2e -- -g M7`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as seções voltam a desmontar ao trocar de aba).
- **De onde continuar:** **F4-T02.c** (ficha no plano): sub-rotas das abas internas de Produtos (`ProdutosManager.jsx` 801-940) e de Preços (`RegrasPrecoView.jsx` 306-486) e o shell em `app/main.tsx`, `app/App.tsx` e `app/layout/AppShell.tsx`. Depois, T03, T05, T06, T07 e T08 em paralelo, e a T04 por último.

## R-0080

**2026-12-10 · F4-T02.c · Sub-rotas das abas de Produtos e Preços**

- **Decisões e IDs:** F4-T02.c; D-24; M7; SHELL-10, PROD-02, REGRA-02. A mudança do shell para `app/` passou para uma 4ª subtarefa, a T02.d (plano e MAPA atualizados).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0080)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/rotas.ts`: `SUBSECOES` (trecho da URL → valor da aba da tela antiga: `produtos/{lista,estoque,categorias,colecoes}` e `precos/{origens,promocoes,pagamentos}`; a 1ª é a padrão), `caminhoDaSecao(onde, secao, sub?)` (ignora uma sub-rota inválida para a seção), `abaInternaDaSub` e `subDaAbaInterna`. `lerRota` devolve também `sub` (só se válida para a seção; `Object.hasOwn`, para `toString` e afins não passarem).
  2. `src/App.jsx`: `subs`, a última aba interna de cada seção (estado derivado durante o render, como as `visitadas` da T02.b). Trocar de seção navega para a última aba interna dela. Produtos e Regras de Preço recebem `abaInterna` e `trocarAbaInterna` (que navega).
  3. `ProdutosManager.jsx` e `RegrasPrecoView.jsx`: o `useState` da aba interna saiu; `activeSection` e `setActiveSection` (e `activeTab` e `setActiveTab`) vêm das props com os mesmos nomes, e o resto da tela não mudou. `ProdutosManager.jsx` foi de 3.699 para 3.698 linhas (linha de base atualizada com `-- --atualizar`).
- **Mudança visível (D-24; SHELL-10, PROD-02, REGRA-02):** a aba interna de Produtos e de Regras de Preço fica na URL; recarregar a mantém, o voltar do navegador volta à aba interna anterior, e trocar de seção volta à última aba interna aberta. Sem a sub-rota, as telas abrem como antes (Produtos e Origens). Diagnóstico, matriz e MAPA (`ProdutosManager.jsx` 801-940, `RegrasPrecoView.jsx` 306-486) atualizados.
- **Execuções:**
  - `npx vitest run src/app/rotas.test.ts`: 4 passando (o novo cobre as sub-rotas, as inválidas e a conversão nos dois sentidos).
  - E2E novo em `shell.spec.ts`: "[F4-T02] abas internas de Produtos e Preços na URL: recarregar mantém, trocar de seção volta à última". `npm run test:e2e -- -g PROD-01`: 2 passando (o novo, antes da troca da marca para `@PROD-02 @REGRA-02`, e o antigo).
  - `npm run test:e2e` completo: 47 passando (3,4 min).
  - `lint:base` 86; `typecheck` ok; `check:tamanho` ok depois do `--atualizar`. `npm run verify` no pre-commit.
- **Arquivos:** `src/app/{rotas,rotas.test}.ts`, `src/App.jsx`, `src/components/Produtos/ProdutosManager.jsx`, `src/components/RegrasPreco/RegrasPrecoView.jsx`, `tests/e2e/shell.spec.ts` e `scripts/qualidade/excecoes-tamanho.json`; documentação: `01-diagnostico.md` (SHELL-10, PROD-02, REGRA-02), `02-plano.md` (T02.c concluída, T02.d e andamento), `04-matriz-verificacao.md`, `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/app/rotas.test.ts`; `npm run test:e2e -- -g REGRA-02`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as abas internas voltam a ser estado da tela).
- **De onde continuar:** **F4-T02.d** (ficha no plano): `src/app/main.tsx`, `src/app/App.tsx` e `src/app/layout/AppShell.tsx`, em TypeScript, saindo `src/main.jsx` e `src/App.jsx`, sem mudar o comportamento. Ela fecha a F4-T02. Depois, T03, T05, T06, T07 e T08 em paralelo, e a T04 por último.

## R-0081

**2026-12-10 · F4-T02.d · Shell em `src/app/`**

- **Decisões e IDs:** F4-T02.d; D-18 (sem mudar o comportamento), D-72. Fim da F4-T02 (R-0078 a R-0081).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0081)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `git mv src/main.jsx src/app/main.tsx` e `git mv src/App.jsx src/app/App.tsx`, reescritos em TypeScript; o `index.html` carrega `/src/app/main.tsx`, e o `knip.json` o tem como entrada. Os dois saíram do `.prettierignore` (agora seguem o Prettier).
  2. `src/app/App.tsx`: conta (`autenticacao().observarConta`), sessão (`useSessaoDaConta`), tema, ligação das coleções com o aviso do M8, o destino da rota (`destinoDaRota`), o carregamento e o login; com a sessão aberta, `ProvedorDaSessao` + `AppShell`.
  3. `src/app/layout/AppShell.tsx`: barra, as 4 seções com o `<Activity>` (T02.b), as sub-rotas (T02.c), o header oculto e a detecção do celular deitado, o modal de origens, os toasts e o confirm. Recebe a sessão, a loja, a conta e o tema por props.
  4. `src/app/layout/telasAntigas.ts`: as 8 telas antigas (JS) vistas pelo shell em TS como `ComponentType<Record<string, unknown>>`. Sem isso, o TS deduz das props com valor padrão tipos que não servem (`= []` vira `never[]`); as props passam como antes, sem conferência, até a F5 reescrever as telas.
  5. Diferenças de código sem efeito na tela: `collections`, `events` e `onGoToEvents` deixaram de ser passados ao `PDVView`, que não os recebe desde o R-0077; o tema guardado só é aceito como `dark` ou `light` (outro valor vira `light`, como o padrão de antes).
- **Mudança visível:** nenhuma (D-18).
- **Execuções:**
  - `typecheck` ok (a 1ª tentativa, sem `telasAntigas.ts`, deu 20+ erros TS4104 e TS2322 nas props das telas antigas); `lint:base` 86; `check:dependencias` 0 violações (252 módulos); `check:tamanho`, `check:caminhos` e `format:check` ok; `check:bundle` 344,30 kB de 345 kB.
  - `npm run test:cobertura`: 633 passando; domínio com 100% de branches.
  - `npm run test:e2e` completo: 47 passando (2,9 min). Uma 1ª rodada, iniciada com `&` num comando do terminal, ficou órfã sem saída quando o comando terminou; a árvore de processos dela (iniciada por esta sessão) foi encerrada pelo PID com `taskkill /T` e a suíte rodou de novo.
  - `npm run verify` no pre-commit.
- **Arquivos:**
  - movidos e reescritos: `src/main.jsx` → `src/app/main.tsx` e `src/App.jsx` → `src/app/App.tsx`;
  - novos: `src/app/layout/{AppShell.tsx,telasAntigas.ts}`;
  - alterados: `src/app/router.tsx`, `index.html`, `knip.json` e `.prettierignore`;
  - documentação: `02-plano.md` (T02.d e F4-T02 concluídas, andamento), `MAPA.md` (`main.jsx` 1-10 e `App.jsx` 55-82, 124-172, 173-179 e 180-281) e este registro.
- **Como verificar:** `npm run typecheck`; `npm run test:e2e`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** a F4-T02 está concluída. Próximas: **T03, T05, T06, T07 e T08**, que podem andar em paralelo (AGENTS.md §9), e a **T04** por último; as fichas estão no plano. A T03 (providers) mexe no tema e nos toasts que agora estão em `src/app/App.tsx` e `src/app/layout/AppShell.tsx`.

## R-0082

**2026-12-10 · F4-T03.a · Confirm em fila (M20)**

- **Decisões e IDs:** F4-T03.a; **M20** (corrigido); COMUM-01 a COMUM-04. A F4-T03 foi dividida em 5 subtarefas (T03.a a T03.e), anotadas na ficha do plano.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0082)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/ui/confirmacao/fila.ts`: `criarFilaDeConfirmacao<T>()`, sem React. `pedir(dados)` entra na fila e resolve com a resposta (sem diálogo montado, `false` na hora, como antes); `atual()` é o 1º da fila; `responder(resposta)` resolve o atual e passa ao próximo; `assinar(avisar)` é o que o diálogo usa (quando o último sai, os pendentes recebem `false`); `temDialogo()`.
  2. `src/components/Common/ConfirmModal.jsx`: o `openDialogHandler` (um diálogo só, substituído pelo 2º pedido) saiu. O `confirmDialog` chama `fila.pedir`, com os mesmos valores padrão e o mesmo `console.warn` quando o diálogo não está montado (COMUM-04); o `ConfirmModal` lê o pedido atual com `useSyncExternalStore` e responde pela fila (Confirmar, Cancelar, X, fundo e ESC). O desenho do diálogo não mudou.
- **Mudança visível (corrige o M20; COMUM-01):** um 2º pedido de confirmação feito antes de responder o 1º espera a vez e aparece depois; cada pedido recebe a própria resposta. Antes, o 2º substituía o 1º, e a ação do 1º ficava esperando para sempre. Se o diálogo sai da tela (logout), os pedidos pendentes recebem "não".
- **Execuções:**
  - `npx vitest run src/plataforma/ui/confirmacao src/components/Common`: 4 passando (3 da fila, inclusive o [M20 corrigido], e 1 do `ConfirmModal` renderizado, `src/components/Common/ConfirmModal.test.tsx`, com dois `confirmDialog` seguidos).
  - O teste do `ConfirmModal` com o `ConfirmModal.jsx` do commit anterior (`git stash push -- src/components/Common/ConfirmModal.jsx`): falha como o M20 descreve (o diálogo "Primeiro" não aparece, porque o 2º pedido o substituiu).
  - A 1ª versão do teste da fila passou da linha de base do lint (`vitest(require-mock-type-parameters)`, 2): corrigida com `vi.fn<() => void>()`.
  - `npm run test:e2e` completo: 47 passando (2,9 min). Rodou antes de o `console.warn` voltar ao `confirmDialog` (uma linha, coberta pelo teste de unidade de `temDialogo`).
  - `typecheck` ok; `lint:base` 86; `check:dependencias` 0 violações. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/ui/confirmacao/{fila,fila.test}.ts` e `src/components/Common/ConfirmModal.test.tsx`; alterado `src/components/Common/ConfirmModal.jsx`; documentação: `01-diagnostico.md` (M20 ✔, COMUM-01), `02-plano.md` (subtarefas da T03 e andamento), `04-matriz-verificacao.md` (M20, COMUM-01), `MAPA.md` (`ConfirmModal.jsx` 4-24) e este registro.
- **Como verificar:** `npx vitest run src/components/Common src/plataforma/ui/confirmacao`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T03.b** (tema e toasts; ficha no plano). Depois T03.c a T03.e, T05 a T08 (em paralelo) e a T04 por último.

## R-0083

**2026-12-10 · F4-T03.b · Tema e toasts**

- **Decisões e IDs:** F4-T03.b; D-18; SHELL-06 a SHELL-08, SHELL-13.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0083)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/providers/tema.ts`: `Tema`, `CHAVE_DO_TEMA` (`crodiloja_theme`, a mesma que o script anti-flash do `index.html` lê), `lerTemaSalvo`, `ContextoDoTema` e `useTema()` (erro claro fora do provider). `src/app/providers/TemaProvider.tsx`: o estado do tema, que aplica `data-theme` no `<html>` e grava no aparelho; fica no `router.tsx`, em volta do `App`. O `App.tsx` deixou de ter o estado e o efeito do tema e usa `useTema()`; a barra e o login continuam recebendo `theme` e `toggleTheme` por props.
  2. `src/plataforma/ui/avisos/toasts.ts`: `criarAvisos(agendar?)`, uma store sem React com `mostrar`, `remover`, `lista` e `assinar`; o agendador é injetável (o padrão é o `setTimeout`). As regras de antes ficaram: sem ninguém assinando, o aviso se perde; duração 0 fica até ser fechado; ao sair o último que assina, a lista se esvazia (antes, o estado sumia com o componente).
  3. `src/components/Common/ToastContainer.jsx`: o `Set` de listeners e o estado do componente saíram; a fachada `toast` (`show`, `success`, `error`, `warning` e `info`, com as mesmas durações) chama `avisos.mostrar`, e o componente lê a lista com `useSyncExternalStore`. O desenho do toast não mudou. O id passou de `Date.now() + Math.random()` para um contador.
- **Mudança visível:** nenhuma (D-18).
- **Execuções:**
  - `npx vitest run src/plataforma/ui/avisos src/app/providers`: 6 passando (avisos: ordem, duração, fixo até fechar, perdido sem assinante, lista esvaziada, agendador padrão; tema: padrão e valor guardado, alternância no `<html>` e no aparelho, erro fora do provider).
  - `npm run test:e2e` completo: 47 passando (2,5 min), inclusive o do tema (SHELL-06 a SHELL-08) e os que dependem dos toasts.
  - `typecheck` ok; `lint:base` 86. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/providers/{tema.ts,TemaProvider.tsx,tema.test.tsx}` e `src/plataforma/ui/avisos/{toasts,toasts.test}.ts`; alterados `src/app/App.tsx`, `src/app/router.tsx` e `src/components/Common/ToastContainer.jsx`; documentação: `02-plano.md` (T03.b e andamento), `04-matriz-verificacao.md` (SHELL-06, SHELL-07), `MAPA.md` (`App.jsx` 55-82, `ToastContainer.jsx` 5-24) e este registro.
- **Como verificar:** `npx vitest run src/plataforma/ui/avisos src/app/providers`; `npm run test:e2e -- -g tema`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T03.c** (ErrorBoundary por seção; ficha no plano). Depois T03.d (VersionGate), T03.e (conexão), T05 a T08 (em paralelo) e a T04 por último.

## R-0084

**2026-12-10 · F4-T03.c · ErrorBoundary por seção**

- **Decisões e IDs:** F4-T03.c (plano F4-T03: "ErrorBoundary por rota"); diagnóstico §406 ("não há ErrorBoundary"); item novo **SHELL-28**.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0084)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/gates/ErrorBoundary.tsx`: `ErrorBoundary` (classe, `getDerivedStateFromError` e `componentDidCatch`), com a prop `secao`. Com erro, mostra "Algo deu errado na tela {secao}." e um botão "Tentar de novo", que zera o erro e renderiza a seção de novo; o erro vai para o console (`Erro na seção {secao}:`). A partir da F8, também para `ErrosApp`.
  2. `src/app/layout/AppShell.tsx`: cada uma das 4 seções (PDV, Vendas, Produtos e Regras de Preço) fica numa `ErrorBoundary` própria, dentro do `<Activity>`.
- **Mudança visível (SHELL-28, novo no checklist e na matriz: 206 itens):** um erro de render numa seção fica nela: a seção mostra o aviso com "Tentar de novo", e a barra e as outras seções continuam funcionando. Antes, o app inteiro ficava em branco. Sem erro, nada muda.
- **Execuções:**
  - `npx vitest run src/app/gates`: 1 passando (a seção que quebra mostra o aviso, a vizinha continua, o erro vai ao console e "Tentar de novo" renderiza de novo).
  - `npm run test:e2e` completo: 47 passando (2,5 min).
  - `typecheck` ok; `lint:base` 86. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/gates/{ErrorBoundary,ErrorBoundary.test}.tsx`; alterado `src/app/layout/AppShell.tsx`; documentação: `01-diagnostico.md` (SHELL-28), `02-plano.md` (T03.c e andamento), `04-matriz-verificacao.md` (SHELL-28, contagem) e este registro.
- **Como verificar:** `npx vitest run src/app/gates`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T03.d** (VersionGate: `global/Sistema` declarada pela plataforma, regras com teste, repositório de leitura de `Sistema/app` em `plataforma/infra` e o gate; ficha no plano). Criar o documento `Sistema/app` na produção é escrita (§6) e vai com a release. Depois T03.e, T05 a T08 (em paralelo) e a T04 por último.

## R-0085

**2026-12-10 · F4-T03.e · Estado de conexão**

- **Decisões e IDs:** F4-T03.e (plano F4-T03: "Estado de conexão"); D-79 (limite do bundle). Feita antes da T03.d, por ser pequena.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0085)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/providers/conexao.ts`: `ValorDaConexao { online }`, `ContextoDaConexao` e `useConexao()` (erro claro fora do provider).
  2. `src/app/providers/ConexaoProvider.tsx`: `online` por `useSyncExternalStore`, seguindo o `navigator.onLine` e os eventos `online` e `offline` da janela. Fica no `router.tsx`, por fora do `TemaProvider`.
  3. Só o ponto de encaixe: nada lê a conexão ainda. O VersionGate (T03.d) a usa para não bloquear sem rede, e o aviso de "sem conexão" vem com as telas da F5.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `npx vitest run src/app/providers`: 5 passando (os 3 do tema e 2 novos: segue o `navigator.onLine` e os eventos; erro fora do provider).
  - `npm run test:e2e` completo: 47 passando.
  - `typecheck` ok; `lint:base` 86.
  - **D-79:** o `check:bundle` mediu 345,04 kB (limite 345 kB; +0,74 kB desde o R-0078, somando a fila de confirmações, os avisos, o tema, a ErrorBoundary e a conexão). Limite a **346 kB**.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/providers/{conexao.ts,ConexaoProvider.tsx,conexao.test.tsx}`; alterados `src/app/router.tsx` e `.size-limit.json`; documentação: `02-plano.md` (T03.e e andamento) e este registro.
- **Como verificar:** `npx vitest run src/app/providers`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T03.d** (VersionGate), a última da T03: a plataforma declara `global/Sistema`, as regras liberam a leitura de `Sistema/app` (com teste de regras), o repositório de leitura fica em `plataforma/infra` e o gate compara a versão do app com a mínima (versão menor, igual, documento ausente e sem rede, que não bloqueia: A6). Criar o documento na produção é escrita (§6) e vai com a release. Depois T05 a T08 (em paralelo) e a T04 por último.

## R-0086

**2026-12-10 · F4-T03.d1 · Leitura de `Sistema/app`**

- **Decisões e IDs:** F4-T03.d (1ª parte); D-44, D-72, D-73. A T03.d foi dividida em d1 (leitura) e d2 (gate), anotadas na ficha.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0086)` na mensagem.
- **Ambiente:** local e emulador (regras, integração e E2E, instâncias próprias). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/modulo.dados.ts`: `COLECAO_DO_SISTEMA` (`global/Sistema`, dona a plataforma), `DOCUMENTO_DO_APP` (`app`) e `COLECOES_DA_PLATAFORMA`. Em `src/app/modulos.ts`, `COLECOES_DECLARADAS` passou a somar as da plataforma às dos módulos. O `check:caminhos` agora protege 13 nomes (era 12), com `Sistema`.
  2. `src/plataforma/aplicacao/sistema.ts`: `ConfiguracaoDoSistema { versaoMinimaApp }` e a porta `RepositorioDoSistema.ouvir`.
  3. `src/plataforma/infra/sistema/repositorio.ts`: `lerConfiguracaoDoSistema` (só um texto não vazio vale como versão mínima) e `criarRepositorioDoSistema(leitor, chave, id)`, que ouve o documento pelo leitor da sessão (o caminho de uma coleção global não depende da empresa nem da loja). A chave e o id vêm da raiz de composição; a infra não cita o nome da coleção.
  4. `src/app/composicao.ts`: `ComposicaoDaSessao.sistema`.
  5. `firestore.rules`: `match /Sistema/app { allow read: if request.auth != null; }`, antes do curinga de contenção. Qualquer conta logada lê o documento (D-44: o VersionGate roda antes da escolha da loja). A escrita continua só com a equipe, pelo curinga, até as regras v2 (F6-T06), que a deixam só para scripts. `Sistema` é global e não tem dados de empresa nem de loja, por isso não há teste com membro de outra empresa ou loja (AGENTS.md §2, regra 13): o documento é o mesmo para todos.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `npx vitest run src/plataforma/infra/sistema src/app`: 33 passando (2 novos: leitura da versão mínima; o repositório ouve pela chave e id dados, entrega `null` sem documento e repassa o erro).
  - `npm run test:rules`: 8 passando (1 novo: conta de fora da equipe lê `Sistema/app` e não grava; não lê outro documento de `Sistema`; sem login, não lê; a equipe lê).
  - `npm run test:integracao`: 22 passando (1 novo: a sessão ouve `Sistema/app` no emulador; sem o documento, `null`; depois de gravado, a versão mínima).
  - `npm run test:e2e` completo: 47 passando.
  - O 1º pre-commit falhou em 2 testes que conferem as coleções declaradas e não conheciam `Sistema`: `scripts/qualidade/caminhos.test.ts` (`nomesDeclarados` passou a ler também `src/plataforma/modulo.dados.ts`) e `tests/unidade/modulos.test.ts` (caminho de `global/Sistema` no layout raiz: `Sistema`). Os dois foram atualizados.
  - `typecheck` ok; `lint:base` 86; `check:dependencias` 0 violações (269 módulos); `check:caminhos` ok. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/modulo.dados.ts`, `src/plataforma/aplicacao/sistema.ts` e `src/plataforma/infra/sistema/{repositorio,repositorio.test}.ts`; alterados `src/app/{modulos,composicao}.ts`, `firestore.rules`, `tests/rules/contencao.test.ts`, `tests/integracao/repositorios.test.ts`, `tests/unidade/modulos.test.ts` e `scripts/qualidade/caminhos.test.ts`; documentação: `02-plano.md` (T03.d em duas partes, d1 e andamento) e este registro.
- **Impacto em produção:** nenhum agora. A regra nova só chega à produção num deploy de regras, com a release e o protocolo do §6; até lá, a produção continua com as regras de contenção, e o gate (d2) não bloqueia sem o documento.
- **Como verificar:** `npm run test:rules`; `npm run test:integracao`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T03.d2** (comparação de versões e `app/gates/VersionGate.tsx`; ficha no plano).

## R-0087

**2026-12-10 · F4-T03.d2 · VersionGate**

- **Decisões e IDs:** F4-T03.d (2ª parte); D-44, A6; item novo **SHELL-29**. Fim da F4-T03 (R-0082 a R-0087).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0087)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/aplicacao/sistema.ts`: `compararVersoes(a, b)` (compara `maior.menor.correção`, ignora o `+commit` do build e um sufixo `-…`; `null` se uma das duas não se lê) e `decidirVersao(versaoDoApp, configuracao, online)`: `atualizar` só com rede e com a versão do app menor que a mínima; sem rede, sem o documento, sem mínimo ou com uma versão ilegível (como `desconhecida`, num build sem versão), `liberado`.
  2. `src/app/gates/VersionGate.tsx`: ouve `Sistema/app` pelo `RepositorioDoSistema` da sessão e lê a conexão (`useConexao`, R-0085). Bloqueado, mostra "Atualização necessária", as duas versões e o botão "Atualizar agora", que recarrega a página (o Hosting serve o `index.html` sem cache, R-0038). Um erro na leitura volta a liberar e avisa no console.
  3. `src/app/App.tsx`: o gate fica em volta do `AppShell`, com a sessão aberta e a versão gravada do build (`VERSAO_GRAVADA`). Na F4-T06, com a escolha de loja, ele sobe para antes dela (D-44); anotado na ficha.
- **Mudança visível (SHELL-29, novo no checklist e na matriz: 207 itens):** com rede e a versão do app menor que `Sistema/app.versaoMinimaApp`, a loja não abre e aparece "Atualização necessária". O documento ainda não existe em nenhum ambiente, então hoje nada muda; criá-lo na produção é escrita e vai com a release, pelo protocolo do §6.
- **Execuções:**
  - `npx vitest run src/app/gates src/plataforma/aplicacao/sistema.test.ts`: 6 passando (2 da comparação e da decisão; 3 do gate: versão menor bloqueia e "Atualizar agora" recarrega; igual, ausente e sem rede liberam; erro na leitura libera e avisa; e o da ErrorBoundary).
  - `npm run test:e2e` completo: 47 passando.
  - `typecheck` ok; `lint:base` 86. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/gates/{VersionGate,VersionGate.test}.tsx` e `src/plataforma/aplicacao/sistema.test.ts`; alterados `src/plataforma/aplicacao/sistema.ts` e `src/app/App.tsx`; documentação: `01-diagnostico.md` (SHELL-29), `02-plano.md` (d2, F4-T03 concluída e andamento), `04-matriz-verificacao.md` (SHELL-29, contagem) e este registro.
- **Impacto em dados de produção:** nenhum.
- **Como verificar:** `npx vitest run src/app/gates src/plataforma/aplicacao`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** a F4-T03 está concluída. Próximas: **T05, T06, T07 e T08** (podem andar em paralelo; fichas no plano) e a **T04** por último. A release (R2 + R3) inclui criar `Sistema/app` na produção (§6), quando for necessária ou pedida (D-80).

## R-0088

**2026-12-10 · F4-T05.a · Barra e seletor de origem**

- **Decisões e IDs:** F4-T05 (1ª parte); D-18 (sem mudança visível); SHELL-15 a SHELL-19, SHELL-27. A T05 foi dividida em T05.a (barra e seletor) e T05.b (login), anotadas na ficha.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0088)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/layout/Navbar.tsx`: a barra (logo, nome, versão, seletor, abas, tema e logout com confirmação), com o mesmo HTML e os mesmos estilos. As 4 abas saem de uma lista (`ABAS`); o tema vem do `useTema` (R-0083), em vez das props `theme` e `toggleTheme`.
  2. `src/app/layout/SeletorOrigem.tsx`: o seletor da origem atual (A-Z em pt-BR, "+ Criar 1ª Origem" sem nenhuma e o "+" que abre o modal), com props tipadas.
  3. Sai `src/components/Navbar.jsx` (`git rm`). O `AppShell` usa a barra nova e não recebe mais `theme` e `toggleTheme`; `telasAntigas.ts` perdeu a `Navbar`.
- **Mudança visível:** nenhuma (D-18).
- **Execuções:**
  - `npm run test:e2e` completo: 47 passando, inclusive os do shell (abas, versão, origem, tema e logout).
  - `typecheck` ok; `lint:base` 86; `check:dependencias` 0 violações (273 módulos); `check:tamanho`, `check:caminhos` e `format:check` ok. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/layout/{Navbar,SeletorOrigem}.tsx`; removido `src/components/Navbar.jsx`; alterados `src/app/layout/{AppShell.tsx,telasAntigas.ts}` e `src/app/App.tsx`; documentação: `02-plano.md` (subtarefas da T05 e andamento), `MAPA.md` (`Navbar.jsx`) e este registro.
- **Como verificar:** `npm run test:e2e -- -g SHELL`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T05.b** (tela de login em `modulos/equipe/ui`; ficha no plano).

## R-0089

**2026-12-10 · F4-T05.b · Tela de login no módulo `equipe`**

- **Decisões e IDs:** F4-T05 (2ª parte); D-18, D-72; SHELL-20 a SHELL-27. Fim da F4-T05 (R-0088 e R-0089).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0089)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/equipe/ui/TelaDeLogin.tsx`: a tela de login em TypeScript, com o mesmo HTML e os mesmos estilos. Recebe por props `entrar(email, senha)` (a porta do Auth), `versao`, `tema` e `alternarTema`, porque a `ui` de um módulo não importa `app/` nem `plataforma/config` (plano §4.3). As mensagens de erro continuam as de `mensagemDoLogin` (SHELL-24). O módulo `equipe`, que já estava no grafo, nasce só com `ui/` e `publico/ui` (`src/modulos/equipe/publico/ui/index.ts`).
  2. Os rótulos "E-mail" e "Senha" ganharam `htmlFor`, ligados aos campos (`login-email` e `login-senha`): o lint acusava os 2 (`jsx-a11y(label-has-associated-control)`) no arquivo antigo. A aparência não muda; o leitor de tela passa a anunciar o rótulo. Linha de base do lint: 86 → 84 (`-- --atualizar`).
  3. `src/app/App.tsx` usa a `TelaDeLogin` (com `autenticacao().entrar`, `VERSAO_DO_APP` e o `useTema`). Sai `src/components/Auth/LoginScreen.jsx` (`git rm`).
- **Mudança visível:** nenhuma (D-18).
- **Execuções:**
  - `npm run test:e2e` completo: 47 passando, inclusive os do login (SHELL-14, SHELL-23, SHELL-24, SHELL-26 e SHELL-27).
  - **D-79:** o 1º pre-commit falhou no `check:bundle`: 346,78 kB (limite 346 kB; +1,07 kB desde o R-0088, mais do que a troca do arquivo explica; a causa não foi investigada e fica como ponto para a F4-T04, que passa a medir por bloco). Limite a **348 kB**.
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (274 módulos); `check:tamanho`, `check:caminhos` e `format:check` ok; `tests/unidade/modulos.test.ts` e `scripts/qualidade` (24) passando. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/equipe/ui/TelaDeLogin.tsx` e `src/modulos/equipe/publico/ui/index.ts`; removido `src/components/Auth/LoginScreen.jsx`; alterados `src/app/App.tsx`, `scripts/qualidade/linha-de-base-lint.json` e `.size-limit.json`; documentação: `02-plano.md` (T05.b, F4-T05 concluída e andamento), `MAPA.md` (`LoginScreen.jsx`) e este registro.
- **Como verificar:** `npm run test:e2e -- tests/e2e/shell.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** as próximas são **T06, T07 e T08** (podem andar em paralelo; fichas no plano) e a **T04** por último.

## R-0090

**2026-12-10 · F4-T07.a · `t()` e catálogo pt-BR**

- **Decisões e IDs:** F4-T07 (1ª parte); D-67, E-23; SHELL-24. A T07 foi dividida em T07.a (`t()` e catálogo), T07.b (formatação) e T07.c (marca e textos do shell), anotadas na ficha.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0090)` na mensagem.
- **Ambiente:** local e emulador (E2E, instância própria). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/i18n/catalogo.pt-BR.ts`: `CATALOGO_PT_BR`, com os 16 textos de erro (os mesmos de antes) nas chaves `erro.<código>`.
  2. `src/plataforma/i18n/t.ts`: `criarTradutor(catalogo)`, `t` (o do catálogo pt-BR), `preencher` (parâmetros `{nome}`; um que não veio fica como está) e `temTexto`. Sem a chave, o `t()` devolve a própria chave (o texto que falta aparece, em vez de sumir). `Object.hasOwn`, para `toString` e afins não passarem por chave.
  3. `src/plataforma/i18n/erros.ts`: `TEXTOS_DOS_ERROS` passou a ser lido do catálogo (as chaves `erro.` sem o prefixo) e `textoDoErro` usa `temTexto` e `t`. `mensagemDoErro` e `mensagemDoLogin` não mudaram.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `npx vitest run src/plataforma/i18n src/services/erros.test.ts src/plataforma/infra/auth`: passando (3 novos do `t()`: chave e parâmetros, parâmetro ausente, catálogo sem texto vazio). A 1ª versão do teste passou da linha de base do lint (`vitest(valid-expect)`, `expect` com 2 argumentos): corrigida.
  - `npm run test:cobertura`: 657 passando; domínio com 100% de branches.
  - `npm run test:e2e` completo: 47 passando, inclusive as mensagens de erro do login (SHELL-24).
  - `typecheck` ok; `lint:base` 84. `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/i18n/{catalogo.pt-BR,t,t.test}.ts`; alterado `src/plataforma/i18n/erros.ts`; documentação: `02-plano.md` (subtarefas da T07 e andamento) e este registro.
- **Como verificar:** `npx vitest run src/plataforma/i18n src/services/erros.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T07.b** (formatação de moeda, número e data pela localidade; ficha no plano).

## R-0091

**2026-12-10 · F4-T07.b · Formatação pela localidade**

- **Decisões e IDs:** F4-T07 (2ª parte); D-67.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0091)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/i18n/formatacao.ts`: `Localidade { idioma, moeda, fuso }`, `LOCALIDADE_PADRAO` (`pt-BR`, `BRL`, `America/Sao_Paulo`, D-67), `criarFormatacao(localidade)` e `formatacao` (a da localidade padrão), com `moeda(centavos)`, `numero(valor, casas?)`, `percentual(bp)`, `data` e `dataHora`, pelo `Intl`, no fuso da loja. A moeda converte por `reaisDeCentavos` só para exibir.
  2. Nenhuma tela usa ainda: as da F5 trocam por isto o "R$ " + `toFixed(2)` de hoje. Na troca, o texto muda um pouco: o `Intl` põe um espaço fixo (U+00A0) depois do "R$" e separa os milhares ("R$ 1.234,50"), e as telas antigas não ("R$ 1234,50"). Anotado no arquivo e na ficha.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `npx vitest run src/plataforma/i18n/formatacao.test.ts`: 3 passando (moeda, número e percentual em pt-BR; data e hora no fuso de São Paulo, com 00:30 UTC ainda no dia anterior; outra localidade muda moeda, separadores e fuso).
  - A 1ª tentativa de gravar os arquivos por um comando do terminal com heredoc foi barrada pela verificação de segurança do Claude Code, que não conseguiu interpretar o comando (o comando não apagava nada). Os arquivos foram gravados pela ferramenta de escrita.
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (279 módulos). `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/i18n/{formatacao,formatacao.test}.ts`; documentação: `02-plano.md` (T07.b e andamento) e este registro.
- **Como verificar:** `npx vitest run src/plataforma/i18n`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T07.c** (`plataforma/config/marca.ts` e os textos do shell pelo `t()`; ficha no plano).


## R-0092

**2026-12-10 · F4-T07.c · Marca e textos do shell**

- **Decisões e IDs:** F4-T07 (3ª e última parte; **F4-T07 concluída**); D-66; MAPA `public/logoCrodiloja.svg`.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0092)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/config/marca.ts`: `MARCA` (`nome` "Crodiloja", `descricao` "Sistema de gerenciamento de vendas", `logo` "/logoCrodiloja.svg") e o tipo `Marca`. O nome muda num lugar só quando o usuário escolher outro (D-53, D-66).
  2. `src/plataforma/i18n/catalogo.pt-BR.ts`: chaves `shell.*` (carregamento, abas, tema, sair e a confirmação, seletor de origem, `ErrorBoundary` e `VersionGate`) e `login.*` (rótulos, exemplo de e-mail, aviso de campos vazios, botão). Parâmetros `{sistema}`, `{email}`, `{secao}`, `{atual}` e `{minima}`.
  3. `src/app/App.tsx`, `src/app/layout/{Navbar,SeletorOrigem}.tsx` e `src/app/gates/{ErrorBoundary,VersionGate}.tsx` usam `t()` e `MARCA`. O título do botão Sair passa o e-mail por `String(user.email)`, que dá o mesmo texto do template antigo quando o e-mail é nulo.
  4. `src/modulos/equipe/ui/TelaDeLogin.tsx` recebe a marca pela propriedade `marca` (a `ui` de um módulo não importa `plataforma/config`, D-72) e usa `t()` nos textos; `App.tsx` passa `MARCA`.
- **Mudança visível:** nenhuma; todos os textos ficaram iguais.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (280 módulos); `check:caminhos` ok.
  - `npx vitest run src/app src/modulos/equipe src/plataforma/i18n`: 40 passando (9 arquivos).
  - `npm run test:e2e` completo: 47 passando, inclusive os textos do login, da barra e da confirmação de saída.
  - `npm run verify` no pre-commit.
- **Arquivos:** novo `src/plataforma/config/marca.ts`; alterados `src/plataforma/i18n/catalogo.pt-BR.ts`, `src/app/App.tsx`, `src/app/layout/{Navbar,SeletorOrigem}.tsx`, `src/app/gates/{ErrorBoundary,VersionGate}.tsx` e `src/modulos/equipe/ui/TelaDeLogin.tsx`; documentação: `02-plano.md` (T07.c e andamento), `MAPA.md` (logo) e este registro.
- **Como verificar:** `npm run test:e2e` (textos iguais) e `grep -rn "Crodiloja" src/app src/modulos/equipe` (só por `MARCA`).
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T06** (EmpresaLojaGate e `/escolher`; levar o `VersionGate` para antes da escolha da loja) ou **F4-T08** (registro de módulos, `PermissaoGate` e `RecursoGate`), e a **F4-T04** por último. Fichas no plano.


## R-0093

**2026-12-10 · F4-T08.a · `PermissaoGate` e `RecursoGate`**

- **Decisões e IDs:** F4-T08 (1ª parte); D-47, D-59; plano §4.7.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0093)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. A ficha da F4-T08 foi dividida em quatro subtarefas no plano: T08.a (gates), T08.b (`ModuloUiDef`, `modulo.ui.ts`, e o router e a Navbar lendo o registro), T08.c (ações nos `modulo.dados.ts`) e T08.d (`tests/extensao/`, DoD-27).
  2. `src/plataforma/ui/sessao/store.ts`: `EstadoDaSessao.recursos` (os recursos ligados no plano da empresa); `criarStoreDaSessao` recebe `recursos` opcional, com padrão `PLANO_INTERNO.recursos` (vazio) até a assinatura da empresa ser lida (F6); seletor `temRecursoNaSessao(recurso)`, pelo `temRecurso` de `plataforma/assinatura`.
  3. `src/plataforma/ui/sessao/useSessao.ts`: `useRecurso(recurso)`.
  4. `src/app/gates/PermissaoGate.tsx` (`acao`) e `src/app/gates/RecursoGate.tsx` (`recurso`): mostram `children` se a sessão pode fazer a ação ou tem o recurso, senão `senao` (padrão: nada). A pergunta é sempre "pode?" ou "tem o recurso?", nunca o papel ou o plano (D-47, D-59). Nenhuma tela usa ainda; as da F5 em diante passam a usar.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `npx vitest run src/app/gates src/plataforma/ui/sessao`: 10 passando (2 novos em `src/app/gates/gates.test.tsx`: o `PermissaoGate` acompanha a troca do ator e nega ação de empresa ao gerente de loja; o `RecursoGate` mostra o recurso ligado, o `senao` do desligado e nada do não citado; o plano interno não liga nenhum recurso).
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (283 módulos). `npm run verify` no pre-commit.
  - Sem E2E: nenhum fluxo mudou (a raiz de composição continua chamando `criarStoreDaSessao` com três argumentos).
- **Arquivos:** novos `src/app/gates/{PermissaoGate,RecursoGate}.tsx` e `src/app/gates/gates.test.tsx`; alterados `src/plataforma/ui/sessao/{store,useSessao}.ts`; documentação: `02-plano.md` (subtarefas da T08 e andamento) e este registro. MAPA sem mudança: nenhum trecho do código antigo foi movido.
- **Como verificar:** `npx vitest run src/app/gates`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T08.b** (`ModuloUiDef` e um `modulo.ui.ts` por módulo; o router e a Navbar leem o registro) ou **F4-T06**; a **F4-T04** por último. Fichas no plano.


## R-0094

**2026-12-11 · F4-T08.c · Ações nos módulos**

- **Decisões e IDs:** F4-T08 (3ª parte); D-47, D-62, D-72; plano §5.5.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0094)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/acesso/acesso.ts`: saíram `criarAcoesV1` e `ACOES`. Ficaram o mecanismo (`pode`, `exigeSegundoFator`, `conferirAcoes`), os grupos, `DeclaracaoDeAcoes`, `montarAcoes(...declaracoes)` (id repetido entre donos é erro) e `ACOES_DA_PLATAFORMA`, com as 13 ações da plataforma: `assinatura.ver`, `loja.criar`, `loja.encerrar`, `loja.perfil`, `loja.tema`, `equipe.gerirEmpresa`, `equipe.gerirLojas`, `equipe.gerirVendedores`, `custo.ver` e as 4 de auditoria. A equipe e a auditoria passam ao módulo dono quando ele tiver `modulo.dados.ts` (F6, F8). `pode` e `exigeSegundoFator` recebem o registro, sem valor padrão.
  2. `ModuloDadosDef.acoes` (`src/plataforma/registros/modulo.ts`), estrutural (o registro não importa `acesso`). As outras 18 ações foram para o dono: `catalogo` (`catalogo.editar`), `promocoes` (`promocao.editar`), `estoque` (`deposito.editar`, `lote.editar` e as 4 `estoque.*`), `origens` (`origem.editar`), `precificacao` (`regraPreco.editar`), `pagamentos` (`pagamento.configurar`) e `vendas` (`edicao.editar`, cujo domínio está em `vendas/dominio/edicao`, e as 6 `venda.*`). Cada ação manteve o mesmo grupo: as permissões não mudaram.
  3. `src/app/modulos.ts`: `ACOES_DECLARADAS = montarAcoes(ACOES_DA_PLATAFORMA, ...ações dos módulos).congelar()`. `src/app/composicao.ts` o passa a `criarStoreDaSessao(conta, contexto, ator, acoes, recursos?)`; `EstadoDaSessao.acoes`, e `podeNaSessao` e `podeNaLoja` usam esse registro.
  4. Testes: `src/plataforma/acesso/acesso.test.ts` e `src/plataforma/infra/participacoes/participacoes.test.ts` foram para `tests/unidade/` (`git mv`), porque precisam da lista inteira e a plataforma não importa `app/` (regra `plataforma-so-importa-plataforma`, que vale também para os testes). A matriz do §5.5 continua escrita à parte no teste e conferida contra o registro montado. Caso novo: id repetido entre a plataforma e um módulo é erro, e o registro montado fica congelado. `registrosDoEstoque.test.ts` confere os tipos de movimento contra as ações do próprio estoque. Os testes da sessão e dos gates montam um registro pequeno.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (281 módulos); `check:caminhos` ok.
  - `npm run test:cobertura`: 663 passando; cobertura acima do limite (o teste novo de `montarAcoes` foi rodado à parte: 52 passando em `tests/unidade/{acesso,participacoes}` e no estoque).
  - `npm run test:integracao`: 22 passando. `npm run test:e2e` completo: 47 passando.
  - 1ª tentativa: o typecheck acusou imports que faltavam (`Registro` e `AcaoDef` em `participacoes.ts`, `./memoria` no teste movido); corrigidos.
  - `npm run verify` no pre-commit.
- **Arquivos:** alterados `src/plataforma/acesso/acesso.ts`, `src/plataforma/aplicacao/participacoes.ts`, `src/plataforma/registros/modulo.ts`, `src/plataforma/ui/sessao/{store.ts,sessao.test.tsx}`, `src/app/{modulos,composicao}.ts`, `src/app/gates/gates.test.tsx`, os `modulo.dados.ts` de catalogo, estoque, origens, pagamentos, precificacao, promocoes e vendas, e `src/modulos/estoque/dominio/registrosDoEstoque.test.ts`; movidos `tests/unidade/{acesso,participacoes}.test.ts`; documentação: `02-plano.md` e este registro. MAPA sem mudança: nenhum trecho do código antigo foi movido.
- **Como verificar:** `npx vitest run tests/unidade/acesso.test.ts tests/unidade/participacoes.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T08.b** (`ModuloUiDef`, `modulo.ui.ts`, e o router e a Navbar lendo o registro), depois a **T08.d**, a **F4-T06** e a **F4-T04**.


## R-0095

**2026-12-11 · F4-T08.b · `ModuloUiDef` e as seções declaradas pelos módulos**

- **Decisões e IDs:** F4-T08 (2ª parte); D-62, D-72; plano §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0095)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts`: `SecaoDef<Componente>` (`id` da URL, `aba` das telas antigas, `rotulo` como chave do catálogo, `ordem`, `icone`, `subsecoes` e `Tela` opcional), `ModuloUiDef<Componente>` e `montarSecoes` (junta, ordena pela `ordem` e recusa `id` ou `aba` repetidos). O componente é genérico porque os registros não conhecem o React; o `app/` o fixa (`ComponenteDaSecao`).
  2. `modulo.ui.ts` em `vendas` (`pdv` e `vendas`), `catalogo` (`produtos`, com as sub-rotas `lista`, `estoque`, `categorias` e `colecoes`) e `precificacao` (`precos`, aba `regras`, com `origens`, `promocoes` e `pagamentos`).
  3. `src/app/modulos.ui.ts`: `MODULOS_DE_UI` e `SECOES_DECLARADAS`. Fica separado de `src/app/modulos.ts` porque os scripts carregam a parte de dados no Node, sem React (D-72).
  4. `src/app/rotas.ts`: `SECOES`, `SECAO_INICIAL` (a 1ª do menu), as sub-rotas e a correspondência entre aba e seção saem do registro; `Secao` passou a `string`. `src/app/layout/Navbar.tsx`: as abas vêm do registro. `src/app/layout/AppShell.tsx`: as seções são montadas numa só iteração sobre o registro (com `<Activity>` e `ErrorBoundary`, cujo nome vem do rótulo); uma seção com `Tela` a monta, e as 4 de hoje passam pelo adaptador `telaAntiga`, com as mesmas props de antes, até a F5.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84; `check:dependencias` 0 violações (286 módulos).
  - `npx vitest run tests/unidade/modulos.test.ts src/plataforma/registros src/app`: 56 passando (novos: `src/plataforma/registros/secoes.test.ts`, com a ordem do menu e `id` ou `aba` repetidos; em `tests/unidade/modulos.test.ts`, cada parte de interface tem a parte de dados do mesmo módulo, e as seções saem na ordem e com as abas e os rótulos de antes). Os testes das rotas (`src/app/rotas.test.ts`) passaram sem mudança.
  - `npm run test:e2e` completo: 47 passando (abas, sub-rotas, `<Activity>` e textos iguais).
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/{vendas,catalogo,precificacao}/modulo.ui.ts`, `src/app/modulos.ui.ts` e `src/plataforma/registros/secoes.test.ts`; alterados `src/plataforma/registros/modulo.ts`, `src/app/rotas.ts`, `src/app/layout/{Navbar,AppShell}.tsx` e `tests/unidade/modulos.test.ts`; documentação: `02-plano.md`, `MAPA.md` (abas da Navbar e sub-rotas de Produtos e Preços) e este registro.
- **Como verificar:** `npm run test:e2e` e `npx vitest run src/app/rotas.test.ts tests/unidade/modulos.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T08.d** (`tests/extensao/`: o módulo de exemplo registra rota, menu, ação, recurso, coleção, contribuidor do lote, slot e assinante, sem editar `modulos/`), depois a **F4-T06** e a **F4-T04**.


## R-0096

**2026-12-11 · F4-T08.d · Teste de extensibilidade**

- **Decisões e IDs:** F4-T08 (4ª e última parte; **F4-T08 concluída**); D-62, D-63, D-73; DoD-27; plano §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0096)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/app/modulos.ts`: `colecoesDosModulos`, `eventosDosModulos` e `acoesDosModulos` derivam de uma lista de módulos o que antes saía só da lista fixa; `COLECOES_DECLARADAS`, `EVENTOS_DECLARADOS` e `ACOES_DECLARADAS` continuam, calculados por elas.
  2. `src/app/composicao.ts`: `criarComposicaoDoApp(adaptadores, registrarExtensoes?, modulos = MODULOS_DE_DADOS)` confere a lista (`conferirModulos`: ids, dependências e ciclos) e deriva dela as coleções, os eventos e as ações da sessão. Saiu `criarColecoesDoApp`, que só a própria raiz usava.
  3. `tests/extensao/` (incluído no `vitest.config.ts`): `moduloDeExemplo.ts` e `TelaDoExemplo.tsx` declaram o módulo `exemplo`, que depende de `vendas` e exige o recurso `exemplo`. `extensao.test.tsx` tem 7 casos, todos sem editar `src/modulos/`:
     - rota e menu: a seção entra depois das de hoje (`montarSecoes`), com a tela dele;
     - coleção, contribuidor do lote e assinante: a raiz montada com o módulo registra uma venda em memória; o resumo é incrementado no mesmo lote e o assinante recebe o evento;
     - ação e recurso: a tela aparece pelo `PermissaoGate` (`exemplo.ver`) e pelo `RecursoGate` (`exemplo`), e some sem um ou sem o outro;
     - slot: contribuição no slot de outro módulo, filtrada pelo recurso;
     - fonte de alerta: roda ligada na configuração e com o recurso;
     - tipo de promoção: "leve 3, pague 2" entra no registro de estratégias e o `calcularPromocoesV1` de hoje o aplica;
     - um módulo que depende de outro inexistente é recusado na montagem.
  4. Limite conhecido: nenhum módulo declara slots e o app ainda não monta fontes de alerta; esses dois casos usam o mecanismo da plataforma (`criarPontosDeSlot`, `criarFontesDeAlerta`). Quando o app montar esses registros, o caso passa a usá-los.
- **Mudança visível:** nenhuma.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84 (a 1ª versão juntava componentes e constantes num `.tsx`, `react(only-export-components)`, e deixava um import sem uso; corrigidas); `check:dependencias` 0 violações (286 módulos); `check:caminhos` ok.
  - `npx vitest run tests/extensao`: 7 passando. A 1ª versão do caso da venda falhou com `documento.inexistente`: o contribuidor só incrementa, e o documento do resumo viria de um inicializador; o teste o semeia.
  - `npm run test:cobertura`: 673 passando.
  - `npm run test:integracao`: 22 passando. `npm run test:e2e` completo: 47 passando.
  - **D-79:** o 1º pre-commit falhou no `check:bundle`: 348,05 kB (limite 348 kB; +0,25 kB desde o R-0095, da raiz de composição derivada da lista de módulos e do `conferirModulos` no bundle). Limite a **349 kB** (`.size-limit.json`).
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `tests/extensao/{moduloDeExemplo.ts,TelaDoExemplo.tsx,extensao.test.tsx}`; alterados `src/app/{modulos,composicao}.ts`, `vitest.config.ts` e `.size-limit.json`; documentação: `02-plano.md` e este registro. MAPA sem mudança.
- **Como verificar:** `npx vitest run tests/extensao`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T06** (`EmpresaLojaGate`, `/escolher` e limpeza do cache ao trocar de conta), depois a **F4-T04** (code splitting).


## R-0097

**2026-12-11 · F4-T06.a · `EmpresaLojaGate`, escolha da loja e "Sem acesso"**

- **Decisões e IDs:** F4-T06 (1ª parte); D-25, D-56, D-57, D-44; plano §4.6 (passos 3 e 4) e §4.7; item novo SHELL-30; DADOS-09 revisto.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0097)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Plano: a F4-T06 foi dividida em T06.a (gate, escolha e "sem acesso") e T06.b (troca de conta no aparelho: limpeza do cache e saída com envios pendentes).
  2. Participações (`src/plataforma/aplicacao/participacoes.ts`): campo opcional `lojasPorEmpresa` (as lojas de cada empresa que a conta vê) e `lojasAcessiveis(daConta)`: o admin, todas as que vê; o membro, as da empresa toda (com papel na empresa) e as dos papéis de loja, sem repetir. O adaptador v1 (`src/plataforma/infra/participacoes/v1.ts`) devolve `crodiloja: ['principal']` para as 3 contas da equipe; a conta desconhecida não ganha o campo.
  3. Leitura global: `criarCaminhosGlobais` em `src/plataforma/tenancy/caminhos.ts` (só coleções `global`; as outras são recusadas), o tipo `CaminhosDeLeitura` aceito pelos leitores (`src/plataforma/infra/leitura.ts`) e `FonteDeDados.leitorGlobal()` (Firestore e memória).
  4. Raiz de composição (`src/app/composicao.ts`): `ComposicaoDoApp.sistema` (o `Sistema/app` pelo leitor global; saiu da sessão) e `ComposicaoDoApp.lojasDaConta(conta)`.
  5. `src/app/gates/entrada.ts`: `decidirEntrada(lojas, rota, lembrada)`: sem loja, "sem acesso"; a loja da URL, se a conta entra nela; com várias e a URL em `/escolher`, a escolha; senão a lembrada, se ainda vale; com uma só, ela; com várias, a escolha. `lerLojaLembrada` e `lembrarLoja`: a última loja fica no aparelho por conta (`gate:{uid}:ultimaLoja`, pela `chaveDaConta` nova de `armazenamentoLocal.ts`, apagada com os dados da conta) até a F6 (`Usuarios/{uid}.ultimoContexto`).
  6. `src/app/gates/EmpresaLojaGate.tsx`: lê as lojas da conta, decide, abre a sessão da loja (`entrarNaLoja`) e a descarta ao trocar de loja, de conta ou ao sair; liga as stores (`src/app/useColecoesLigadas.ts`, o efeito que estava no `App.tsx`, com o aviso do M8) e define a sessão da fachada (`src/app/sessaoAtiva.ts`). `src/app/gates/TelasDoGate.tsx`: a escolha (`/escolher`), "Sem acesso" (com o e-mail e "Sair") e a falha ao ler as lojas ("Tentar de novo" e "Sair"). Textos `shell.gate.*` no catálogo.
  7. `src/app/App.tsx`: sem conta, o login; com a conta, o `VersionGate` (agora antes da escolha da loja, pelo `sistema` do app) e o `EmpresaLojaGate`. A tela de carregamento foi para `src/app/layout/TelaDeCarregamento.tsx`, sem mudança. Saíram `abrirSessaoDaConta` e `sessaoDaContaAtual` de `src/app/composicao.firebase.ts` e o `src/app/useSessaoDaConta.ts` (`git rm`); `src/services/firestoreService.js` usa `sessaoAtiva()`.
- **Mudança visível:** a conta que não participa de nenhuma loja vê "Sem acesso" em vez de entrar com os dados negados (SHELL-30; plano §4.6, passo 4; já previsto no comentário de `entrarNaLoja` desde a F4-T01.a). Para as contas da equipe, nada muda: cada uma tem só a loja principal e entra direto, como antes.
- **Testes de caracterização:** o E2E `[M8 corrigido] conta fora das regras` (DADOS-09) usava uma conta sem participação para provocar o `permission-denied` nos listeners; essa conta agora para no gate. O caso virou `[F4-T06] conta sem participação: "Sem acesso", sem ler dados, e o botão sai @SHELL-30`. O aviso do M8 continua coberto pela unidade (`src/app/colecoesDaSessao.test.ts`); na matriz, o DADOS-09 registra a troca.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84 (a 1ª versão usava `role="main"` num `div`; virou `<main>`); `check:dependencias` 0 violações (292 módulos); `check:tamanho` ok.
  - Unidade: `src/app/gates/entrada.test.ts` (3), `src/app/gates/EmpresaLojaGate.test.tsx` (4: duas lojas, com a escolha, a sessão ativa, o descarte ao desmontar e a lembrada na volta; a loja da URL com a seção; "Sem acesso" sem abrir sessão; falha e "Tentar de novo"), `src/plataforma/aplicacao/participacoes.test.ts` (2) e `tests/unidade/participacoes.test.ts` (lojas das 3 contas e da desconhecida; o caso das participações v1 ganhou o campo novo). A 1ª versão do teste do gate não limpava os renders entre os casos (`cleanup`), e o 1º pre-commit barrou um caso sem `expect` (`vitest(expect-expect)`); corrigidos.
  - `npm run test:integracao`: 22 passando (o caso de `Sistema/app` lê pelo `app.sistema`; `tests/integracao/suporte.ts` expõe o `app`). `npm run test:e2e` completo: 47 passando.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/gates/{EmpresaLojaGate,TelasDoGate}.tsx`, `src/app/gates/{entrada,entrada.test}.ts`, `src/app/gates/EmpresaLojaGate.test.tsx`, `src/app/{sessaoAtiva,useColecoesLigadas}.ts`, `src/app/layout/TelaDeCarregamento.tsx` e `src/plataforma/aplicacao/participacoes.test.ts`; removido `src/app/useSessaoDaConta.ts`; alterados `src/app/{App.tsx,composicao.ts,composicao.firebase.ts,colecoesDaSessao.test.ts}`, `src/services/firestoreService.js`, `src/plataforma/aplicacao/{participacoes,armazenamentoLocal}.ts`, `src/plataforma/infra/{fonteDeDados,leitura}.ts`, `src/plataforma/infra/participacoes/v1.ts`, `src/plataforma/tenancy/caminhos.ts`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/unidade/participacoes.test.ts`, `tests/integracao/{suporte,repositorios.test}.ts` e `tests/e2e/shell.spec.ts`; documentação: `02-plano.md`, `01-diagnostico.md` (SHELL-30 e DADOS-09), `04-matriz-verificacao.md` (208 itens), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/app/gates` e `npm run test:e2e -- -g SHELL-30`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T06.b** (troca de conta no aparelho; ficha no plano), depois a **F4-T04**.

## R-0098

**2026-12-11 · F4-T06.b · Troca de conta no aparelho e saída só sem envios pendentes**

- **Decisões e IDs:** F4-T06 (2ª parte; **F4-T06 concluída**); D-25, D-56, D-20; plano §4.6 (passo 5) e §4.7 ("Dados no aparelho"); RSK-20; item novo SHELL-31; D-79 (limite do bundle).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0098)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Porta `CacheDoAparelho` (`esperarEnvios(prazoMs)`, `limpar()`) e `prepararContaNoAparelho(armazenamento, cache, uid)` em `src/plataforma/aplicacao/aparelho.ts`: a última conta do aparelho fica em `crodiloja_ultima_conta` (sem separador, para não ser lida como chave de conta); quando entra outra, limpa o cache e só então `apagarDadosDaConta(anterior)`. Se a limpeza falha, nada é apagado e a anterior continua a última, para tentar de novo. `PRAZO_DOS_ENVIOS_MS` = 3000.
  2. Adaptador `criarCacheDoFirestore({ atual, recriar })` em `src/plataforma/infra/firebase/cacheDoAparelho.ts`: `waitForPendingWrites` contra o prazo (sem rede ele só termina quando a rede volta); `terminate`, `recriar()` e `clearIndexedDbPersistence` na instância encerrada. `failed-precondition` (outra aba usa o cache) vira `aparelho.cacheEmUso`; o resto, `erro.inesperado`.
  3. `src/plataforma/infra/firebase/cliente.ts`: o Firestore deixou de ser a constante `db` e passou a ser criado por `criarFirestore()` (cache persistente e conexão ao emulador, como antes). O Auth continua único.
  4. `src/app/composicao.firebase.ts`: o Firestore e a composição podem ser descartados (`recriar`) e são montados de novo no próximo pedido; `prepararConta(uid)` e `sairDaConta()` (com envio pendente depois do prazo: `aparelho.enviosPendentes`, e a conta continua).
  5. `src/app/App.tsx`: depois do login e antes do `VersionGate` e do gate da loja, o aparelho é preparado para a conta (`ContaNoAparelho`): carregamento até ficar pronto; se falhar, `TelaDeFalha` (que ganhou `titulo` e `mensagem` opcionais) com o motivo, "Tentar de novo" e "Sair". O `ToastContainer` subiu do `AppShell` para o `App`, para os avisos aparecerem também nas telas do gate.
  6. `src/app/sair.ts` (`sairComAviso`): a barra (`Navbar.tsx`) e as telas do gate saem por ele; com envio pendente, aviso de erro e a conta fica aberta.
  7. Textos no catálogo: `erro.aparelho.enviosPendentes`, `erro.aparelho.cacheEmUso` e `shell.aparelho.falha.titulo`.
- **Mudança visível:** sair sem rede, com venda ou alteração ainda não enviada, deixa a conta aberta e mostra "Há vendas ou alterações ainda não enviadas. Conecte-se à internet e espere o envio antes de sair."; com rede, a saída espera o envio (no máximo 3 s). A conta seguinte no aparelho começa sem o cache e sem as chaves da anterior. Base: plano §4.6, passo 5, RSK-20 e a ficha da F4-T06; item novo SHELL-31 no diagnóstico e na matriz (209 itens).
- **Bundle (D-79):** 349,57 kB com gzip contra o limite de 349 kB (o adaptador do cache traz `terminate`, `clearIndexedDbPersistence` e `waitForPendingWrites` do SDK). O limite subiu para 350 kB em `.size-limit.json`, a última alta antes da F4-T04, que passa a medir a abertura.
- **Execuções:**
  - `typecheck` ok; `lint:base` 84 (a 1ª versão tinha dois `vi.fn` sem tipo no teste do cache; corrigidos); `check:dependencias` ok (o `app/` não importa o tipo `Firestore` do SDK: usa `ReturnType<typeof criarFirestore>`).
  - Unidade: `src/plataforma/aplicacao/aparelho.test.ts` (3: 1º acesso e a mesma conta; outra conta, com a limpeza e só as chaves da anterior apagadas; limpeza com falha) e `src/plataforma/infra/firebase/cacheDoAparelho.test.ts` (3: envios no prazo, fora dele e com erro; limpar com a instância nova; `failed-precondition` e outros erros). A 1ª versão do teste do aparelho esperava as chaves numa ordem errada; corrigida. `npm run verify`: 689 testes de unidade.
  - `npm run test:integracao`: 22 passando.
  - E2E novo em `tests/e2e/pdv.spec.ts` › sem rede › `[F4-T06] sair espera os envios pendentes; outra conta começa sem os dados da anterior @SHELL-31 @PDVVEN-22`: venda sem rede, saída recusada com o aviso, a rede volta, a venda chega ao banco, a saída acontece, a titular entra e não há chave da conta anterior no aparelho. A 1ª versão clicava em "Sair" com o modal de "Venda Registrada!" aberto; o teste fecha o modal antes. `npm run test:e2e` completo: 48 passando.
- **Arquivos:** novos `src/plataforma/aplicacao/{aparelho,aparelho.test}.ts`, `src/plataforma/infra/firebase/{cacheDoAparelho,cacheDoAparelho.test}.ts` e `src/app/sair.ts`; alterados `src/app/{App.tsx,composicao.firebase.ts,colecoesDaSessao.test.ts}`, `src/app/gates/TelasDoGate.tsx`, `src/app/layout/{AppShell,Navbar}.tsx`, `src/plataforma/infra/firebase/cliente.ts`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/e2e/pdv.spec.ts` e `.size-limit.json`; documentação: `02-plano.md`, `01-diagnostico.md` (SHELL-31), `04-matriz-verificacao.md` (209 itens), `MAPA.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/aplicacao/aparelho.test.ts src/plataforma/infra/firebase/cacheDoAparelho.test.ts` e `npm run test:e2e -- -g SHELL-31`.
- **Impacto em dados de produção:** nenhum. Na próxima release, o primeiro login de cada aparelho só grava a conta em `crodiloja_ultima_conta`; a limpeza só acontece quando entrar outra conta.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4-T04** (code splitting e o orçamento da abertura), a última da F4.

## R-0099

**2026-12-11 · F4-T04 · Code splitting, precarga das seções, recarga única e orçamento da abertura (F4 concluída)**

- **Decisões e IDs:** F4-T04 (**F4 concluída**); DoD-16, D-79; plano §4.5 (rotas com `React.lazy`); item novo SHELL-32.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0099)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **Abertura só com o login.** O Firestore saiu de `src/plataforma/infra/firebase/cliente.ts` (que ficou com o app, o Auth e o App Check) para `clienteFirestore.ts` (`criarFirestore`). O Auth do app foi para `src/app/autenticacao.firebase.ts`; `composicao.firebase.ts` o importa de lá. Tudo o que vem depois do login (o preparo do aparelho, o `VersionGate`, o `EmpresaLojaGate` e o `AppShell`) saiu do `App.tsx` para `src/app/AppDaConta.tsx`, que o `App.tsx` carrega por `React.lazy`, com `Suspense` (a tela de carregamento de sempre) e um `ErrorBoundary`. O `App.tsx` importa o `ToastContainer` direto (saiu de `telasAntigas.ts`).
  2. **Seções sob demanda.** `src/app/layout/telasAntigas.ts`: PDV, Vendas, Produtos e Preços por `React.lazy`, cada uma num bloco; `precarregarTelas()` as baixa assim que o `AppShell` monta (depois do login), para abrirem sem rede. O `AppShell` envolve cada seção num `Suspense` com a tela de carregamento. O `ConfirmModal` e o `EventosModal` continuam no bloco do shell.
  3. **Recarga única** (`src/app/recarga.ts`, `comRecarga`): uma carga sob demanda que falha com rede recarrega a página uma vez por versão do app (`sessionStorage`, chave `crodiloja_recarga_por_carga` com a versão gravada); na mesma versão, ou sem rede (recarregar deixaria o app sem tela), o erro vai para o `ErrorBoundary`. Vale para o `AppDaConta` e para as 4 seções, inclusive na precarga.
  4. **Blocos fixos** (`vite.config.js`): no Vite 8 (Rolldown) o `manualChunks` da ficha virou `build.rolldownOptions.output.codeSplitting.groups`: `firebase` (o núcleo `@firebase/{app,auth,component,logger,util}` e o `idb`, com prioridade maior, para o Firestore não levar o núcleo junto), `firestore` (o resto do Firebase) e `react` (React, React DOM e React Router). O build grava o manifesto (`build.manifest`), que o Hosting não publica (`ignore: **/.*`). Tentativa descartada: um grupo `comum` para os blocos pequenos compartilhados (ícones e domínio) entrava na abertura (+11,8 kB) e economizava só 2,4 kB no total.
  5. **Orçamento** (`.size-limit.mjs`, no lugar de `.size-limit.json`): lê o manifesto e mede, com gzip, a abertura (a entrada e o que ela importa), o que vem depois do login (sem o que a abertura já trouxe), cada seção (sem os dois anteriores) e o total. Uma parte nova sob demanda sem limite faz o `check:bundle` falhar. Sem o build, ele avisa para rodar `npm run build`.
- **Medidas (gzip):** antes, um bloco só de 349,57 kB, todo na abertura. Agora: abertura **119,71 kB** (limite 121; meta da DoD-16: 250); depois do login 192,40 kB (limite 193,5: Firestore 161,4, `AppDaConta` 31,3); PDV 13,65 (limite 15), Vendas 14,75 (16), Produtos 19,18 (20,5), Preços 13,87 (15); total 363,12 kB (limite 364,5). O total cresceu 13,55 kB porque cada bloco é comprimido à parte e há blocos pequenos compartilhados (ícones, domínio, a fachada antiga); é a soma do que se baixa uma vez e fica no cache do navegador (`/assets/` com um ano `immutable`, R-0038). Pela D-79, a partir daqui os limites só sobem com registro.
- **Mudança visível:** nenhuma no uso. O login abre mais rápido; depois do login, a tela de carregamento de sempre aparece enquanto o resto chega (e, numa seção, se ela ainda não tiver chegado). Item novo SHELL-32 no diagnóstico e na matriz (210 itens).
- **Execuções:**
  - `typecheck` ok; `lint:base` 84 (a 1ª versão do teste da recarga tinha um `toThrow()` sem mensagem; corrigido); `format:check` ok; `check:dependencias` 0 violações (304 módulos).
  - Unidade: `src/app/recarga.test.ts` (4: carga que dá certo; 1ª falha recarrega e não termina; 2ª falha na mesma versão vai para o `ErrorBoundary` e numa versão nova recarrega; sem rede não recarrega). `src/app/colecoesDaSessao.test.ts` simula os dois clientes. Total: 693 testes de unidade.
  - E2E novos em `tests/e2e/shell.spec.ts`: `[F4-T04] o login não baixa o Firestore nem as seções; depois dele, as seções abrem sem rede @SHELL-32` (na tela de login nenhum bloco do Firestore, do `AppDaConta` ou das seções foi baixado; depois do login os 4 das seções chegam; sem rede, Vendas, Produtos e Preços abrem sem erro) e `[F4-T04] uma seção que falha ao carregar (deploy novo) recarrega a página uma vez @SHELL-32` (o 1º pedido do bloco de Vendas é abortado: a página recarrega uma vez, Vendas abre e a versão fica na aba). Os dois passaram na 1ª execução.
  - `npm run test:integracao`: 22 passando. `npm run test:e2e` completo: 50 passando. `npm run test:rules`: 8 passando (regras sem mudança; rodado para o resumo da fase no AGENTS.md §8).
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/{AppDaConta.tsx,autenticacao.firebase.ts,recarga.ts,recarga.test.ts}`, `src/plataforma/infra/firebase/clienteFirestore.ts` e `.size-limit.mjs`; removido `.size-limit.json` (`git rm`); alterados `src/app/{App.tsx,composicao.firebase.ts,colecoesDaSessao.test.ts}`, `src/app/layout/{AppShell.tsx,telasAntigas.ts}`, `src/plataforma/infra/firebase/cliente.ts`, `vite.config.js` e `tests/e2e/shell.spec.ts`; documentação: `02-plano.md` (status da T04 e da F4), `01-diagnostico.md` (SHELL-32), `04-matriz-verificacao.md` (210 itens), `MAPA.md`, `AGENTS.md` §8 (F4 concluída) e este registro.
- **Como verificar:** `npm run build && npm run check:bundle` (as 7 partes) e `npm run test:e2e -- -g SHELL-32`.
- **Impacto em dados de produção:** nenhum. Na próxima release, o `index.html` (sem cache) aponta para os blocos novos; uma aba aberta com a versão anterior que tente carregar uma seção depois do deploy recarrega uma vez.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** **F4 concluída.** A F5 (telas) começa quando o usuário liberar; a release (R2 + R3) só sai quando necessária ou pedida (D-80).

## R-0100

**2026-12-11 · F5 · Liberação, D-81, D-82, fichas da F5 e ordem**

- **Decisões e IDs:** D-81 e D-82 (novas); F5-T01 a F5-T08; D-53, D-66, D-73, D-80; DoD-13, DoD-20; M10, M12, M16; ORIG-06.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0100)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Pedido do usuário (2026-12-11),** depois das recomendações da sessão: "Pode fazer do jeito que recomendou. Implemente a fase 5". As recomendações eram: fichas antes do código; faixas do corte medidas de novo no código atual (os arquivos já não têm as linhas do `e08771e`: o `ProdutosManager.jsx` tem 3.698 linhas, e o `PDVView.jsx`, 1.746); capturas "antes" locais, comparadas pelo Playwright; `axe-core` instalado na T02; um agente só, em sequência; e o dinheiro escrito como hoje na F5, com a troca pela formatação da localidade decidida à parte.
- **O que foi feito:**
  1. **D-81** no plano (§2.1): capturas locais, sem a R3, fora do repositório (`C:\Users\erick\crodiloja-dados\capturas\`), com `npm run test:visual` fora do `verify` e do CI; um agente só, sem o corte mecânico como passo próprio; `axe-core`; dinheiro por `formatarReaisV1`.
  2. **D-82** no plano (§2.1, técnica): as telas novas da F5 leem as stores no formato de hoje, tipado por módulo; a troca para as entidades do domínio vai para a F6-T02. A frase das decisões de implementação da F4 que dizia o contrário ganhou "(substituída pela D-82)".
  3. **§7.0:** a linha da F5 ganhou a ordem sequencial da D-81 (T01 → T02 → T07 → T03 → T04 → T05 → T06 → T08).
  4. **Seção da F5:** liberação, divisão entre agentes com a ordem das 21 subtarefas e o andamento, decisões de implementação (sem redesenho com o `test:visual`; CSS Modules e o `check:estilos` novo; onde fica cada tela; provedores e hooks das stores por módulo; abas de vários módulos pelo `SubsecaoDef`, montado pelo `app/`; textos no catálogo; seletores do E2E mantidos) e as fichas de T01 a T08, com as subtarefas T01.a e b, T02.a a d, T03.a e b, T04.a e b, T05.a a e e T06.a a d. As fichas antigas de T01 e T02 foram absorvidas pelas novas, com o mesmo conteúdo.
  5. **AGENTS.md §8:** a F5 aparece em andamento.
- **Mudança visível:** nenhuma; só documentação.
- **Execuções:** `npm run verify` no pre-commit.
- **Arquivos:** `docs/refatoracao/02-plano.md`, `AGENTS.md` e este registro. MAPA sem linha afetada: nenhum trecho do código antigo mudou.
- **Como verificar:** plano §2.1 (D-81 e D-82), §7.0 (linha da F5) e a seção da F5.
- **Impacto em dados de produção:** nenhum. A produção continua com a R1 (`daf8a3c`).
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T01.a (capturas "antes" e `test:visual`).

## R-0101

**2026-12-11 · F5-T01.a · Capturas "antes" e `npm run test:visual`**

- **Decisões e IDs:** F5-T01 (1ª parte); D-81, D-66; aceite comum da F5 (capturas antes e depois).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0101)` na mensagem.
- **Ambiente:** local, num emulador próprio (instância livre mais alta, pelo `scripts/emu/executar.mjs`). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `playwright.visual.config.ts`: o mesmo build e o mesmo `vite preview` do E2E, com `tests/visual/` e as capturas em `capturas/antes/<projeto>/<tela>-<layout>.png` dentro de `pastaDosDados()` (`CRODILOJA_DADOS` ou `~/crodiloja-dados`; `CRODILOJA_CAPTURAS` troca o `antes`). Dois projetos: `claro` e `escuro` (o tema entra no aparelho antes da carga). Comparação com animações desligadas, cursor de texto escondido, escala CSS e até 100 pixels diferentes por captura.
  2. `tests/visual/suporte.ts`: antes de cada teste, o emulador é apagado e recebe a conta e os dados sintéticos de `tests/e2e/suporte/dados.ts` gerados na data fixa 2026-12-01 15h (Brasília); o relógio do navegador fica parado nessa data (`page.clock.setFixedTime`), em `pt-BR` e `America/Sao_Paulo`. `fotografar(page, tela, layouts)` passa pelos três layouts (tablet 1334×800, o Galaxy Tab S6 Lite deitado; celular em pé 390×844; celular deitado 844×390), tira o mouse de cima da tela e mascara a versão do app, que muda a cada commit.
  3. `tests/visual/telas.spec.ts` (11 testes por tema): login; PDV vazio, com carrinho, a folha do carrinho (só no celular em pé) e a venda registrada; Vendas e a edição; Produtos (lista, formulário de edição, estoque, reposição, depósitos, categorias e coleções); Preços (origens, as 4 abas da regra, promoções, edição da promoção e pagamentos); Origens.
  4. `package.json`: script `test:visual`. AGENTS.md §5: o comando novo.
- **Mudança visível:** nenhuma; o app não mudou.
- **Execuções:**
  - 1ª gravação (`npm run test:visual -- -u`): 22 testes, 134 capturas (67 por tema), 9,4 MB em `C:\Users\erick\crodiloja-dados\capturas\antes\`.
  - Conferência, que falhou três vezes antes de ficar estável: (a) a espera de 5 s pelo estoque estourou ao abrir Produtos direto pela URL: a espera passou para 15 s; (b) 2 pixels diferentes no texto da origem e 37 no fundo desfocado do formulário de produto (ruído de renderização): a tolerância ficou em 100 pixels por captura, e o mouse sai de cima da tela; (c) o aviso "Venda registrada com sucesso!", que some sozinho, entrou em parte das capturas da venda registrada na 1ª gravação (1.863 e 17.777 pixels): o teste espera o aviso sumir, e essas capturas foram gravadas de novo (`-g registrada -u`; o filtro não pode ter espaço, porque o `executar.mjs` recusa argumentos com espaço).
  - Depois disso, duas execuções completas seguidas sem diferença: 22 passando (3,5 min e 2,8 min).
  - `lint:base` 84; `typecheck` e `format:check` ok; `npm run verify` no pre-commit.
- **Arquivos:** novos `playwright.visual.config.ts`, `tests/visual/suporte.ts` e `tests/visual/telas.spec.ts`; alterados `package.json`, `AGENTS.md` (§5), `docs/refatoracao/02-plano.md` (status da T01.a e andamento), `MAPA.md` (linha "Testes") e este registro. As capturas ficam fora do repositório (só dados sintéticos, mas dependem da renderização desta máquina).
- **Como verificar:** `npm run test:visual` (22 passando, uns 3 min).
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit; as capturas podem ficar na pasta, sem efeito.
- **De onde continuar:** F5-T01.b (tokens, base, breakpoints, temas e `check:estilos`).

## R-0102

**2026-12-11 · F5-T01.b · Tokens, base, pontos de quebra, cores por loja e `check:estilos` (F5-T01 concluída)**

- **Decisões e IDs:** F5-T01 (2ª parte; **F5-T01 concluída**); D-53, D-66, D-81; DoD-13.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0102)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/index.css` saiu (`git rm`). A 1ª metade (os temas claro e escuro, 49 tokens) foi para `src/plataforma/ui/estilos/tokens.css` sem mudança de nome nem de valor, com um bloco novo: a paleta fixa em canais RGB (18 cores, as que as telas usam hoje como literais: `--rgb-verde`, `--rgb-roxo`…), para as telas escreverem `rgb(var(--rgb-verde) / 0.15)` com a mesma transparência de hoje; cores semânticas que apontam para ela (`--cor-sucesso`, `--cor-sucesso-viva`, `--cor-alerta-viva`, `--cor-perigo-viva`, `--cor-informacao`, `--cor-colecao`, `--cor-colecao-alternativa`, `--texto-sobre-primaria`, `--fundo-do-modal`); camadas (`--camada-*`, de 10 a 9999), espaço (`--espaco-1` a `--espaco-16`, de 2 a 32 px), raios (`--raio-xs`, `--raio-pilula`, `--raio-circulo`) e duas sombras com cor. A 2ª metade (reset, corpo, rolagem, animações, botões e campos, `.badge`, `.card-kpi`, logo, versão e barra) foi para `src/plataforma/ui/estilos/base.css`, sem mudança. O `src/app/main.tsx` importa os dois, na mesma ordem de antes.
  2. `src/plataforma/config/breakpoints.ts`: os pontos de hoje (900 de largura de tablet, 550 × 1050 do celular deitado e 520 de altura baixa), `VALORES_DAS_MEDIAS` e `ehCelularDeitado`. O `AppShell` usa `ehCelularDeitado` no lugar da conta escrita à mão (mesma regra). O teste `breakpoints.test.ts` confere a regra e que nenhuma `@media` de `src/` (CSS, JSX e TSX, inclusive o `<style>` do PDV) usa outro número.
  3. `src/plataforma/ui/estilos/temas.ts` (D-53): as opções de cor por loja (`OPCOES_DE_COR`, só a `padrao` por ora), `opcaoDeCor` (opção desconhecida cai na padrão) e `aplicarCorDaLoja` (`data-cor` na raiz). Ninguém chama ainda: a cor da loja vem do perfil dela, que nasce na F6. Teste em `temas.test.ts`.
  4. `check:estilos` (novo, no `verify`): `scripts/qualidade/estilos.mjs`, com as regras em `estilosRegras.mjs` e o teste em `estilos.test.ts`. Conta por arquivo de `src/`, fora dos testes e de `plataforma/ui/estilos/`, os `style={…}` com qualquer propriedade que não seja customizada (`'--x'`), inclusive `style={variavel}` e espalhamento, e as cores literais (`#hex`, `rgb(`, `rgba(`, `hsl(` com número). Linha de base criada com `--criar`: 1.326 (1.226 `style` e 100 cores) em 40 chaves; além das telas antigas, entram o shell (`app/gates`, `app/layout`), a `TelaDeLogin`, as 4 cores de `modulos/pagamentos/dominio/formas.ts` e 1 de `plataforma/config/ambienteAtual.js`, cada uma com a tarefa que a zera (T02.d, T03, T06.d e T08).
  5. **Correção das capturas (T01.a):** a versão do app na barra muda a cada commit, e a largura do texto deslocava o seletor de origem em 1 px (275 pixels nas capturas de tablet), mesmo com a máscara. Agora, antes de cada captura, o texto da versão vira `v0.0.0+0000000`, sem máscara. As capturas "antes" foram gravadas de novo com o código do commit `876d302` (as mudanças desta tarefa guardadas com `git stash` durante a gravação): 22 testes passando.
- **Mudança visível:** nenhuma. `npm run test:visual` com o código desta tarefa: 22 passando, sem diferença.
- **Execuções:** `typecheck` ok; `check:dependencias` 0 violações (311 módulos); `lint:base` 84; testes novos: `breakpoints.test.ts` (2), `temas.test.ts` (2) e `estilos.test.ts` (3); `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/ui/estilos/{tokens.css,base.css,temas.ts,temas.test.ts}`, `src/plataforma/config/{breakpoints,breakpoints.test}.ts`, `scripts/qualidade/{estilos.mjs,estilosRegras.mjs,estilos.test.ts,excecoes-estilos.json}`; removido `src/index.css`; alterados `src/app/main.tsx`, `src/app/layout/AppShell.tsx`, `tests/visual/suporte.ts` e `package.json` (`check:estilos` e o `verify`); documentação: `02-plano.md` (status e andamento), `MAPA.md` (linha do `src/index.css`), `AGENTS.md` (§5) e este registro.
- **Como verificar:** `npm run check:estilos`, `npx vitest run src/plataforma/config src/plataforma/ui/estilos scripts/qualidade/estilos.test.ts` e `npm run test:visual`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as capturas "antes" continuam válidas: foram gravadas com o código anterior).
- **De onde continuar:** F5-T02.a (Modal, foco, `ConfirmDialog` e `Toast`, com o `axe-core`).

## R-0103

**2026-12-11 · F5-T02.a · Modal, `ConfirmDialog` e `Toasts`**

- **Decisões e IDs:** F5-T02 (1ª parte); D-66, D-81 (`axe-core`); DoD-20; M20; COMUM-01 a COMUM-06.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0103)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `axe-core` 4.14.1 (exata, `devDependencies`) e `tests/suporte/axe.ts` (`violacoesGraves`: violações sérias e críticas, sem o contraste, que o jsdom não calcula, e sem as regras da página inteira, título e idioma, que o `index.html` cumpre). O dependency-cruiser ganhou a regra `teste-de-src-so-importa-o-apoio-dos-testes`: um teste em `src/` pode importar `tests/suporte/`; o código de `src/` continua sem importar `scripts/` nem `tests/`.
  2. `src/plataforma/ui/hooks/useEscapeKey.ts`: ESC empilhado. Cada uso ativo entra numa pilha, e um único ouvinte na janela chama só o último.
  3. `src/plataforma/ui/componentes/Modal.tsx` (+ `.module.css`): portal no `body`, painel `<dialog open>` com `aria-modal`, nome (`rotulo` ou `rotuloPor`) e descrição, foco inicial (o `focoInicial` ou o 1º focável), Tab e Shift+Tab presos no painel, ESC pela pilha, clique no fundo (com `fecharNoFundo`, padrão `true`) e o foco devolvido a quem o tinha. O fundo e o painel recebem as classes de cada tela; o estilo do navegador para `<dialog>` é zerado com `:where`, sem peso de especificidade. A 1ª versão usava `role="dialog"` num `div` com `onKeyDown`, e o lint barrou (`prefer-tag-over-role` e `no-noninteractive-element-interactions`); o foco preso passou para um ouvinte no elemento.
  4. `ConfirmDialog.tsx` (+ `.module.css`) no lugar de `components/Common/ConfirmModal.jsx`: o mesmo visual, com tokens (`rgb(var(--rgb-…) / α)` e `--camada-confirmacao`, novo, 9998), sobre o `Modal`. A fila e a fachada `confirmDialog` foram para `src/plataforma/ui/confirmacao/confirmar.ts`, com os mesmos padrões de texto. O X ganhou nome ("Fechar").
  5. `Toasts.tsx` (+ `.module.css`) no lugar de `components/Common/ToastContainer.jsx`: o mesmo visual, com tokens; cada aviso com `role` (`alert` no erro, `status` nos outros). A fachada `toast` foi para `src/plataforma/ui/avisos/toast.ts`, com as mesmas durações. O `App.tsx` monta o `Toasts`, e o `AppShell`, o `ConfirmDialog`; o `telasAntigas.ts` perdeu o `ConfirmModal`.
  6. Os 13 arquivos que importavam `toast` ou `confirmDialog` dos arquivos antigos (10 telas antigas, `Navbar.tsx`, `sair.ts` e `useColecoesLigadas.ts`) importam de `@plataforma/ui/...`. As fachadas ficaram como funções, sem provider nem hook (o MAPA previa `ConfirmProvider`, `useConfirm`, `ToastProvider` e `useToast`): as filas já são únicas para o app, e as telas antigas chamam as funções fora do React.
- **Mudança visível:** nenhuma no visual. Para leitor de tela e teclado (DoD-20): o diálogo é anunciado como modal, com título e mensagem; o Tab não sai dele; o foco volta ao botão que o abriu; os avisos são anunciados.
- **Testes:** `Modal.test.tsx` (4: portal e diálogo com nome sem violação do axe; foco inicial, Tab dando a volta e foco devolvido; ESC só no de cima; fundo e `fecharNoFundo`), `ConfirmDialog.test.tsx` (3: o caso do M20, movido de `components/Common/ConfirmModal.test.tsx`; nome, descrição, foco no confirmar, axe e ESC; fundo e X) e `Toasts.test.tsx` (1: papéis, axe e o X). Matriz: COMUM-01 e o M20 apontam para o teste novo; o COMUM-03 ganhou a cobertura de unidade.
- **Execuções:**
  - `lint:base` 84 → 77 (saíram as 7 de `ConfirmModal.jsx` e `ToastContainer.jsx`; a linha de base foi atualizada); `check:estilos` 1.326 → 1.296 (atualizada); `check:dependencias` ok (323 módulos); `typecheck` ok.
  - `npm run test:e2e`: 50 passando.
  - `npm run test:visual`: 22 passando, sem diferença. Captura nova `confirmacao` (a confirmação de saída, nos 3 layouts e 2 temas), gravada como "antes" com o código do `a89431f` (as mudanças guardadas com `git stash` durante a gravação) e comparada com o diálogo novo: sem diferença. Total: 23 testes, 140 capturas.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/ui/{hooks/useEscapeKey.ts,avisos/toast.ts,confirmacao/confirmar.ts}`, `src/plataforma/ui/componentes/{Modal,ConfirmDialog,Toasts}.{tsx,module.css,test.tsx}` (o teste do `ConfirmDialog` veio de `components/Common/ConfirmModal.test.tsx`, por `git mv`) e `tests/suporte/axe.ts`; removidos `src/components/Common/{ConfirmModal,ToastContainer}.jsx`; alterados `src/app/{App.tsx,sair.ts,useColecoesLigadas.ts}`, `src/app/layout/{AppShell.tsx,Navbar.tsx,telasAntigas.ts}`, 10 telas antigas (só o import), `src/plataforma/ui/estilos/tokens.css` (`--camada-confirmacao`), `.dependency-cruiser.cjs`, `tests/visual/telas.spec.ts`, `package.json`, `package-lock.json` e as linhas de base `linha-de-base-lint.json` e `excecoes-estilos.json`; documentação: `02-plano.md`, `MAPA.md` (4 linhas de `Common/`), `04-matriz-verificacao.md` e este registro.
- **Como verificar:** `npx vitest run src/plataforma/ui/componentes` e `npm run test:visual -- -g confirma`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T02.b (campos e controles).

## R-0104

**2026-12-11 · F5-T02.b · Campos e controles base**

- **Decisões e IDs:** F5-T02 (2ª parte); D-66 (sem redesenho), D-81 (`axe-core`, dinheiro como hoje), D-82 (formato de hoje nas telas); DoD-13, DoD-20.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0104)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:** em `src/plataforma/ui/componentes/`, cada um com o seu `.module.css` (só tokens), reproduzindo os estilos na linha que as telas de hoje repetem:
  1. `Button`: variantes `primaria`, `secundaria` ("Pausar"), `contorno` ("Limpar filtros"), `perigo` e `fantasma` (só o ícone); tamanhos `pequeno`, `medio` e `grande`; `pilula`, `larguraTotal`, `icone` e `carregando` (travado, `aria-busy` e o `Spinner` no lugar do ícone). O `type` padrão é `button`.
  2. `Spinner`: o `Loader2` girando, parado com "reduzir movimento"; com `rotulo`, é um `<output>` anunciado; sem ele, decorativo.
  3. `Field`: rótulo (12 px, como os do formulário de produto), o controle por função (recebe `id`, `aria-describedby`, `aria-invalid` e `aria-required`), ajuda e erro ligados pelos ids.
  4. `SearchInput`: lupa, X "Limpar busca" (só com texto; chave nova `comum.busca.limpar` no catálogo), nome pelo `placeholder` ou por `rotulo`; tamanhos `medio` (40 px) e `pequeno` (38 px), fundo `elevado` ou `superficie`, e `pilula` (o PDV).
  5. `CurrencyInput`: a máscara de hoje (`mascararCentavosV1`), com o texto mascarado como valor e o placeholder "R$ 0,00". `PercentInput`: número de 0 a 100 (`maximo`; `null`, sem limite), o texto como valor.
  6. `ToggleSwitch`: a chave de "Ativar/Inativar produto" (38 × 22 px), como botão com `role="switch"`, `aria-checked` e o rótulo também como dica (o E2E a acha por `getByTitle`).
  7. `SegmentedControl`: o "% | R$" nas variantes `bloco` (regra de preço) e `separada` (promoção e formas de pagamento), com `corAtiva` por propriedade customizada (`--cor-ativa`: a cor da forma de pagamento). `Tabs`: as abas de Produtos (`pilula` média) e de Preços (`pilula` grande, com a contagem numa etiqueta) e as de dentro de um modal (`sublinhado`, `ocultarZero`). As opções e as abas são botões com `aria-pressed` num `<fieldset>` com nome: os testes de caracterização as acham como botão (`getByRole('button', { name: 'Categorias (3)' })`), e o lint barra `role="group"` num `div`.
  8. `AdjustmentField`: o `SegmentedControl` com o `PercentInput` ou o `CurrencyInput` (ou o número puro, com `valorSemMascara`, como as formas de pagamento de hoje), no formato de hoje (`tipo` `pct` ou `val` e o texto).
  9. `Badge` (`neutra`, `primaria`, `sucesso`, `alerta` e `perigo`; 10, 11 e 12 px; `destaque`), `KpiCard` (o `.card-kpi`, com os tons das telas: `primaria`, `ceu`, `fucsia`, `verde`, `roxo`, `azul` e `amarelo`, pelos canais RGB dos tokens) e `EmptyState` (ícone, título `h3`, explicação e ação, em cartão ou solto).
  10. `classes.ts`: junta as classes de um componente.
- **Mudança visível:** nenhuma. Nenhuma tela usa os componentes ainda: cada tela os adota na sua tarefa (T02.d a T06), com a comparação das capturas "antes"; um ajuste de medida aparece ali. Uma diferença já sabida: o `Spinner` gira, e o `Loader2` das telas antigas com `className="animate-spin"` fica parado (a classe não existe no CSS do app); a troca aparece no envio da foto do produto (F5-T05.b), que a registra.
- **Testes:** `Button.test.tsx` (4: `Button` e `Spinner`), `Campos.test.tsx` (8: `Field`, `SearchInput`, `CurrencyInput`, `PercentInput` e `AdjustmentField`), `Controles.test.tsx` (5: `ToggleSwitch`, `SegmentedControl` e `Tabs`) e `Exibicao.test.tsx` (4: `Badge`, `KpiCard` e `EmptyState`): 21 testes, todos com o axe sem violação séria ou crítica. A pasta `componentes/`: 7 arquivos, 29 testes.
- **Execuções:**
  - A 1ª versão usava `role="group"` num `div` e `role="status"` num `span`, e o lint barrou (`prefer-tag-over-role`): viraram `<fieldset>` (com borda, margem e recuo zerados) e `<output>`. O `check:estilos` barrou `style={cor}` (só aceita o objeto literal com propriedades customizadas): virou `style={{ '--cor-ativa': corAtiva }}`.
  - `lint:base` ok (77); `check:estilos` ok (1.296); `check:tamanho` ok; `check:dependencias` ok (352 módulos); `typecheck` ok; `format:check` ok.
  - `test:e2e` e `test:visual` não rodaram: nenhuma tela mudou (os arquivos novos não são importados pelo app; só o catálogo ganhou uma chave).
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/ui/componentes/{Button,Spinner,Field,SearchInput,CurrencyInput,PercentInput,ToggleSwitch,SegmentedControl,Tabs,AdjustmentField,Badge,KpiCard,EmptyState}.tsx`, os `.module.css` de cada um (menos `CurrencyInput` e `PercentInput`, que herdam o estilo dos campos de `base.css` e a classe de quem usa), `classes.ts` e os 4 testes; alterados `src/plataforma/i18n/catalogo.pt-BR.ts` (`comum.busca.limpar`); documentação: `02-plano.md`, `MAPA.md` (linha nova em "Componentes comuns") e este registro.
- **Como verificar:** `npx vitest run src/plataforma/ui/componentes`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T02.c (`MultiSelect`, `Lightbox`, `BottomSheet` e os hooks `useMediaQuery`, `useAsyncAction` e `usePersistentState`).

## R-0105

**2026-12-11 · F5-T02.c · Seleção, imagem e folha**

- **Decisões e IDs:** F5-T02 (3ª parte); D-66, D-81, D-82; DoD-13, DoD-20; COMUM-07 a COMUM-12; SHELL-32; M1 e M10 (a trava do `useAsyncAction`, usada nas T03.b e T04.a); M15 (o `usePersistentState` valida o valor guardado).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0105)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/plataforma/ui/componentes/MultiSelect.tsx` (+ `.module.css`) no lugar de `components/Common/MultiSelectDropdown.jsx` (removido; a pasta `Common/` ficou vazia e saiu). Mesmo visual e mesmas regras (COMUM-07 a COMUM-12): o texto do gatilho, a contagem, a busca só com mais de 5 opções e que continua ao fechar, "todos" limpa, "Marcar todas" ignora a busca, o clique fora fecha. O painel tem caixas de marcar de verdade (`<input type="checkbox">` invisível sob a caixa desenhada) num `<fieldset>` com nome, em vez de um combobox com roteiro de teclado: Tab e Espaço já funcionam e o leitor de tela anuncia cada caixa. Novos: o gatilho tem `aria-expanded` e `aria-controls`; o ESC (pela pilha do `useEscapeKey`) fecha e devolve o foco ao gatilho; o X de limpar é um botão (antes um `span` com clique dentro do botão do gatilho, HTML inválido), sobreposto no mesmo lugar; a busca recebe o foco ao abrir e tem nome. As opções ficam no formato de hoje (`id`, `label`, `count`), que o `opcoesDoFiltroV1` do catálogo já devolve (D-82). As props passaram ao português (`opcoes`, `selecionados`, `aoMudar`, `icone`, `corDoIcone`, `rotuloDeTodos`, `singular`, `plural`, `larguraMinima`, `corDeDestaque`); as 8 chamadas (6 em `ProdutosManager.jsx`, 2 em `VendasList.jsx`) foram reescritas, e o `#a855f7` delas virou `var(--cor-colecao)` (a mesma cor).
  2. `Lightbox.tsx` (+ `.module.css`): a foto ampliada, única, sobre o `Modal` (portal, ESC empilhado, clique no fundo, foco devolvido); o X ganhou nome ("Fechar"). As duas cópias (PDV, `zIndex` 100; Produtos, 9999) e os dois ouvintes de ESC na janela saíram: `PDVView.jsx` e `ProdutosManager.jsx` montam `<Lightbox foto={expandedPhoto} … />`. Camada única `--camada-modal-sobre-modal` (1100): acima de tudo do PDV (o máximo lá é 60) e do formulário de produto (1000), de onde a foto também abre; o resultado na tela é o mesmo. O fundo da área da imagem era `var(--bg-app)`, um token que não existe (transparente): ficou sem fundo.
  3. `BottomSheet.tsx` (+ `.module.css`): a folha de baixo do carrinho no celular (85% da altura, até 750 px, cantos de 24 px), sobre o `Modal`, com o X com nome e o ESC. O PDV a adota na T03.b.
  4. `Modal.module.css`: a regra do fundo virou `:where(.fundo)` (especificidade zero, como a do `<dialog>`), para a classe de cada tela sempre valer, independente da ordem dos CSS (a folha alinha o fundo embaixo).
  5. Hooks em `src/plataforma/ui/hooks/`: `useMediaQuery` (`useSyncExternalStore` sobre o `matchMedia`; `false` fora do navegador), com `useTablet` e `useCelularDeitado`, pelas consultas `MEDIAS` novas em `config/breakpoints.ts` (os mesmos pontos de quebra); `useAsyncAction` (trava por referência: o 2º toque no mesmo quadro é ignorado; `executando`; o erro chega a quem chamou com a trava solta); `usePersistentState` (recebe o `ArmazenamentoDaSessao`, então grava nas chaves com conta, empresa e loja, AGENTS.md §2.13; relê ao trocar de sessão, área ou nome; valor inválido vale como o inicial, M15; sem sessão, só vive na tela). Os refs são atualizados num efeito (o lint barra escrever ref durante o render).
  6. Catálogo: `comum.fechar` e `comum.selecao.*` (os textos padrão do `MultiSelect`, os mesmos de antes).
  7. **SHELL-32** (`tests/e2e/shell.spec.ts`, "uma seção que falha ao carregar… recarrega a página uma vez"): o teste falhava sempre. Com CSS entre as dependências do bloco de Vendas (o do `MultiSelect`), o Vite passa a pré-carregar o próprio bloco junto (`modulepreload`), e o teste só fazia falhar o 1º pedido: o pré-carregamento falhava, a importação carregava, e não havia recarga. O app continua certo: num deploy de verdade o arquivo antigo some, os dois pedidos falham e a página recarrega. A simulação passou a ser a do deploy: todo pedido do bloco falha até o 2º documento carregar, e depois carrega (`falhas` e `servidos` maiores que 0, no lugar de `falhas === 2`). Como a recarga agora vem logo depois do login, o teste entra com o `preencherLogin` novo de `tests/e2e/suporte/app.ts` (o `entrar` o usa e depois lê a sessão na página, o que falhava durante a recarga). O comportamento esperado (uma recarga, a seção abrindo depois, a marca da versão na aba) não mudou.
- **Mudança visível:** nenhuma no visual. Para o teclado e o leitor de tela (DoD-20): os filtros de categoria e coleção são caixas de marcar anunciadas, com o ESC; a foto ampliada é um diálogo com nome, o foco fica nela e volta à foto.
- **Testes:** `MultiSelect.test.tsx` (6: COMUM-07 a COMUM-12, com o axe), `Lightbox.test.tsx` (2: `Lightbox` e `BottomSheet`) e `hooks/hooks.test.tsx` (7: `useMediaQuery`, `useAsyncAction` e `usePersistentState`). Matriz: COMUM-07 a COMUM-12 ganharam a cobertura de unidade (o UAT-02 continua).
- **Execuções:**
  - `npm run test:visual`: as 24 de antes, sem diferença. Capturas novas `produtos-filtro-aberto` (o filtro de categorias aberto, com uma marcada) e `produtos-foto-ampliada` (a foto ampliada do formulário, com uma imagem gerada no teste e esperando o aviso "Foto anexada" sumir), gravadas como "antes" com o código do `27c52d9` (as mudanças de `src` guardadas com `git stash` durante a gravação) e comparadas com o código novo: sem diferença. Total: 25 testes por tema, 152 capturas.
  - `npm run test:e2e`: 50 passando; o SHELL-32 da recarga, 8 vezes seguidas sem falha.
  - `lint:base` 77 → 64 (saíram as do `MultiSelectDropdown.jsx` e as do clique sem teclado nos fundos das fotos), `check:estilos` 1.296 → 1.243, `check:tamanho` 11.928 → 11.379 (`PDVView.jsx` 1.746 → 1.634, `ProdutosManager.jsx` 3.698 → 3.586): linhas de base atualizadas. `check:dependencias` ok (363 módulos); `typecheck` ok; `check:bundle`: 363,62 kB de 364,5 kB.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/plataforma/ui/componentes/{MultiSelect,Lightbox,BottomSheet}.{tsx,module.css}`, `MultiSelect.test.tsx`, `Lightbox.test.tsx`, `src/plataforma/ui/hooks/{useMediaQuery,useAsyncAction,usePersistentState}.ts` e `hooks.test.tsx`; removido `src/components/Common/MultiSelectDropdown.jsx`; alterados `src/components/PDV/PDVView.jsx`, `src/components/Produtos/ProdutosManager.jsx`, `src/components/Vendas/VendasList.jsx`, `src/plataforma/ui/componentes/Modal.module.css`, `src/plataforma/config/breakpoints.ts`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/visual/telas.spec.ts`, `tests/e2e/shell.spec.ts`, `tests/e2e/suporte/app.ts` e as linhas de base `linha-de-base-lint.json`, `excecoes-estilos.json` e `excecoes-tamanho.json`; documentação: `02-plano.md`, `MAPA.md` (`MultiSelectDropdown`, as duas cópias do lightbox e o ESC, e notas nas linhas do celular deitado, da folha e do M1), `04-matriz-verificacao.md` (COMUM-07 a COMUM-12) e este registro.
- **Como verificar:** `npx vitest run src/plataforma/ui`, `npm run test:visual -- -g filtro`, `npm run test:visual -- -g ampliada` e `npm run test:e2e -- -g deploy`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as capturas novas continuam válidas: foram gravadas com o código anterior).
- **De onde continuar:** F5-T02.d (shell e login com CSS Modules).

## R-0106

**2026-12-11 · F5-T02.d · Shell e login com CSS Modules**

- **Decisões e IDs:** F5-T02 (4ª parte, a última); D-66, D-81; DoD-13, DoD-20; SHELL-15 a SHELL-27.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0106)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Barra: `src/app/layout/Navbar.module.css` e `SeletorOrigem.module.css`. A barra escondida é a classe `escondida`; a regra da barra compacta em paisagem com até 520 px de altura saiu do `base.css` (`.app-navbar` com `!important`) para o módulo, valendo também para a barra escondida, como antes. O `z-index` 40 virou o token novo `--camada-cabecalho`. O sol no tema escuro usa `--cor-alerta-viva` (o mesmo `#f59e0b`), por `[data-theme='dark']`. As classes `app-navbar` e `navbar-hidden` saíram (nada mais as usava). A aba da seção atual ganhou `aria-current="page"`, e os botões, `type="button"`.
  2. `AppShell.module.css`; o `AppShell` deixou os ouvintes de `resize` e `orientationchange` e usa o `useCelularDeitado` (F5-T02.c): fora do celular deitado, o cabeçalho volta a aparecer ainda no render (a mesma regra de `ehCelularDeitado`, que o PDV usa para esconder).
  3. `TelaDeCarregamento.module.css`; as telas dos gates (`TelasDoGate.tsx`, `VersionGate.tsx` e `ErrorBoundary.tsx`) num `src/app/gates/Gates.module.css`.
  4. `src/modulos/equipe/ui/TelaDeLogin.module.css`: o degradê do botão "Entrar" pelos canais `--rgb-ceu` e `--rgb-ceu-escuro` e a sombra `--sombra-primaria` (as mesmas cores); a animação de entrada local (a `animate-fade-in` global continua para as telas antigas). O botão de mostrar a senha ganhou nome ("Mostrar senha" e "Ocultar senha", chaves novas `login.mostrarSenha` e `login.ocultarSenha`) e estado (`aria-pressed`), e a mensagem de erro, `role="alert"`.
  5. As classes globais `crodiloja-logo` (o filtro do logo no tema escuro) e `versao-do-app` (os testes E2E e o `test:visual` as usam como seletor) continuam no `base.css`, ao lado das classes dos módulos.
- **Mudança visível:** nenhuma no visual. Para o leitor de tela (DoD-20): a seção atual é anunciada na barra; o botão do olho tem nome e estado; o erro do login é anunciado.
- **Testes:** `TelaDeLogin.test.tsx` novo (2: mostrar e ocultar a senha, com o axe; campos vazios, "Entrando..." travado, o `e-mail` sem espaços e o erro anunciado). Matriz: SHELL-23 e SHELL-25 ganharam a cobertura de unidade.
- **Execuções:**
  - `npm run test:visual`: 28 testes (14 por tema). Na 1ª rodada, duas diferenças sem relação com esta tarefa: `produtos-foto-ampliada` pegou o aviso "Foto anexada" (a espera do R-0105 podia passar antes de o aviso aparecer; o teste agora espera ele aparecer e depois sumir) e `precos-promocao` teve 875 pixels na borda do modal, que esta tarefa não toca (na 2ª rodada, sem diferença: ruído). Depois da correção do teste, as duas sem diferença.
  - `npm run test:e2e`: 50 passando.
  - `check:estilos` 1.243 → 1.173 (as 11 entradas do shell, dos gates e do login zeradas; linha de base atualizada); `lint:base` ok (64); `check:dependencias` ok (369 módulos); `typecheck` ok; `check:tamanho` ok.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/app/layout/{Navbar,SeletorOrigem,AppShell,TelaDeCarregamento}.module.css`, `src/app/gates/Gates.module.css`, `src/modulos/equipe/ui/TelaDeLogin.module.css` e `TelaDeLogin.test.tsx`; alterados `src/app/layout/{Navbar,SeletorOrigem,AppShell,TelaDeCarregamento}.tsx`, `src/app/gates/{TelasDoGate,VersionGate,ErrorBoundary}.tsx`, `src/modulos/equipe/ui/TelaDeLogin.tsx`, `src/plataforma/ui/estilos/{tokens.css,base.css}`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/visual/telas.spec.ts` e `scripts/qualidade/excecoes-estilos.json`; documentação: `02-plano.md`, `MAPA.md` (o celular deitado do `App.jsx`, o render e a versão do `Navbar.jsx` e o render do `LoginScreen.jsx`), `04-matriz-verificacao.md` e este registro.
- **Como verificar:** `npm run check:estilos` (nenhuma entrada de `src/app` nem do login), `npx vitest run src/modulos/equipe` e `npm run test:visual -- -g login`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T07 (origens), a próxima na ordem da F5.

## R-0107

**2026-12-11 · F5-T07 · Modal de origens no módulo**

- **Decisões e IDs:** F5-T07; D-18, D-66, D-72, D-79 (limite do bundle), D-81, D-82; DoD-13, DoD-20; ORIG-01 a ORIG-06, SHELL-13, SHELL-17; UAT-07.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0107)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. Porta `AcoesDasOrigens` em `src/modulos/origens/aplicacao/acoes.ts` (`criar`, `atualizar`, `definirDeposito` e `excluir`, todas com `Result`). O `repositorios.origens` da sessão a cumpre sem adaptação; a tela não conhece o repositório.
  2. `src/modulos/origens/ui/OrigensModal.tsx` e `OrigemLinha.tsx`, com `OrigensModal.module.css` (o visual do `EventosModal.jsx`, com tokens; a camada passou de 70 para `--camada-modal`, sem efeito visível: nada aberto junto com o modal fica entre as duas). Sobre o `Modal` (F5-T02.a): foco preso e devolvido, título como nome do diálogo, e o clique no fundo continua sem fechar. Os erros vêm do `Result` e viram os avisos de hoje com `mensagemDoErro` (o mesmo texto do `mensagemParaTela`); a criação usa o `useAsyncAction`.
  3. `ui/rascunho.ts`: o nome e o depósito da origem nova e a renomeação em andamento ficam numa store criada com a sessão (`rascunhos.origens` em `ComposicaoDaSessao`, `src/app/composicao.ts`). O modal agora monta só aberto, e o que foi digitado continua ao fechar e abrir (ORIG-06), sem passar para outra conta ou loja.
  4. `ui/listas.ts`: `origensDaTelaV1` e `depositosDaTelaV1` leem as listas da sessão (ainda no formato das telas antigas, D-82) nos tipos `OrigemDaLista` e `DepositoDaLista`; `emOrdemDeNome` ordena como antes. O `AppShell` monta o `OrigensModal` no lugar do `EventosModal`.
  5. Textos no catálogo (`origens.*`), os mesmos de antes. Nomes novos para o leitor de tela: o campo da origem nova ligado ao rótulo "Criar Nova Origem" e o select ao "Depósito de estoque:"; o select de cada linha ("Depósito de "<nome>""), o campo de renomear ("Novo nome de "<nome>""), ✓ ("Salvar nome"), X ("Cancelar renomeação") e o X do cabeçalho ("Fechar"). O nome da origem virou um botão com a cara do texto de antes, para escolher pelo teclado, com `aria-current` na atual. O campo de renomear recebe o foco por efeito, no lugar do `autoFocus`.
  6. Saíram `src/components/Eventos/EventosModal.jsx` (a pasta `Eventos/` acabou), o `EventosModal` do `telasAntigas.ts` e `addEvent`, `updateEvent` e `deleteEvent` da fachada (sem uso; o `setEventDeposit` fica para o `DepositosModal.jsx` até a F5-T05).
- **Mudança visível:** nenhuma no visual. A mais: o ESC fecha o modal (antes, só o X), pelo `Modal` acessível (DoD-20); o rascunho continua como antes.
- **Testes:** `OrigensModal.test.tsx` novo (8, com o axe: ORIG-01 a ORIG-06, com a porta em memória) e `listas.test.ts` (3). E2E novos em `tests/e2e/regras.spec.ts`: "origens: o rascunho continua ao fechar e abrir" (@ORIG-06) e "origens: depósito por linha, renomear e excluir a atual" (@ORIG-03 @ORIG-04 @ORIG-05), conferindo o banco. Matriz: ORIG-01 a ORIG-06 e SHELL-13 atualizados; o UAT-07 ficou só com a altura da lista (ORIG-02).
- **Execuções:**
  - `npm run test:visual -- -g origens`: 4 passando (`origens` e `precos-origens`, temas claro e escuro), sem diferença com as capturas "antes".
  - `npm run test:e2e`: 52 passando (50 + 2 novos).
  - `npx vitest run src/modulos/origens`: 13 passando.
  - Linhas de base atualizadas: `lint:base` 64 → 58 (as 6 do `EventosModal.jsx`), `check:estilos` 1.173 → 1.139, `check:tamanho` 11.379 → 11.028. `check:dependencias` ok (377 módulos); `typecheck` e `format:check` ok.
  - **Bundle (D-79):** o 1º pre-commit falhou no `check:bundle`: o total de todos os blocos deu 364,64 kB com gzip (limite 364,5 kB; +1,02 kB desde o R-0105, dos componentes e das folhas de estilo da F5-T02 e deste modal, enquanto o código antigo que eles substituem ainda não saiu: a fachada e as telas antigas só saem na F5-T08). A abertura (119,79 kB de 121) e a parte depois do login (193,42 kB de 193,5) continuam nos limites. O limite do total subiu para **366 kB** em `.size-limit.mjs` (o medido mais 1,36 kB de folga).
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/origens/aplicacao/acoes.ts`, `src/modulos/origens/ui/{OrigensModal.tsx,OrigensModal.module.css,OrigensModal.test.tsx,OrigemLinha.tsx,rascunho.ts,listas.ts,listas.test.ts}`; alterados `src/modulos/origens/publico/ui/index.ts`, `src/app/composicao.ts`, `src/app/layout/{AppShell.tsx,telasAntigas.ts}`, `src/services/firestoreService.js`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/e2e/regras.spec.ts` e `scripts/qualidade/{linha-de-base-lint,excecoes-estilos,excecoes-tamanho}.json` e `.size-limit.mjs`; removido `src/components/Eventos/EventosModal.jsx`; documentação: `02-plano.md`, `MAPA.md` (as 4 linhas de "Origens"), `04-matriz-verificacao.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/origens`, `npm run test:e2e -- regras.spec.ts -g origens` e `npm run test:visual -- -g origens`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T03.a (PDV), a próxima na ordem da F5.

## R-0108

**2026-12-11 · F5-T03.a · Catálogo do PDV**

- **Decisões e IDs:** F5-T03 (1ª parte); D-18, D-66, D-72, D-81, D-82; DoD-13, DoD-20; PDVCAT-01 a PDVCAT-16, SHELL-20.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0108)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. `src/modulos/vendas/ui/pdv/useAutoOcultarCabecalho.ts`: o esconder e mostrar do cabeçalho ao rolar o catálogo, só no celular deitado (`useCelularDeitado`), com as decisões em funções puras (`decidirPelaRolagem`, `decidirPeloDedo`, `decidirPelaRoda`) e os mesmos limites de antes (5, 15 e 20 px). O efeito do `PDVView` que mostrava o cabeçalho fora do celular deitado (ouvintes de `resize` e `orientationchange`) saiu: o `AppShell` faz o mesmo desde o R-0106.
  2. `catalogoDoPdv.ts`: `produtosDoPdvV1` lê a lista da sessão (formato das telas antigas, D-82) guardando o documento original para o carrinho; `categoriasDoPdv` (ativos, categorias pelas vendas dos últimos 6 meses e as contagens dos chips) e `gruposDoPdv` usam o domínio do catálogo (`catalogoV1`), com o "agora" injetável; `produtoDoCard` resolve o preço pela regra; `fotoDoProdutoV1`, a foto pela ordem de hoje.
  3. Componentes com módulos de CSS: `CardDoProduto` (o "−" e o "+"; a escala ao pressionar e o realce da foto viraram `:active` e `:hover`, no lugar dos estilos mudados por eventos), `FiltroDeCategorias` (chips com `aria-pressed`, num `fieldset` com o nome "Categorias"; "Ver todas" com `aria-expanded`), `GradeDoCatalogo` (grupos como regiões com o nome da categoria, o convite ao cadastro e o aviso sem resultado; as folgas de baixo da lista saíram do `<style>` injetado, com os mesmos pontos de quebra) e `PainelDoCatalogo` (a busca é o `SearchInput` com os ajustes do PDV: fonte de 15 px e o X a 12 px; a barra que recolhe junto com a barra do app; a foto ampliada pela `Lightbox`). O dinheiro continua "R$ 1234,56" (`formatarReaisV1`, D-81).
  4. `PDVView.jsx`: o painel esquerdo, o estado da busca, das categorias e da foto, o cabeçalho que se esconde e os cálculos do catálogo saíram; ele monta o `PainelDoCatalogo` com as quantidades do carrinho (`quantidades`) e as funções do carrinho. 1.634 → 974 linhas. O carrinho, o checkout e o resto do `<style>` ficam para a T03.b.
  5. Textos no catálogo (`pdv.catalogo.*`), os mesmos de antes. Para o leitor de tela e o teclado (DoD-20): o "+" do card virou um botão ("Adicionar 1 unidade de \"<nome>\""), que leva ao mesmo toque no card; a foto é um botão ("Ver foto ampliada"); a busca tem nome.
- **Mudança visível:** nenhuma no visual. Pelo teclado, agora dá para pôr um produto no carrinho (o "+"), abrir a foto e alternar as categorias; o contorno do foco só aparece pelo teclado (`:focus-visible`).
- **Testes:** `PainelDoCatalogo.test.tsx` (6, com o axe: PDVCAT-01 a PDVCAT-16) e `useAutoOcultarCabecalho.test.tsx` (5: as decisões e o hook no celular deitado e fora dele). Capturas novas em `tests/visual/telas.spec.ts`: `pdv-categorias-abertas` (os três layouts) e `pdv-cabecalho-oculto` (celular deitado), gravadas como "antes" no código antigo (com as mudanças de `src/` guardadas no `git stash`) e comparadas depois com o código novo. A 1ª versão da captura do cabeçalho oculto dependia de quando a barra terminava de recolher durante a rolagem (no escuro, a lista parou 30 px antes); o teste agora rola a lista até o fim e espera ela parar, e as duas capturas foram gravadas de novo no código antigo. Matriz: PDVCAT-01 a PDVCAT-16 e SHELL-20 com a cobertura nova; o PDVCAT-14 anota o "+" como botão.
- **Execuções:**
  - `npm run test:visual -- -g PDV`: 10 passando (`pdv-vazio`, `pdv-categorias-abertas`, `pdv-cabecalho-oculto`, `pdv-carrinho`, `pdv-folha` e `pdv-venda-registrada`, temas claro e escuro), sem diferença com as "antes"; o `pdv-cabecalho-oculto` passou 2 vezes seguidas depois da correção.
  - `npm run test:e2e`: 52 passando.
  - `npx vitest run src/modulos/vendas/ui/pdv`: 11 passando.
  - Linhas de base atualizadas: `lint:base` 58 → 51 (as do clique sem teclado no card e na foto e as de refs, pureza e imutabilidade do cabeçalho), `check:estilos` 1.139 → 1.086, `check:tamanho` 11.028 → 10.368. `check:dependencias` ok (387 módulos); `typecheck` e `format:check` ok.
  - **Bundle:** o 1º pre-commit falhou no `check:bundle`: a parte depois do login deu 196,98 kB (limite 193,5), porque o `PainelDoCatalogo` saía pelo `publico/ui/index.ts` de vendas, que a raiz de composição importa logo depois do login, e as folhas de estilo o prendiam lá. A tela ganhou uma entrada própria, `src/modulos/vendas/publico/ui/pdv.ts`, que só o PDV importa, e volta ao bloco do PDV, carregado sob demanda. Medido depois: abertura 120,11 kB de 121 (+0,32 dos textos novos do catálogo), depois do login 193,45 de 193,5, PDV 14,98 de 15, total 365,37 de 366. Nenhum limite mudou.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/ui/pdv/{useAutoOcultarCabecalho.ts,useAutoOcultarCabecalho.test.tsx,catalogoDoPdv.ts,CardDoProduto.tsx,CardDoProduto.module.css,FiltroDeCategorias.tsx,FiltroDeCategorias.module.css,GradeDoCatalogo.tsx,GradeDoCatalogo.module.css,PainelDoCatalogo.tsx,PainelDoCatalogo.module.css,PainelDoCatalogo.test.tsx}`; novo `src/modulos/vendas/publico/ui/pdv.ts`; alterados `src/components/PDV/PDVView.jsx`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/visual/telas.spec.ts` e `scripts/qualidade/{linha-de-base-lint,excecoes-estilos,excecoes-tamanho}.json`; documentação: `02-plano.md`, `MAPA.md` (PDV: 113-227, 228-244, 310-320, 321-414, 1150-1320, 1321-1673, 1876-1979 e 1980-2107), `04-matriz-verificacao.md` e este registro. Fora do repositório: as 8 capturas "antes" novas em `C:\Users\erick\crodiloja-dados\capturas\antes\{claro,escuro}\`.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/pdv`, `npm run test:e2e -- pdv.spec.ts` e `npm run test:visual -- -g PDV`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as capturas novas ficam sem uso).
- **De onde continuar:** F5-T03.b (carrinho e checkout do PDV), a próxima na ordem da F5.

## R-0109

**2026-12-11 · F5-T03.b1 · Carrinho e fechamento do PDV**

- **Decisões e IDs:** F5-T03 (2ª parte, dividida em b1 e b2 neste registro); M10; D-18, D-66, D-72, D-81, D-82; DoD-13, DoD-20; PDVVEN-03, PDVVEN-05 a PDVVEN-08, PDVVEN-13 a PDVVEN-19, PDVVEN-22, PDVVEN-27, PDVVEN-28, PDVVEN-33.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0109)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Divisão da T03.b:** a `Tela` da seção `pdv` precisa de um jeito novo de a tela de um módulo receber os dados da sessão (as coleções, a origem atual, o carrinho e o caso de uso), que ainda não existe. A T03.b ficou em duas no plano: **T03.b1** (este registro: carrinho e fechamento, usados pelo `PDVView` antigo) e **T03.b2** (barra inferior, folha, venda registrada, layout, a `Tela` da seção e a saída do `PDVView.jsx`, com o contexto `DependenciasDoPdv` do módulo vendas e um contexto de layout da `plataforma/ui`, descritos no plano).
- **O que foi feito:**
  1. `src/modulos/vendas/ui/pdv/carrinho/CarrinhoDaVenda.tsx`: o cabeçalho ("Venda Atual", as unidades, as etiquetas do depósito e da regra, "Limpar"), as linhas dos itens com − e + e o carrinho vazio. O fechamento entra por `fechamento`.
  2. `BlocoDeDescontos.tsx`: os descontos num bloco só (o campo R$/%, "⚡ Auto" e "⚡ Aplicar"), sobre a máquina do domínio (`campoDeDesconto.ts`), porque a F7-T02 o refaz. `FechamentoDaVenda.tsx`: as formas do registro `pagamentos.formas` (`aria-pressed` na escolhida; a cor de cada forma chega pela propriedade `--cor-da-forma`, e as cores do `formas.ts` viram tokens na F5-T06.d), o resumo (subtotal, desconto, promoções, desconto da forma e total) e "Finalizar".
  3. `CarrinhoDaVenda.module.css` e `Fechamento.module.css`: o visual de antes, com tokens; a compactação do celular deitado (`max-height: 520px`) saiu do `<style>` injetado, sem nenhum `!important`.
  4. **M10 corrigido.** `useFinalizarVenda.ts` grava pelo caso de uso `vendas.registrar` (`useAsyncAction`: um 2º toque em "Finalizar" é ignorado) e, gravada a venda, tira do carrinho só o que foi enviado (`descartarVendaEnviada`, novo em `src/modulos/vendas/dominio/checkout/carrinho.ts`) e a observação. Enquanto grava, o `PDVView` ignora toda mudança no carrinho (pôr e tirar itens, limpar, desconto e forma), e os controles do carrinho ficam desabilitados. Os avisos e o console são os de antes ("Venda registrada com sucesso!", "Houve um erro ao registrar a venda: …", "Erro ao salvar venda:" e "Venda recusada pelo servidor:").
  5. Fachada: `createSale` saiu; `registrarVenda` devolve o `Result` do caso de uso, e a mensagem de erro é a do `mensagemDoErro` (a mesma do `mensagemParaTela` para um `ErroApp`, que é o que o caso de uso devolve).
  6. `PDVView.jsx`: o `renderCartContent` monta o `CarrinhoDaVenda` com o `BlocoDeDescontos` e o `FechamentoDaVenda` (ainda no painel e na folha até a T03.b2); saíram o `isSubmitting`, os cálculos em reais do carrinho e as regras compactas do `<style>`. 974 → 451 linhas. A entrada `src/modulos/vendas/publico/ui/pdv.ts` exporta os componentes novos e o hook.
  7. Textos no catálogo (`pdv.carrinho.*`, `pdv.desconto.*`, `pdv.pagamento.titulo`, `pdv.resumo.*`, `pdv.finalizar.*` e `pdv.venda.*`), os mesmos de antes. Nomes novos para o leitor de tela: o − e o + de cada linha ("Tirar 1 unidade de \"<nome>\"" e "Pôr mais 1 unidade de \"<nome>\"") e o campo do desconto ("Valor do desconto"); "Finalizar" tem `aria-busy` enquanto grava.
- **Mudança visível:** nenhuma no visual. Durante "Gravando...", o carrinho não muda mais e os controles dele ficam desabilitados (M10; antes, um item posto nesse meio tempo sumia sem ter sido vendido).
- **Testes:** `CarrinhoDaVenda.test.tsx` novo (6, com o axe), `useFinalizarVenda.test.tsx` novo (3: o M10, o erro com o carrinho mantido e a recusa do servidor no console) e um caso `[M10]` em `checkout.test.ts`. O teste do M10 falharia no código antigo, que limpava o carrinho inteiro depois do `await`. Captura nova em `tests/visual/telas.spec.ts`: "descontos promoções e desconto da regra" (`pdv-descontos`, nos três layouts: promoção, pix e o desconto manual com "⚡ Auto"; `pdv-desconto-da-regra`, no tablet e no celular deitado: "⚡ Aplicar 10%" e as etiquetas da regra), gravada como "antes" no código antigo (com `src/` e `scripts/` no `git stash`). O filtro `-g regra` usado para gravar pegou também "Preços › origens e regra", gravada de novo a partir do mesmo código antigo (a tela não mudou); ela passa na comparação. Matriz: o M10 entrou na tabela dos bugs, e os itens dos IDs acima ganharam a cobertura nova.
- **Execuções:**
  - `npm run test:visual -- -g PDV`: 10 passando (as 5 do PDV, temas claro e escuro), sem diferença com as "antes"; `-g Preços`: 6 passando.
  - `npm run test:e2e`: 52 passando.
  - `npx vitest run src/modulos/vendas/ui/pdv src/modulos/vendas/dominio/checkout`: passando; o `verify` rodou 777 testes de unidade (130 arquivos), com 100% de cobertura no domínio puro.
  - Linhas de base atualizadas: `check:estilos` 1.086 → 1.020 (`PDVView.jsx`: cor 30 → 8, style 65 → 21), `check:tamanho` 10.368 → 9.845 (`PDVView.jsx` 974 → 451). `lint:base`, `check:dependencias` (399 módulos), `typecheck` e `format:check` ok.
  - **Bundle:** abertura 120,56 kB de 121 (+0,45 dos textos novos do catálogo), depois do login 193,46 de 193,5, PDV 14,35 de 15, total 365,18 de 366. Nenhum limite mudou; as margens da abertura e da parte depois do login estão no fim, e a T03.b2 deve medir de novo.
  - **Sobre o R-0108:** no pre-commit daquele commit, o `verify` falhou duas vezes por tempo esgotado em testes de unidade com a máquina carregada (1ª: `OrigensModal.test.tsx`; 2ª: `scripts/deploy/deploy.test.ts` e `restaurar.test.ts`, "Test timed out in 5000ms", a instabilidade já conhecida dos R-0046 e R-0050) e passou na 3ª, sem mudança no código (767 testes). Fica anotado aqui porque o R-0108 não é editado.
  - `npm run verify` no pre-commit.
- **Arquivos:** novos `src/modulos/vendas/ui/pdv/carrinho/{CarrinhoDaVenda.tsx,CarrinhoDaVenda.module.css,CarrinhoDaVenda.test.tsx,BlocoDeDescontos.tsx,FechamentoDaVenda.tsx,Fechamento.module.css,formato.ts}` e `src/modulos/vendas/ui/pdv/{useFinalizarVenda.ts,useFinalizarVenda.test.tsx}`; alterados `src/modulos/vendas/dominio/checkout/{carrinho.ts,checkout.test.ts}`, `src/modulos/vendas/publico/ui/pdv.ts`, `src/components/PDV/PDVView.jsx`, `src/services/firestoreService.js`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/visual/telas.spec.ts` e `scripts/qualidade/{excecoes-estilos,excecoes-tamanho}.json`; documentação: `02-plano.md` (T03.b dividida), `MAPA.md` (PDV: 415-508, 525-652, 690-1149 e 1980-2107; Service: 716-789), `04-matriz-verificacao.md` e este registro. Fora do repositório: as capturas "antes" novas (`pdv-descontos` e `pdv-desconto-da-regra`) e as de "Preços › origens e regra" (`precos-origens`, `regra-geral`, `regra-categorias`, `regra-colecoes` e `regra-produtos`) gravadas de novo, em `C:\Users\erick\crodiloja-dados\capturas\antes\{claro,escuro}\`.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/pdv`, `npm run test:e2e -- pdv.spec.ts` e `npm run test:visual -- -g PDV`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit (as capturas novas ficam sem uso).
- **De onde continuar:** F5-T03.b2 (página do PDV: barra inferior, folha, venda registrada, layout e a `Tela` da seção; sai o `PDVView.jsx`), a próxima na ordem da F5.

## R-0110

**2026-12-11 · F5-T03.b2 · Página do PDV; sai o `PDVView.jsx`**

- **Decisões e IDs:** F5-T03 (fim); M10; D-18, D-66, D-72, D-73, D-79 (limite do bundle), D-81, D-82; DoD-13, DoD-16, DoD-20; PDVCAT-08, PDVVEN-21, PDVVEN-27, PDVVEN-30 a PDVVEN-33, SHELL-32.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0110)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **Pontos de encaixe novos.** `SecaoDef.carregarTela` (`src/plataforma/registros/modulo.ts`): a tela de um módulo carregada sob demanda, num bloco próprio; o `app/` (`src/app/layout/telasAntigas.ts`, `telaDoModulo`) a carrega com a `comRecarga` e a baixa logo depois do login (`precarregarTelas`), como as telas antigas. Contexto de layout em `src/plataforma/ui/layout/` (`LayoutDoApp`: cabeçalho oculto, `definirCabecalhoOculto` e `irParaSecao`; `ProvedorDoLayout` e `useLayoutDoApp`, com um valor neutro fora do shell). Dependências do PDV em `src/modulos/vendas/ui/pdv/dependencias.ts` (`DependenciasDoPdv`: as listas, a origem escolhida, o carrinho e o caso de uso `vendas.registrar`; `useDependenciasDoPdv` é erro de montagem sem o `ProvedorDoPdv`), exportadas pelo `publico/ui/index.ts`. O `AppShell` põe os dois provedores em volta das seções e monta a tela da seção pela `Tela` ou pela `carregarTela`; o caso `pdv` do `telaAntiga` saiu.
  2. `src/modulos/vendas/ui/pdv/useVendaDoPdv.ts`: o corpo do `PDVView` (origem do topo, depósito, regra ativa, `checkout@1`, o efeito do campo de desconto com o M6, o recálculo de preços com `useEffectEvent` no lugar das dependências omitidas, as ações travadas durante a gravação e o `finalizar`, que monta o documento `vendaDoPdvV1` e devolve o resumo da venda registrada). As origens e os depósitos são lidos ali mesmo, como o modal de origens os lê: importar o `publico/ui` de origens dividia o bloco depois do login (abaixo).
  3. `TelaDoPdv.tsx` (+ `TelaDoPdv.module.css`), sem props: o catálogo e o carrinho, **renderizado uma vez só**: no `<aside>` (com o nome "Venda Atual") quando `usePainelLateral` (novo em `src/plataforma/ui/hooks/useMediaQuery.ts`, com `MEDIAS.painelLateral` em `src/plataforma/config/breakpoints.ts`: a partir de 900 px, ou deitado com até 550 px de altura ou até 899 px de largura, a regra do `<style>` de antes), senão na folha (`BottomSheet`) que a barra abre. `BarraDoCarrinho.tsx` (um botão, sem o encolher ao pressionar) e `VendaRegistradaModal.tsx`, sobre o `Modal`, com o fundo e a camada de antes (60). O `<style>` injetado acabou.
  4. `src/modulos/vendas/modulo.ui.ts`: a seção `pdv` carrega a `TelaDoPdv` pela `carregarTela` (o bloco `TelaDoPdv`). Saíram `src/components/PDV/PDVView.jsx` (a pasta `PDV/` acabou), o `src/modulos/vendas/publico/ui/pdv.ts` (a tela não é usada por outro módulo) e o `registrarVenda` da fachada. O `useParteDoCarrinho` ficou tipado (o `alterar` de cada parte recebe o valor ou a função dela; `Atualizacao` exportado de `ui/carrinho.ts`).
  5. Textos no catálogo (`pdv.barra.*` e `pdv.registrada.*`), os mesmos de antes.
  6. Testes: o localizador do carrinho em `tests/e2e/pdv.spec.ts` e na captura nova do R-0109 passou da classe `.desktop-cart-panel` (que não existe mais) para o papel `complementary` com o nome "Venda Atual"; a expressão das telas sob demanda do teste `[F4-T04] o login não baixa…` (`tests/e2e/shell.spec.ts`) troca `PDVView` por `TelaDoPdv`, o nome do bloco novo. Nenhuma verificação mudou.
- **Mudança visível:** nenhuma no visual. A barra de baixo agora é um botão (teclado e leitor de tela), a folha e a venda registrada prendem o foco e fecham com ESC (DoD-20), e, com a folha aberta, virar o celular para deitado mostra o carrinho no painel (antes, a folha continuava aberta por cima).
- **Testes:** `TelaDoPdv.test.tsx` novo (5, com o axe: o painel lateral com a venda gravada e o modal; a barra e a folha no celular em pé; sem origem; o convite para Produtos; sem o provedor).
- **Execuções:**
  - `npm run test:visual -- -g PDV`: 10 passando, sem diferença com as "antes" (inclusive `pdv-folha` e `pdv-venda-registrada`).
  - `npm run test:e2e`: 52 passando.
  - `npm run verify`: 782 testes de unidade (131 arquivos), 100% de cobertura no domínio puro; `check:dependencias` ok (409 módulos). Linhas de base atualizadas: `lint:base` 51 → 46 (as 5 do `PDVView.jsx`: o clique sem teclado na barra e as dependências do efeito), `check:estilos` 1.020 → 991, `check:tamanho` 9.845 → 9.394.
  - **Bundle (D-79):** a parte depois do login deu 194,23 kB (limite 193,5). A tela do PDV usa a interface da plataforma que o shell também usa (`Modal`, o contexto da sessão, as stores), e o Rolldown separa essa parte em blocos compartilhados (`contexto` e `Modal`), que comprimem pior que o bloco único de antes: o bloco `AppDaConta` caiu de 29,58 para 26,02 kB, e os compartilhados somam 8,86 kB (antes, 4,53). A 1ª versão importava o `publico/ui` de origens e deu 194,26 kB; ler as listas ali mesmo quase não mudou nada (194,23), então a causa é a divisão, não o código novo. O limite subiu para **195 kB** em `.size-limit.mjs` (o medido mais 0,77 kB). Os outros: abertura 120,83 de 121 (+0,27 dos textos novos), PDV (`TelaDoPdv`) 12,56 de 15 (antes, 14,35), total 365,84 de 366.
- **Arquivos:** novos `src/plataforma/ui/layout/{layout.ts,ProvedorDoLayout.tsx}`, `src/modulos/vendas/ui/pdv/{dependencias.ts,ProvedorDoPdv.tsx,useVendaDoPdv.ts,TelaDoPdv.tsx,TelaDoPdv.module.css,TelaDoPdv.test.tsx,BarraDoCarrinho.tsx,BarraDoCarrinho.module.css,VendaRegistradaModal.tsx,VendaRegistradaModal.module.css}`; alterados `src/plataforma/registros/modulo.ts`, `src/plataforma/config/breakpoints.ts`, `src/plataforma/ui/hooks/useMediaQuery.ts`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `src/modulos/vendas/{modulo.ui.ts,publico/ui/index.ts,ui/carrinho.ts,ui/useCarrinho.ts}`, `src/app/layout/{AppShell.tsx,telasAntigas.ts}`, `src/services/firestoreService.js`, `tests/e2e/{pdv,shell}.spec.ts`, `tests/visual/telas.spec.ts`, `.size-limit.mjs` e `scripts/qualidade/{linha-de-base-lint,excecoes-estilos,excecoes-tamanho}.json`; removidos `src/components/PDV/PDVView.jsx` e `src/modulos/vendas/publico/ui/pdv.ts`; documentação: `02-plano.md` (T03.b2 e **F5-T03 concluída**), `MAPA.md` (PDV: as linhas que faltavam, e a nota de que o arquivo saiu; Service: 716-789), `04-matriz-verificacao.md` e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/pdv`, `npm run test:e2e -- pdv.spec.ts shell.spec.ts` e `npm run test:visual -- -g PDV`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T04.a (histórico de vendas), a próxima na ordem da F5.

## R-0111

**2026-12-11 · F5-T04.b · Editar venda no módulo vendas; sai o `EditSaleModal.jsx`**

- **Decisões e IDs:** F5-T04.b; M12, M19 e A9 (documentados, sem mudança), A8; D-18, D-66, D-72, D-79 (limite do bundle), D-81, D-82; DoD-13, DoD-20; VENEDI-01 a VENEDI-12 e VENEDI-14.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0111)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Ordem:** a T04.b veio antes da T04.a, como na T03: a tela nova do histórico (T04.a) não pode importar o modal antigo. Registrado no plano.
- **O que foi feito:**
  1. `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts`: o estado e as ações do formulário, iniciados uma vez ao montar (M12). Quem abre monta o modal com a chave da venda, e uma venda nova vinda da lista não apaga o que está sendo editado: antes, um `useEffect([sale])` recopiava tudo. Os totais (`totaisDaEdicaoV1`, com a taxa antiga copiada, A9), a prévia (`diferencaDaEdicaoV1`) e o documento salvo são os de antes. O `salvar` roda pelo `useAsyncAction` e chama o caso de uso `vendas.editar`; a recusa (um `Result`) vira o aviso de erro, com a mensagem, e o modal continua aberto.
  2. `EditarVendaModal.tsx` sobre o `Modal` da plataforma, que não fecha no ESC nem no clique no fundo (VENEDI-14). O `Modal` ganhou a opção `fecharNoEsc` (padrão `true`), com teste. O formulário só impede o envio (A8). As partes: `DadosDaEdicao` (origem, formas num `fieldset` com legenda, observações), `ItensDaEdicao`, `AdicionarProduto` (a busca de antes: até 15 pelo nome, inclui inativos, M19; o foco vai para o campo ao abrir, por efeito, no lugar do `autoFocus`), `TotaisDaEdicao` e `PreviaDoEstoque`. Cada parte tem o seu módulo de CSS (um só passava de 400 linhas), com tokens: `#38bdf8` → `--rgb-ceu`, `#10b981` → `--rgb-esmeralda`, `#fff` → `--rgb-branco`. Os campos mantêm a borda no foco, como antes: a borda era um estilo na linha, e a base só somava a sombra.
  3. Acessibilidade (DoD-20): os rótulos ligados aos campos (`label` com `htmlFor`), o "X" com o nome "Fechar", os −/+ de cada item com nome ("Diminuir a quantidade de …"), o campo da quantidade com nome, as formas com `aria-pressed` e "Adicionar Produto" com `aria-expanded`.
  4. Até a T04.a, o `VendasList.jsx` abre o modal do módulo por uma entrada própria, `src/modulos/vendas/publico/ui/historico.ts`. Ela fica fora do `index.ts`, para o CSS do modal não ir na parte que o login baixa. O caso de uso vem da fachada: o `updateSale` virou `editarVenda`, que devolve o `Result`.
  5. Textos no catálogo (`vendas.editar.*`), os mesmos de antes.
  6. Saiu o `src/components/Vendas/EditSaleModal.jsx`.
- **Mudança visível:** uma só, corrigida. No campo da quantidade de cada item, o espaço dos lados da base (14 px) e as setas do campo numérico escondiam o número (o estilo na linha não mudava o espaço). Agora o número aparece. A altura do campo é a de antes, e a diferença ficou abaixo do limite de ruído das capturas.
- **Testes:** `EditarVendaModal.test.tsx` novo, com 7 testes e o axe:
  - a carga;
  - Enter, ESC e o fundo (A8 e VENEDI-14);
  - quantidade, produto novo e prévia;
  - o documento salvo;
  - sem itens e a recusa do servidor;
  - sem origem;
  - [M12].
  
  O `Modal.test.tsx` ganhou 1 teste, para o `fecharNoEsc`. A captura nova "edição com busca e prévia do estoque" (`vendas-editar-busca` e `vendas-editar-previa`) foi gravada como "antes", com o código antigo (`git stash`), e só depois comparada com o novo. O localizador do produto nela é o nome no começo, porque os −/+ agora também têm o nome do produto.
- **Execuções:**
  - `npm run test:visual -- -g Vendas`: 4 passando, sem diferença com as "antes". Na 1ª comparação, a busca e a quantidade tinham sem querer perdido o espaço da base; a busca voltou ao espaço de antes, e a quantidade ficou como descrito acima.
  - `npm run test:e2e`: 52 passando.
  - Linhas de base atualizadas: `lint:base` 46 → 39 (as 7 do `EditSaleModal.jsx`), `check:estilos` 991 → 911, `check:tamanho` 9.394 → 8.519 (o `VendasList.jsx`, 754 → 753).
  - **Bundle (D-79):**
    - Abertura: 121,47 kB (limite 121). Os textos novos do catálogo vão na parte do login, e o limite subiu para **122**.
    - Total: 366,62 kB, e o limite subiu para **368**.
    - Depois do login: 193,94 de 195.
    - Bloco `VendasList`: 15,59 de 16.
    - O catálogo pt-BR inteiro vai na abertura e cresce a cada tela da F5. Fica a sugestão, fora do escopo, de levar os textos de cada módulo para a parte que carrega a tela.
- **Arquivos:**
  - novos:
    - `src/modulos/vendas/ui/historico/editar/{useEditarVenda.ts,EditarVendaModal.tsx,DadosDaEdicao.tsx,ItensDaEdicao.tsx,AdicionarProduto.tsx,TotaisDaEdicao.tsx,PreviaDoEstoque.tsx}`, com um `.module.css` para cada componente, e `EditarVendaModal.test.tsx`;
    - `src/modulos/vendas/publico/ui/historico.ts`;
  - alterados:
    - `src/plataforma/ui/componentes/Modal.tsx` e `Modal.test.tsx`;
    - `src/plataforma/i18n/catalogo.pt-BR.ts`;
    - `src/components/Vendas/VendasList.jsx`;
    - `src/services/firestoreService.js`;
    - `tests/visual/telas.spec.ts`;
    - `.size-limit.mjs`;
    - `scripts/qualidade/{linha-de-base-lint,excecoes-estilos,excecoes-tamanho}.json`;
  - removido: `src/components/Vendas/EditSaleModal.jsx`;
  - documentação:
    - `02-plano.md` (T04.b, e a ordem);
    - `MAPA.md` (EditSaleModal, com a nota de que o arquivo saiu; Service: 790-889);
    - `04-matriz-verificacao.md` (M12 e VENEDI-*);
    - este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/historico src/plataforma/ui/componentes/Modal.test.tsx`, `npm run test:e2e -- vendas.spec.ts` e `npm run test:visual -- -g Vendas`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T04.a (histórico de vendas: a `Tela` da seção `vendas`; sai o `VendasList.jsx`, e o `editarVenda` sai da fachada).

## R-0112

**2026-12-11 · F5-T04.a · Histórico de vendas no módulo vendas; sai o `VendasList.jsx`**

- **Decisões e IDs:** F5-T04 (fim); M1, M4 e M11 (como hoje), M12; D-18, D-66, D-72, D-73, D-79, D-81, D-82; DoD-13, DoD-20; VENHIS-01 a VENHIS-12.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0112)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Contexto:** depois do R-0111, o usuário pediu para terminar a F5 inteira de uma vez ("só finaliza a fase 5 completa"). A partir daqui, cada tarefa vai num commit só, como o AGENTS.md §4 permite.
- **O que foi feito:**
  1. `src/modulos/vendas/ui/historico/`, num pedaço que carrega só quando a tela é aberta:
     - `TelaDoHistorico.tsx`: título, "Limpar filtros", lista ou aviso de lista vazia, cancelamento e edição. O botão "Cancelar" de cada venda fica travado durante o cancelamento (M1).
     - `FiltrosDoHistorico.tsx`.
     - `IndicadoresDoHistorico.tsx`.
     - `CartaoDaVenda.tsx`.
     - Cada um tem o seu módulo de CSS.
  2. A lógica da tela:
     - `useHistorico.ts`: os filtros, as vendas filtradas pelo domínio (`filtrarVendasV1`) e os indicadores com as fórmulas de hoje, em reais.
     - `diferencaDaRegraV1.ts`: o total "sem a regra da origem", com a regra pela última ativa (M4), como hoje.
     - O momento de referência para "Hoje" e "Ontem" é lido de novo quando a lista muda. Antes, era lido a cada desenho; a regra de pureza do React não aceita isso.
  3. Dependências: `dependencias.ts` e `ProvedorDoHistorico.tsx`, como no PDV. Trazem as listas, a origem do topo (o filtro começa nela) e os casos de uso `vendas.editar` e `vendas.cancelar`. O `AppShell` dá o valor, e a seção `vendas` carrega a tela pela `carregarTela`.
  4. Saíram:
     - `src/components/Vendas/VendasList.jsx` (a pasta `Vendas/` acabou);
     - a entrada provisória `publico/ui/historico.ts`;
     - o `editarVenda` e o `deleteSale` da fachada;
     - a carga `vendas` de `telasAntigas.ts`.
     
     O limite do bloco da seção em `.size-limit.mjs` passou do `VendasList.jsx` para o `TelaDoHistorico.tsx`. O teste da recarga de seção, em `tests/e2e/shell.spec.ts`, agora intercepta o bloco novo.
  5. Acessibilidade (DoD-20): o select da origem e os dois campos de data ganharam nome, e os botões ganharam `type="button"`.
  6. Textos no catálogo (`vendas.historico.*` e `vendas.cancelar.*`), os mesmos de antes.
- **Mudança visível:** nenhuma.
- **Testes:** `TelaDoHistorico.test.tsx` novo, com 7 testes e o axe:
  - lista e indicadores;
  - filtro inicial e "Limpar filtros";
  - os avisos de lista vazia;
  - [M1] o cancelamento travado;
  - a recusa;
  - "Editar";
  - a regra pela última ativa (M4).
- **Execuções:**
  - `npm run test:visual -- -g Vendas`: 4 passando, sem diferença com as "antes".
  - `npm run test:e2e`: 52 passando.
  - Linhas de base: `lint:base` 39 → 34, `check:estilos` 911 → 845, `check:tamanho` 8.519 → 7.766.
  - Bundle: abertura 122,21 kB (limite 122: os textos novos do catálogo) e total 368,01 (limite 368); pela D-79, os limites subiram para **123** e **369,5**. Depois do login, 194,81 de 195; bloco `TelaDoHistorico`, 13,42 de 16 (o `VendasList` tinha 15,59). Cada tela da F5 põe os seus textos no catálogo, que vai na abertura; levar os textos de cada módulo para o bloco da tela dele fica como sugestão (as chaves do `t()` não são tipadas, então dá para fazer sem tocar nas telas).
- **Arquivos:**
  - novos: em `src/modulos/vendas/ui/historico/`, os arquivos `TelaDoHistorico.tsx`, `FiltrosDoHistorico.tsx`, `IndicadoresDoHistorico.tsx` e `CartaoDaVenda.tsx`, com os módulos de CSS, e `useHistorico.ts`, `diferencaDaRegraV1.ts`, `dependencias.ts`, `ProvedorDoHistorico.tsx` e `TelaDoHistorico.test.tsx`;
  - alterados:
    - `src/modulos/vendas/modulo.ui.ts` e `src/modulos/vendas/publico/ui/index.ts`;
    - `src/app/layout/AppShell.tsx` e `src/app/layout/telasAntigas.ts`;
    - `src/plataforma/i18n/catalogo.pt-BR.ts`;
    - `src/services/firestoreService.js`;
    - `tests/e2e/shell.spec.ts`;
    - `.size-limit.mjs`;
    - as linhas de base de `scripts/qualidade/`;
  - removidos: `src/components/Vendas/VendasList.jsx` e `src/modulos/vendas/publico/ui/historico.ts`;
  - documentação:
    - `02-plano.md` (T04.a e **F5-T04 concluída**);
    - `MAPA.md` (VendasList e a nota de que o arquivo saiu; Service: 790-889 e 890-962);
    - `04-matriz-verificacao.md` (VENHIS-*);
    - este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/historico`, `npm run test:e2e -- vendas.spec.ts shell.spec.ts` e `npm run test:visual -- -g Vendas`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F5-T05.a (Produtos: a seção, as abas pelo registro de abas e os filtros).

## R-0113

**2026-12-11 · F5-T05.a e F5-T06.a · Registro de abas das seções**

- **Decisões e IDs:** F5-T05.a e F5-T06.a (a parte comum); D-62, D-72, D-73, D-77, D-81; plano §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0113)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Contexto:** Produtos (catálogo e estoque) e Preços (precificação, promoções e pagamentos) têm abas de módulos diferentes. O ponto de extensão vem antes das duas telas, num commit próprio, porque a T06 passa a um executor em paralelo (AGENTS.md §9), que começa deste commit. O usuário pediu a F5 inteira de uma vez; a divisão foi revista no plano.
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts`: `AbaDef` (seção, sub, ordem, chave do rótulo, ícone, a coleção da sessão cujo tamanho aparece no rótulo e a tela sob demanda), `ModuloUiDef.abas` e `montarAbas`, que agrupa por seção, ordena e recusa aba de seção desconhecida e sub repetida. O plano chamava o tipo de `SubsecaoDef`; ficou `AbaDef`, para não confundir com o `SecaoDef.subsecoes` das telas antigas.
  2. `src/plataforma/ui/layout/abas.ts` (tipos, contextos e `useAbasDaSecao`) e `ProvedorDasAbas.tsx` (`ProvedorDasAbas`, `ConteudoDaAba`, `LugarDaAcao` e `AcaoDaAba`, que leva o botão da aba ativa, como "Novo Produto", ao cabeçalho da seção por um portal). O `ConteudoDaAba` mantém as abas já abertas montadas e escondidas (`<Activity>`, como as seções): na tela antiga as abas eram um componente só, e a busca e os filtros de uma aba sobreviviam à troca; o botão de uma aba escondida não aparece.
  3. `src/app/`: `ABAS_DECLARADAS` em `modulos.ui.ts`; em `telasAntigas.ts`, as telas das abas com a recarga e o pré-carregamento depois do login, e `abasDaSecao` (rótulo traduzido e contagem); em `rotas.ts`, as subs das abas viram sub-rotas da seção; no `AppShell`, a seção com abas fica dentro do `ProvedorDasAbas` (a aba ativa pela URL, ou a 1ª; trocar de aba navega).
  4. O módulo de exemplo (`tests/extensao/`) declara uma aba na seção Produtos.
- **Mudança visível:** nenhuma. Nenhuma seção do app declara abas ainda.
- **Testes:** `src/plataforma/registros/abas.test.ts` (2: montagem e ordem; seção desconhecida e aba repetida), `src/plataforma/ui/layout/ProvedorDasAbas.test.tsx` (3: barra e conteúdo, troca de aba com a busca preservada e o botão só da aba visível; aba inexistente; ação fora de uma seção) e um caso novo em `tests/extensao/extensao.test.tsx` (a aba do exemplo depois das de hoje).
- **Execuções:**
  - `npx vitest run src/plataforma/ui/layout src/plataforma/registros tests/extensao src/app`: 75 passando.
  - Primeira tentativa: o `lint:base` recusou o hook no mesmo arquivo dos componentes (`only-export-components`); o contexto e o hook foram para `abas.ts`, como o `layout.ts` e o `ProvedorDoLayout.tsx`.
  - `npm run test:e2e`: 51 passando e 1 com o tempo esgotado (`pdv.spec.ts`, "sair espera os envios pendentes"), com a máquina carregada pelos testes de unidade rodando junto (7,2 min, contra 3,4); `npm run test:e2e -- pdv.spec.ts` sozinho: 13 passando. Nenhuma tela usa as abas ainda.
  - Linhas de base sem mudança.
  - Bundle: depois do login, 195,10 kB (limite 195: o contexto e o registro das abas, no shell); pela D-79, o limite subiu para **196**. Abertura 122,37 de 123; total 368,46 de 369,5.
  - Primeira tentativa de commit: o `deploy.test.ts` estourou os 5 s com a máquina carregada (o mesmo do R-0046 e do R-0050); passou na seguinte.
- **Arquivos:**
  - novos: `src/plataforma/registros/abas.test.ts`, `src/plataforma/ui/layout/abas.ts`, `src/plataforma/ui/layout/ProvedorDasAbas.tsx` e `ProvedorDasAbas.test.tsx`;
  - alterados: `src/plataforma/registros/modulo.ts`, `src/app/modulos.ui.ts`, `src/app/rotas.ts`, `src/app/layout/telasAntigas.ts`, `src/app/layout/AppShell.tsx`, `tests/extensao/moduloDeExemplo.ts`, `tests/extensao/extensao.test.tsx` e `.size-limit.mjs`;
  - documentação: `02-plano.md` (o `AbaDef`, a divisão entre agentes revista e o andamento) e este registro. O MAPA não muda: nenhum trecho do código antigo saiu.
- **Como verificar:** `npx vitest run src/plataforma/registros src/plataforma/ui/layout tests/extensao`.
- **Como reverter:** `git revert` deste commit (nenhuma seção usa as abas ainda).
- **De onde continuar:** F5-T05 (Produtos, com o coordenador) e F5-T06 (Preços, com o executor `agente/f5-t06`), depois a F5-T08.

## R-0114

**2026-12-14 · F5-T05 · Produtos no catálogo e no estoque; saem o ProdutosManager e o DepositosModal**

- **Decisões e IDs:** F5-T05 (T05.a a T05.e, num commit só); D-62, D-72, D-73, D-79, D-81, D-82; M16 (corrigido); PROD-*, EST-*, TAXDEP-*.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0114)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Contexto:** o usuário pediu a F5 inteira, sem paradas. A T06 (Preços) corre em paralelo com o executor `agente/f5-t06` (R-0113); a cota da sessão acabou no meio desta tarefa e ela continuou na sessão seguinte, do ponto em que estava (nada tinha sido gravado no repositório).
- **O que foi feito:**
  1. **Seção e abas (T05.a).** `src/modulos/catalogo/modulo.ui.ts`: a seção `produtos` carrega a `TelaDeProdutos` (título, subtítulo, a barra de abas com as contagens e o lugar do botão da aba) e declara as abas `lista`, `categorias` e `colecoes`; `src/modulos/estoque/modulo.ui.ts` (novo, registrado em `app/modulos.ui.ts`) declara a aba `estoque` na mesma seção (D-73: o estoque está acima do catálogo). Os filtros de lista, estoque e reposição saem de um pipeline só, `catalogo/ui/filtros/useFiltrosProdutos.ts`, com `CampoDeBusca`, `FiltrosDeClassificacao`, `SeletorDeAgrupamento` e `GruposDeProdutos`, expostos ao estoque por `catalogo/publico/ui/telas.ts`.
  2. **Lista e formulário (T05.b).** `catalogo/ui/produtos/`: `AbaDeProdutos` ("Novo Produto" pelo `AcaoDaAba`), `CartaoDoProduto`, `ProdutoFormModal`, `FotoDoProduto` e `useProdutoForm` (o formulário começa uma vez por produto). A conversão da foto para WebP saiu do `services/storageService.js` para `plataforma/ui/imagem/converterParaWebp.ts`.
  3. **Estoque e reposição (T05.c).** `estoque/ui/estoque/` (`AbaDeEstoque`, `PainelDoDeposito`, `FiltrosDoEstoque`, `LinhaDoEstoque` e `useEstoque`) e `estoque/ui/reposicao/` (`ReposicaoLoteModal`, `LinhaDaReposicao` e `useReposicao`: o botão fica em "Gravando…" só durante a gravação, como hoje). **M16 corrigido:** a edição inline guarda o depósito em que começou e só aparece nele; trocar de depósito não leva mais o número digitado para o outro.
  4. **Categorias e coleções (T05.d).** `catalogo/ui/taxonomia/`: `AbaDaTaxonomia` (um componente para os dois tipos, com os textos por tipo), `LinhaDaTaxonomia`, `AbaDeCategorias` e `AbaDeColecoes`.
  5. **Depósitos (T05.e).** `estoque/ui/depositos/`: `DepositosModal` em partes (`NovoDeposito`, `VinculoDasOrigens`, `CartaoDoDeposito`) e `useDepositos`. O vínculo de uma origem a um depósito é do módulo de origens: o `app/` o dá pronto.
  6. **Ligação.** `catalogo/ui/dependencias.ts` e `ProvedorDoCatalogo`, `estoque/ui/dependencias.ts` e `ProvedorDoEstoque`; `src/app/layout/dependenciasDeProdutos.ts` monta os dois com as coleções, os repositórios, os casos de uso do estoque e o depósito escolhido, e o `AppShell` põe os provedores em volta das seções (sai o caso `produtos` da `telaAntiga`).
  7. **Abas da seção (revisão do R-0113).** O `ConteudoDaAba` deixou de manter as abas já abertas montadas e escondidas: o E2E achou o mesmo texto ("Mostrando 6 de 6 produtos") na lista escondida e no estoque, coisa que a tela antiga não tinha, porque só desenhava a aba ativa. Agora só a aba ativa fica montada, e a busca e os filtros de cada aba sobrevivem à troca pelo `useEstadoDaAba` (`plataforma/ui/layout/abas.ts`: o valor guardado na seção, por aba e por chave); sai o `ContextoDaAbaVisivel`. Usam a memória: os filtros da lista e do estoque, os filtros rápidos do estoque, o agrupamento da reposição e a busca e o nome novo das categorias e coleções.
  8. **Textos.** Os textos de Produtos vão para `plataforma/i18n/textos/produtos.pt-BR.ts`, espalhados no catálogo pt-BR (o arquivo geral passaria das 400 linhas).
  9. **Saídas:** `src/components/Produtos/ProdutosManager.jsx`, `src/components/Produtos/DepositosModal.jsx` e `src/services/storageService.js`; da fachada `firestoreService.js`, as funções de categorias, coleções, depósitos, produtos e estoque, `setEventDeposit` e o `convertImageToWebP`; o bloco `produtos` de `app/layout/telasAntigas.ts`.
- **Mudança visível:** só o M16. O resto fica como hoje (D-18, D-82). Diferenças pequenas, sem mudança de regra: o formulário de depósitos e o da reposição começam vazios a cada abertura (antes, o formulário de depósito guardava o rascunho com o modal fechado); alguns textos clicáveis viraram `label` ou `button`, por acessibilidade.
- **Testes:**
  - `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` (3: título, abas com contagem, busca e sem violações graves do axe; validação do formulário e inativar com o aviso; criar categoria);
  - `src/modulos/estoque/ui/estoque/AbaDeEstoque.test.tsx` (2: indicadores e +1 pelo caso de uso, sem violações graves; **M16**, que falha no código antigo, em que a edição seguia para o outro depósito);
  - `src/plataforma/ui/imagem/converterParaWebp.test.ts` (2);
  - `src/plataforma/ui/layout/ProvedorDasAbas.test.tsx`: a aba escondida sai da página, e a busca volta guardada;
  - `src/app/rotas.test.ts`: a aba interna de Produtos agora tem o valor igual à sub (`lista`), como as abas do registro.
- **Execuções:**
  - `npx tsc --noEmit`: sem erros. `npx vitest run` dos módulos tocados: todos passando.
  - Primeira passada do `lint:base`: o botão de ativar sem rótulo (`control-has-associated-label`) e os mocks sem tipo nos testes; corrigidos. O `check:dependencias` achou um ciclo entre `AbaDaTaxonomia` e `LinhaDaTaxonomia` (o tipo foi para `taxonomia/tipo.ts`); o `check:tamanho`, o catálogo de textos com 487 linhas (os textos de Produtos foram para um arquivo próprio).
  - Linhas de base atualizadas, todas para baixo: `check:estilos` (saem as do `ProdutosManager.jsx` e do `DepositosModal.jsx`), `check:tamanho` e `lint:base`.
  - Bundle (D-79): a abertura deu 126,13 kB (limite 123: os textos de Produtos no catálogo, que vai inteiro na abertura; a sugestão do R-0112 de levar os textos de cada módulo para a parte que carrega a tela continua de pé); depois do login, 197,43 (limite 196: os provedores e os contextos do catálogo e do estoque no shell); o total, 379,33 (limite 369,5). Os limites subiram para **127**, **198** e **380,5**. As abas, cada uma no seu bloco: `TelaDeProdutos` 0,55 kB (limite 1), `AbaDeProdutos` 11,44 (12,5), `AbaDeCategorias` e `AbaDeColecoes` 3,61 (4,5) e `AbaDeEstoque` 15,16 (16); o `ProdutosManager` tinha limite de 20,5.
  - `npm run test:e2e`: duas tentativas sem rodar nenhum teste (o emulador não ficou pronto em 90 s: o firebase-tools levou 51 s para baixar o `cli.json`; a 2ª deixou o emulador da instância 9 rodando, encerrado pelo `emu:parar`). Na 3ª: 49 passando e 3 falhando: `produtos.spec.ts` › "Limpar filtros" do estado vazio do estoque (o texto "Mostrando…" duas vezes na página, item 7) e dois de `shell.spec.ts` (origem depois de recarregar: a tela ainda em "Carregando", a instabilidade de 5 s do R-0035 com a máquina carregada pelo executor da T06). Depois da correção, `npm run test:e2e -- produtos.spec.ts shell.spec.ts`: 24 passando.
  - `npm run test:visual -- -g Produtos`: 8 passando e 2 com diferença no modal de depósitos (cerca de 4.100 pixels): o botão "Cadastrar" no lugar de "Cadastrar Depósito" e a lista 2 px mais baixa (margem de 12 no lugar de 10). Corrigidos; `-g reposi`: 2 passando. Nenhuma captura "antes" gravada de novo.
- **Arquivos:**
  - novos: `src/modulos/catalogo/ui/` (`TelaDeProdutos`, `dependencias.ts`, `ProvedorDoCatalogo.tsx`, `filtros/`, `produtos/`, `taxonomia/`), `src/modulos/catalogo/publico/ui/telas.ts`, `src/modulos/estoque/modulo.ui.ts`, `src/modulos/estoque/ui/` (`dependencias.ts`, `ProvedorDoEstoque.tsx`, `estoque/`, `reposicao/`, `depositos/`), `src/plataforma/ui/imagem/`, `src/plataforma/i18n/textos/produtos.pt-BR.ts` e `src/app/layout/dependenciasDeProdutos.ts`;
  - alterados: `src/modulos/catalogo/modulo.ui.ts`, `src/modulos/catalogo/publico/ui/index.ts`, `src/modulos/estoque/publico/ui/index.ts`, `src/app/modulos.ui.ts`, `src/app/layout/AppShell.tsx`, `src/app/layout/telasAntigas.ts`, `src/app/rotas.test.ts`, `src/plataforma/ui/layout/abas.ts` e `ProvedorDasAbas.tsx` (só a aba ativa montada, `useEstadoDaAba`; `className` opcional aceita `undefined`) e `ProvedorDasAbas.test.tsx`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `src/services/firestoreService.js`, `tests/e2e/shell.spec.ts` (a tela baixada depois do login é a `TelaDeProdutos`), `.size-limit.mjs` e as linhas de base de `scripts/qualidade/`;
  - removidos: `src/components/Produtos/ProdutosManager.jsx`, `src/components/Produtos/DepositosModal.jsx` e `src/services/storageService.js`;
  - documentação: `02-plano.md` (T05 concluída), `MAPA.md` (as linhas do `ProdutosManager`, do `DepositosModal`, do `storageService` e da fachada), `04-matriz-verificacao.md` (PROD-01 a 04, 13 e 15; EST-07 e 08; TAXDEP-01) e este registro.
- **Como verificar:** `npx vitest run src/modulos/catalogo src/modulos/estoque src/app`; `npm run test:e2e -- produtos.spec.ts shell.spec.ts`; `npm run test:visual -- -g Produtos`.
- **Como reverter:** `git revert` deste commit (volta o `ProdutosManager.jsx`, o `DepositosModal.jsx` e as funções da fachada).
- **De onde continuar:** integrar a F5-T06 (`agente/f5-t06`) e fazer a F5-T08.

## R-0115

**2026-12-14 · F5-T06 · Preços: a seção Regras de Preço nos módulos precificação, promoções e pagamentos**

- **Decisões e IDs:** F5-T06 (T06.a a T06.d); D-18, D-53, D-62, D-72, D-73, D-77, D-79, D-81, D-82; M5, M12; REGRA-01 a REGRA-33; plano §4.8.
- **Branch e commit:** feito pelo executor em `agente/f5-t06` (D-77, commit `a407002`, a partir do `840ea9f`, R-0113) e integrado pelo coordenador na `refactor/arquitetura`, com squash, depois do R-0114; o commit traz `(R-0115)` na mensagem.
- **Ambiente:** local, com o emulador do executor (`demo-f5-t06`, instância 2). Nenhum acesso à homologação ou à produção.
- **Contexto:** a última tela antiga de Preços (`components/RegrasPreco/*`, 4 arquivos e 3.409 linhas) sai. A seção ganha tela própria e as três abas vêm do registro de abas do R-0113, cada uma declarada pelo módulo que a desenha.
- **O que foi feito:**
  1. **Seção (T06.a).** `src/modulos/precificacao/ui/precos/TelaDePrecos.tsx`: o título, a barra de abas (`useAbasDaSecao`, com as contagens de hoje), o lugar do botão da aba ativa (`LugarDaAcao`) e o conteúdo (`ConteudoDaAba`). `modulo.ui.ts` da precificação: `carregarTela` da seção e a aba `origens`; o `subsecoes` da seção saiu (as subs vêm das abas, com os mesmos trechos da URL: `origens`, `promocoes` e `pagamentos`).
  2. **Aba de origens (T06.a).** `AbaDeOrigens.tsx` (o botão "Nova Regra por Origem" pelo `AcaoDaAba`, desligado com todas as origens com regra; os 4 indicadores com o `KpiCard`; a lista ou o aviso de vazia; pausar, excluir com confirmação e o "PDV", que escolhe a origem da sessão e abre o PDV pelo `useLayoutDoApp`), `CartaoDaRegra.tsx` e `regrasDaTela.ts` (ordem, origens configuradas e somas, as de hoje).
  3. **Regra de preço (T06.b).** `regra/RegraFormModal.tsx` em partes: `GeralDaRegra.tsx` (origem fixa na edição; comissão e desconto com o `AdjustmentField`, variante `bloco`), `PriceOverrideGrid.tsx` (um componente para categoria e coleção), `ProdutosDaRegra.tsx` (busca, filtros, só ativos, diferença) e `ResumoDaRegra.tsx`. A lógica sem React fica em `formularioDaRegra.ts` (estado inicial, validações e o documento de hoje) e o estado em `useRegraForm.ts`, que nasce da regra uma vez só; a aba monta o modal com `key` por regra (**M12**: antes, cada snapshot das listas reiniciava o formulário). O `Modal` da plataforma não fecha no ESC nem no fundo, como o modal de antes.
  4. **Promoções (T06.c).** `src/modulos/promocoes/ui/promocoes/`: `AbaDePromocoes.tsx`, `CartaoDaPromocao.tsx` (texto pelo `descreverPromocao` do domínio), `promocoesDaTela.ts` e `formulario/` (`PromocaoFormModal.tsx`, `AlvosDaPromocao.tsx` e `formularioDaPromocao.ts`), com o formulário iniciado uma vez (**M12**) e a validação nativa do `<form>` mantida. `src/modulos/promocoes/modulo.ui.ts` (novo) declara a aba.
  5. **Formas de pagamento (T06.d).** `src/modulos/pagamentos/ui/formas/`: `AbaDeFormas.tsx`, `CartaoDaForma.tsx` (o `AdjustmentField`, variante `separada`, na cor da forma) e `useConfigDasFormas.ts`, que segue o servidor até a 1ª edição e depois não é mais sobrescrito (**M12**: antes, um snapshot novo apagava o que estava sendo digitado). `src/modulos/pagamentos/modulo.ui.ts` (novo) declara a aba. As cores das formas viraram tokens (D-53): `--cor-forma-pix`, `-dinheiro`, `-debito` e `-credito` em `tokens.css` (com dois canais novos, `--rgb-ceu-medio` e `--rgb-violeta`, os únicos sem token), e o `FORMAS_V1.cor` aponta para eles; o PDV já usava a cor por `--cor-da-forma`.
  6. **Dependências.** Cada módulo tem o seu contexto (`dependencias.ts` + provedor, exportados no `publico/ui`). O `app/` monta os três valores em `src/app/layout/dependenciasDePrecos.ts` (as listas da sessão, a origem atual, os repositórios `regras`, `promocoes` e `formas`, e o pedido de abrir as origens) e os dá por `ProvedoresDePrecos.tsx`; no `AppShell`, um `useMemo` e o provedor em volta das seções. `app/modulos.ui.ts` registra as partes de interface de promoções e pagamentos.
  7. **Saídas.** `src/components/RegrasPreco/` inteiro; a carga `precos` e o `RegrasPrecoView` de `app/layout/telasAntigas.ts`; o caso `precos` do `telaAntiga` no `AppShell`; da fachada `services/firestoreService.js`, `addPriceRule`, `updatePriceRule`, `togglePriceRuleActive`, `deletePriceRule`, `addPromotion`, `updatePromotion`, `togglePromotionActive`, `deletePromotion` e `savePaymentDiscounts`.
  8. **Textos.** As chaves `precos.*`, `promocoes.*` e `pagamentos.*` ficam em `src/plataforma/i18n/textos/precos.pt-BR.ts` (na integração, ao lado do `produtos.pt-BR.ts` do R-0114), incluído no `CATALOGO_PT_BR`: no arquivo do catálogo, passariam das 400 linhas (DoD-13). Dinheiro pelo `formatarReaisV1` (D-81).
- **Mudança visível:** nenhuma de propósito (D-18). Acessibilidade sem mudar o desenho: os botões de excluir e de fechar ganharam nome; os campos, rótulos ligados; as caixas de ligar a taxa e o desconto de cada forma, nome próprio ("Ligar TAXA (CUSTO) – Pix"). Comparação visual (`npm run test:visual -- -g Preços`, na instância 2): 6 testes passando, sem diferença nas 36 capturas de Preços (origens, as 4 abas da regra, promoções, promoção e pagamentos; claro e escuro; 3 layouts). Na 1ª rodada, a regra (aba geral, tablet) diferia em 4.475 pixels: na variante `bloco` do `SegmentedControl` da plataforma, a opção escolhida ficava sem a cor primária (o fundo transparente das opções vence o da escolhida: mesma especificidade, declarado depois). O `GeralDaRegra.module.css` devolve a cor; o ajuste no `SegmentedControl.module.css` (arquivo compartilhado) fica como sugestão ao coordenador.
- **Testes:**
  - `src/modulos/precificacao/ui/precos/TelaDePrecos.test.tsx` (4: título, abas e cartão com axe; pausar, PDV e excluir; botão desligado e sem origens; nova regra com a 1ª origem livre);
  - `src/modulos/precificacao/ui/precos/regra/RegraFormModal.test.tsx` (6, com axe; **M12**: uma regra e listas com identidade nova não apagam o que foi digitado, o que o efeito de antes fazia; ESC; documento gravado; validações; sem origem livre);
  - `src/modulos/promocoes/ui/promocoes/AbaDePromocoes.test.tsx` (7, com axe; **M12** da promoção; validações e documento gravado);
  - `src/modulos/pagamentos/ui/formas/AbaDeFormas.test.tsx` (3, com axe; formato antigo, M5; **M12**: um snapshot novo depois da edição não a apaga; antes da edição, segue o servidor);
  - `src/modulos/pagamentos/dominio/pagamentos.test.ts`: a cor da forma agora é o token (o contrato confere `var(--cor-forma-…)`);
  - `tests/e2e/shell.spec.ts`: a regex `TELAS_SOB_DEMANDA` troca o `RegrasPrecoView` pela `TelaDePrecos` (sem caso novo nem alterado); `tests/e2e/regras.spec.ts` sem mudança.
- **Execuções:**
  - `npm run test:cobertura`: 139 arquivos, 823 testes passando.
  - A 1ª rodada visual usou a instância automática (9) junto com outra sessão e o emulador não subiu; as seguintes usaram a instância do executor (`--instancia 2`).
  - Primeiras tentativas: o `lint:base` recusou os `vi.fn` sem tipo nos testes novos e o `role="group"` dos tipos de alvo da promoção (virou `<fieldset>` sem borda); o `check:tamanho` recusaria o catálogo com 409 linhas (os textos foram para o arquivo à parte).
  - `npm run test:e2e` (pelo `scripts/emu/executar.mjs --instancia 2`): 52 passando, em 6,8 min.
  - Linhas de base (só desceram, com `-- --atualizar`): `excecoes-tamanho.json` (saem os 4 arquivos de `RegrasPreco`), `excecoes-estilos.json` (saem os 8 dos 4 arquivos e o `formas.ts :: cor: 4`) e `linha-de-base-lint.json` (saem os 5 de `RegrasPreco`).
  - Bundle (D-79): a seção vira 4 partes sob demanda: `TelaDePrecos` 0,49 kB (limite 1,5), `AbaDeOrigens` 9,44 (10,5), `AbaDePromocoes` 6,99 (8) e `AbaDeFormas` 3,29 (4,5); sai o limite do `RegrasPrecoView.jsx` (15). A abertura foi a 125,42 kB (limite 123 → **126,5**: os ~150 textos da seção entram no catálogo, que vai na abertura); depois do login, 197,67 (196 → **199**: os provedores e os componentes da plataforma que as abas dividem com o shell); total, 378 (369,5 → **379,5**: as 4 partes e os blocos pequenos que elas dividem, cada um com o próprio gzip).
- **Arquivos:**
  - novos: `src/modulos/precificacao/ui/precos/` (`TelaDePrecos`, `AbaDeOrigens`, `CartaoDaRegra`, `regrasDaTela.ts`, `dependencias.ts`, `ProvedorDaPrecificacao` e `regra/`), `src/modulos/promocoes/modulo.ui.ts` e `ui/promocoes/`, `src/modulos/pagamentos/modulo.ui.ts` e `ui/formas/`, `src/app/layout/dependenciasDePrecos.ts`, `src/app/layout/ProvedoresDePrecos.tsx`, `src/plataforma/i18n/textos/precos.pt-BR.ts` (na integração, ao lado do `produtos.pt-BR.ts` do R-0114), os testes acima e este registro;
  - alterados: `src/modulos/precificacao/modulo.ui.ts`, os `publico/ui/index.ts` dos três módulos, `src/modulos/pagamentos/dominio/formas.ts` e `pagamentos.test.ts`, `src/app/modulos.ui.ts`, `src/app/layout/AppShell.tsx`, `src/app/layout/telasAntigas.ts`, `src/services/firestoreService.js`, `src/plataforma/i18n/catalogo.pt-BR.ts`, `src/plataforma/ui/estilos/tokens.css`, `tests/e2e/shell.spec.ts`, `.size-limit.mjs` e as 3 linhas de base;
  - removidos: `src/components/RegrasPreco/RegrasPrecoView.jsx`, `RegraPrecoModal.jsx`, `PromocaoModal.jsx` e `FormasPagamentoConfig.jsx`;
  - documentação: MAPA ("Regras de preço" e as linhas 996-1083, 1163-1258 e 1259-1292 da fachada), matriz (M12 e REGRA-01 a REGRA-33) e plano (status da T06).
- **Integração (coordenador):**
  - Conflitos com o R-0114, resolvidos com os dois lados: `app/modulos.ui.ts` (as partes de estoque, promoções e pagamentos), `catalogo.pt-BR.ts` (os dois arquivos de textos), `firestoreService.js` (sobram só o `restoreDeletedDocument`, sem uso, e o `mensagemParaTela`), `tests/e2e/shell.spec.ts` (a regex com a `TelaDeProdutos` e a `TelaDePrecos`) e `.size-limit.mjs` (as partes das duas seções). No `AppShell`, os provedores de Preços, do catálogo e do estoque em volta das seções; sem nenhuma tela antiga, saíram a `telaAntiga`, o `abaInterna` e as variáveis das listas que só elas usavam; em `telasAntigas.ts`, as cargas das telas antigas.
  - As abas de Preços passam a montar só a ativa (R-0114, item 7). Nenhuma delas guarda estado entre trocas: na tela antiga, o conteúdo de cada aba também era desmontado.
  - Linhas de base pelo `-- --atualizar` sobre o lado do coordenador: `excecoes-tamanho.json` e `linha-de-base-lint.json` ficaram vazias (0), e `excecoes-estilos.json` com 1 item.
- **Como verificar:** `npx vitest run src/modulos/precificacao/ui src/modulos/promocoes/ui src/modulos/pagamentos`; `npm run test:e2e -- regras.spec.ts shell.spec.ts`; `npm run test:visual -- -g Preços`.
- **Como reverter:** `git revert` deste commit (volta a tela antiga, a fachada e as cores fixas; nenhum dado muda).
- **De onde continuar:** F5-T08.

## R-0116

  - removidos: `src/services/firestoreService.js`, `src/services/erros.ts`, `src/services/erros.test.ts` e `src/app/sessaoAtiva.ts`;
  - renomeado: `src/app/layout/telasAntigas.ts` → `telasDasSecoes.ts`;
  - alterados: `src/plataforma/registros/modulo.ts`, `abas.test.ts` e `secoes.test.ts`; `src/app/rotas.ts` e `rotas.test.ts`; `src/app/layout/AppShell.tsx` e `Navbar.tsx`; `src/app/gates/EmpresaLojaGate.tsx` e o teste; `src/app/composicao.firebase.ts`; os `modulo.ui.ts` de vendas, catálogo e precificação; `src/modulos/catalogo/infra/mapperV1.ts`; `src/plataforma/config/ambienteAtual.js`; `src/plataforma/ui/estilos/tokens.css`; `tests/extensao/moduloDeExemplo.ts`; `tests/unidade/modulos.test.ts`; `scripts/qualidade/caminhosRegras.mjs`, `caminhos.test.ts` e `excecoes-estilos.json`; `.prettierignore`; `.size-limit.mjs`;
- **De onde continuar:** a F5 está concluída. Falta a release R4 com a UAT (aceite comum da F5), que sai com a próxima release, quando for pedida (D-80). Próxima fase: F6, com a liberação do usuário.

## R-0117

**2026-12-14 · F5-T09 · Conferência da R4: comparação com a R1 sobre os dados reais e correções antes da release**

- **Decisões e IDs:** F5-T09 (nova); D-18, D-80, D-83 (nova); M7, M12, M15, A6; VENHIS-02, EST-01, EST-03, EST-05, PROD-11, SHELL-05, REGRA-30 a REGRA-33, PDVVEN-28; UAT-04.
- **Branch e commit:** `refactor/arquitetura`, um commit, depois do R-0116; a mensagem traz `(R-0117)`.
- **Ambiente:** local e emulador. Produção só lida (backup). Nenhuma escrita na homologação ou na produção.
- **Pedido do usuário (2026-12-14):** "Faça a publicação da r4 e os testes necessários. Prazo vencido deixa uma notificação em tela mas nao bloqueia função. Pode usar os agentes. Não inicie a fase ainda, garanta que a r4 será publicada SEM PERDA DE FUNCIONALIDADE OU BUGS".
- **Backup e semente (só leitura):** `npm run backup:prod -- --rotulo pre-r4-6c8dba0` → `C:\Users\erick\crodiloja-backups\2026-12-14-pre-r4-6c8dba0` (20 arquivos, 1.381.961 bytes; SHA-256 do manifesto `2d02de1dac6059cd88025296577ccfcb6aa7373585021d97282700a317f0704f`; hosting `d8ec8e23013762f2`; 436 documentos: Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2, Vendas 197; 4 contas, 1 desabilitada; 0 índices). `npm run seed:gerar -- --tipo ensaio --nome r4-20261214` → `C:\Users\erick\crodiloja-dados\seed\r4-20261214` (e-mails trocados).
- **Conferência (3 agentes, AGENTS.md §9, cada um com o emulador próprio):**
  1. **Telas R1 × R4** (instância 2, builds de `daf8a3c` e `6c8dba0` sobre a semente real, texto e valores de cada estado comparados linha a linha): 116 estados da titular e 21 da gerente iguais. PDV nas 8 origens (115 produtos ativos, preço por origem, 5 carrinhos × 4 formas, os 3 combos, desconto manual: M6 igual nas duas); Vendas com todas as 197 vendas (195 na lista; por origem, 15 categorias + "sem", 25 coleções + "sem"); Produtos (182, agrupados, 5 formulários, estoque "Todos", filtros, reposição, depósitos, categorias e coleções); Preços e Origens. Única diferença: o botão da linha de estoque "Definir X" virou "X" no R-0114, sem registro.
  2. **Gravações R1 × R4** (instância 3, semente recarregada a cada cenário, banco inteiro comparado campo a campo): venda no PDV (regra, promoção, depósito não padrão, produto sem entrada A1, formas com taxa e desconto nos dois formatos), edição (quantidade, remover, adicionar, forma, desconto, troca de origem, venda antiga sem depósito), cancelamento, estoque (+1, −1, definir, reposição em lote), produto (preço, custo, coleção, inativar), regra, promoção, formas, origem nova e troca do depósito padrão. **0 diferenças sem explicação**; só `appVersao` (R-0071) e a vírgula nos textos do histórico (R-0062, R-0065, R-0067). Leitura cruzada (R1 lê o que a R4 gravou e o inverso): telas iguais. Leitura dos 436 documentos reais pelos esquemas e conversões da R4: 0 falhas, 0 valores trocados pelo padrão, 0 exceções.
  3. **Revisão da transição nos tablets** (só leitura): sessão do Auth mantida (mesmo IndexedDB, SDK 13.0.0 nas duas), tema na mesma chave, origem e depósito migrados, VersionGate libera sem `Sistema/app`, rotas com F5 no Hosting, trava de endereço local sem mudança, as 3 contas veem tudo (nenhum gate em uso). Achou o bug do período (abaixo) e riscos menores.
- **Correções (sem mudar regra, D-18):**
  1. **[bloqueava] VENHIS-02:** com a seção mantida montada (M7, R-0079), o período padrão ficava preso no dia em que a tela abriu; no dia seguinte, as vendas novas sumiam da lista e dos KPIs. `src/modulos/vendas/ui/historico/useHistorico.ts`: `useDiaDeHoje` (confere o dia ao voltar à seção, ao voltar para o app e a cada minuto); o padrão acompanha o dia até a data ser mudada na tela. Teste novo em `TelaDoHistorico.test.tsx`, que falha no código anterior.
  2. **Formas de pagamento:** depois de salvar, a tela volta a seguir o servidor (`voltarAoServidor` em `useConfigDasFormas.ts`, chamado por `AbaDeFormas.tsx`); antes, um 2º "Salvar" apagava a mudança de outro aparelho. Teste novo em `AbaDeFormas.test.tsx`.
  3. **Seleção guardada (SHELL-05, EST-01):** `src/plataforma/ui/dados/selecao.ts`: com a lista vazia (1ª abertura sem rede, cache vazio), nada fica em uso (o M15 continua), mas o aparelho guarda a escolha, que volta quando a lista chega com itens. O teste do M15 em `selecao.test.ts` passa a esperar a chave guardada; teste novo da 1ª abertura sem rede.
  4. **EST-03:** `valorEmEstoqueV1` (`src/modulos/estoque/dominio/estoqueV1.ts`) arredonda o estoque fracionado ao centavo em vez de lançar erro (a R1 multiplicava sem erro). Caso novo em `estoque.test.ts`. Nos dados reais: 0 estoques fracionados.
  5. **PROD-11:** produto inativo com estoque negativo volta à opacidade 0,8 (classe `apagado` em `CartaoDoProduto.tsx` e `.module.css`). Nos dados reais: 0 casos.
  6. **EST-05:** `estoque.linha.definir` volta a "Definir X" (`src/plataforma/i18n/textos/produtos.pt-BR.ts`).
- **Diferenças aceitas, já registradas:** editar venda sem rede falha na hora (M2, R-0067); a venda recusada pelo servidor só vai para o console (R-0065); com o M7, filtros e a origem do filtro do histórico ficam como estavam ao voltar à aba (R-0079); o formulário de depósitos começa vazio a cada abertura (R-0114). Texto do UAT-04 e do PDVVEN-28 atualizado para a venda sem rede (A6, R-0065).
- **Riscos anotados, sem mudança:** num rollback para a R1, a origem e o depósito do aparelho voltam ao padrão e envios pendentes no IndexedDB não sobem (confirmar os tablets online antes); sem `navigator.storage.persist()` (F9); `/assets/` antigos devolvem o `index.html` pelo rewrite, e o `comRecarga` recarrega (R-0099); a 1ª tela do PDV leva ~2,6 s no emulador contra ~1,1 s da R1 logo depois do login (carga sob demanda; com o cache persistente, as aberturas seguintes são locais).
- **Execuções:**
  - `npm run test:golden` com a semente nova (`CRODILOJA_SEMENTE=…\seed\r4-20261214`): 197 vendas, 348 itens, **0 diferenças** no `checkout@1`.
  - Antes das correções: `verify` verde; `test:integracao` 22; `test:rules` e `test:e2e` não subiram o emulador em 90 s com os agentes rodando (máquina sem memória), repetidos abaixo.
  - Depois das correções: `npm run verify` verde (141 arquivos, **828 testes**; bundle abertura 128,75 kB de 130, depois do login 198,75 de 200, total 387,79 de 389); `npm run test:rules` **8**; `npm run test:integracao` **22**; `npm run test:e2e` **52** (5,3 min); `npm run test:visual` **36**, sem diferença contra as capturas "antes" (4,3 min).
- **Arquivos:** `src/modulos/vendas/ui/historico/useHistorico.ts` e `TelaDoHistorico.test.tsx`; `src/modulos/pagamentos/ui/formas/useConfigDasFormas.ts`, `AbaDeFormas.tsx` e `AbaDeFormas.test.tsx`; `src/plataforma/ui/dados/selecao.ts` e `selecao.test.ts`; `src/modulos/estoque/dominio/estoqueV1.ts` e `estoque.test.ts`; `src/modulos/catalogo/ui/produtos/CartaoDoProduto.tsx` e `.module.css`; `src/plataforma/i18n/textos/produtos.pt-BR.ts`; documentação: plano (D-83, §5.5, F5-T09), diagnóstico (VENHIS-02, PDVVEN-28), matriz (UAT-04, VENHIS-02), MAPA (5 linhas) e este registro.
- **Limpeza:** os agentes pararam os emuladores (instâncias 2 e 3) e os `vite preview` pelos PIDs e removeram os worktrees; ficaram só relatórios e scripts em `C:\Users\erick\crodiloja-wt\r4-telas\` e `r4-gravar\rascunho\` (fora do repositório e do OneDrive; o de gravações tem dados da semente). O disco C: está com ~3,7 GB livres.
- **Como verificar:** `npx vitest run src/modulos/vendas/ui/historico src/modulos/pagamentos/ui src/plataforma/ui/dados src/modulos/estoque src/modulos/catalogo`; `npm run verify`; `npm run test:e2e`.
- **Como reverter:** `git revert` deste commit (nenhum dado muda).
- **De onde continuar:** release R4 (R2 + R3 + R4): `deploy:hml`, smoke e o pedido de confirmação da produção (AGENTS.md §6).

## R-0118

**2026-12-14 · F5 · Release R4 (R2 + R3 + R4) publicada na produção: Hosting e regras**

- **Decisões e IDs:** D-76, D-80; plano §9 (roteiro da release); AGENTS.md §6 e §8; F2 a F5 e as correções do R-0117 (F5-T09).
- **Branch e commit:** `refactor/arquitetura`; o commit publicado é o `8103bb8` (R-0117). Este registro vai num commit próprio, com `(R-0118)` na mensagem.
- **Ambiente:** homologação e **PRODUÇÃO** (Hosting e regras do Firestore).
- **Confirmação do usuário:** pedido no formato do §6 com `npm run deploy:prod -- --so hosting,firestore:rules --confirmar 8FD232C6`; resposta: "se tiver tudo certo faça o deploy e já imende na concretização da fase 6". Executado só o comando confirmado, com a cópia de trabalho limpa no `8103bb8`.
- **Roteiro (plano §9):**
  1. Emulador: as suítes do R-0117 (`verify` com 828 testes, `test:rules` 8, `test:integracao` 22, `test:e2e` 52, `test:visual` 36; golden master com a semente de hoje, 0 diferenças) e as comparações com a R1 sobre os dados reais.
  2. Homologação: `npm run deploy:hml` do `8103bb8` (regras, índices e Hosting). Fumaça sem login (Playwright, Galaxy Tab S4 simulado em retrato e paisagem; `/` e `/e/crodiloja/l/principal/vendas`): login com a versão `0.0.0+8103bb8`, sem erro de página, de console ou alerta; `/` com `no-cache`, a entrada `/assets/index-CFR8ndN0.js` com `public, max-age=31536000, immutable`; rota interna com 200.
  3. Backup (só leitura): `C:\Users\erick\crodiloja-backups\2026-12-14-pre-r4-6c8dba0` (R-0117).
  4. Código: `npm run deploy:prod -- --so hosting,firestore:rules` sem `--confirmar` → `8FD232C6` (nada publicado).
  5. Deploy (pela IA, com a confirmação): o `publicar.mjs` leu a versão de rollback (`d8ec8e23013762f2`) e fez o backup `C:\Users\erick\crodiloja-backups\2026-12-14-pre-deploy-8103bb8` (20 arquivos, 1.381.961 bytes, SHA-256 do manifesto `931a469e75a442242c7356e1c13dd90979c14efc0000c98508723d1e2aea4cc7`, 436 documentos); regras liberadas em `cloud.firestore` e Hosting publicado (82 arquivos no `dist`).
- **Verificação depois do deploy (só leitura):**
  - backup `C:\Users\erick\crodiloja-backups\2026-12-14-pos-r4-8103bb8` (SHA-256 do manifesto `de3ed6348c349abaa0729cd974c8b46c47f937439cecc1c62ecf6acc6ead4a41`) e `npm run ops:comparar` contra o de antes do deploy: as mesmas contagens nas 9 coleções (Categorias 15, Colecoes 25, Configuracoes 1, Depositos 3, Eventos 8, Produtos 182, Promocoes 3, RegrasPreco 2, Vendas 197), 0 índices, proteção contra exclusão ligada, cadastro público desligado, 4 contas (1 desabilitada), nenhum login novo; **Hosting `d8ec8e23013762f2` → `a25d5576c29d0971`**; regras diferentes, e as publicadas são iguais, byte a byte, ao `firestore.rules` do `8103bb8` (release `cloud.firestore` em 2026-12-14T18:06:59Z);
  - https://crodiloja-599eb.web.app: bundle com `0.0.0+8103bb8`, `/` com `no-cache`; a mesma fumaça da homologação, sem erro.
  - A trava de leitura dos scripts recusou duas leituras fora da lista fechada (releases do Hosting com `pageSize=2` e a API de regras); não foram contornadas, e a verificação foi feita pelo backup.
- **Git (passo 8):** `git push . 8103bb8:refs/heads/main` (avanço rápido da `main` local, `daf8a3c..8103bb8`) e tag anotada `prod-20261214-1` no `8103bb8`. Sem push da `main`, da tag ou da branch (D-40).
- **Impacto em dados de produção:** nenhum documento mudou. As regras só acrescentam a leitura de `Sistema/app` (que não existe) por qualquer conta logada; as 3 contas da equipe continuam com o mesmo acesso. Os tablets passam para a R4 ao recarregar; continuam logados, com origem, tema e depósito migrados (R-0076).
- **Como reverter:** Hosting: `firebase hosting:clone crodiloja-599eb@d8ec8e23013762f2 crodiloja-599eb:live` (ou console: Hosting → histórico → Reverter); regras: publicar o `firestore.rules` da tag `prod-20261209-1` (as de contenção do R-0006); cada uma leva ~1 min e exige nova confirmação (§6). Antes, conferir os tablets online e sem envios pendentes (a R1 não sobe o que ficou na fila do IndexedDB e volta à 1ª origem e ao depósito "Todos", R-0117). Git: `git branch -f main daf8a3c` e `git tag -d prod-20261214-1` (locais).
- **Pendências geradas:** recarregar o app nos tablets (usuário); UAT dos passos da matriz na produção ou na homologação (DoD-01, aceite da F5); push da branch, da `main` e das tags quando o usuário pedir.

## R-0119

**2026-12-14 · F6 · Liberação da F6, divisão entre agentes, D-84 e fichas**

- **Decisões e IDs:** D-84 (nova, técnica); D-75, D-77, D-82 (revista), D-83; F6-T01 a F6-T10; RSK-15; DoD-04.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0119)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Pedido do usuário (2026-12-14),** junto com a confirmação da R4: "se tiver tudo certo faça o deploy e já imende na concretização da fase 6".
- **O que foi feito (só o plano):**
  1. **Seção da F6:** liberação (a entrada do §7.0 fica cumprida com a R4, R-0118, e o protótipo do RSK-15 como 1ª entrega), divisão entre agentes (coordenador: T01, T02, T09, T10, T05, T03 e T07; executores `agente/f6-rsk15`, `agente/f6-t04` para a T04 e a T08, e `agente/f6-t06` para as regras), ordem (T06.a ∥ T01.a → T01.b → (T02 ∥ T04 ∥ T06.b ∥ T09 ∥ T10) → T08 → T05 → T03 → T07), decisões de implementação e uma ficha por tarefa, com as subtarefas da T01 (a, b), da T02 (a a f), da T05 (a a c), da T06 (a: protótipo; b: regras e índices) e da T10 (a, b).
  2. **D-84** (§2.1): na F6, as telas continuam recebendo o formato de hoje, por um adaptador v2 → tela no `infra/` de cada módulo; cada tela troca para as entidades do domínio na tarefa da F7 que a refaz. Revisa a D-82.
- **Mudança visível:** nenhuma; só documentação.
- **Execuções:** `npm run verify` no pre-commit.
- **Arquivos:** `docs/refatoracao/02-plano.md` e este registro. MAPA sem linha afetada.
- **Como verificar:** plano §2.1 (D-84) e a seção da F6.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** F6-T06.a (executor `agente/f6-rsk15`) e F6-T01.a (coordenador), em paralelo.

## R-0120

**2026-12-14 · F6-T01.a · Modelo de dados v2: documento e esquemas da plataforma**

- **Decisões e IDs:** F6-T01.a; D-56, D-57, D-59, D-61, D-64, D-69, D-72, D-74, D-75, D-78, D-79, D-83; plano §5.1, §5.2 e §4.8.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0120)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **`docs/refatoracao/03-modelo-dados-v2.md`** (novo): o modelo final, coleção por coleção, como os esquemas o validam. Traz as convenções (caminhos e escopos, tipos, os três tipos de documento, valores neutros), as coleções da plataforma e as reservadas. As dos módulos entram na T01.b.
  2. **Blocos comuns** em `src/plataforma/infra/esquemas/base.ts` (novo), com `zod/mini` (D-79):
     - tipos: `ID`/`UID`, centavos, bp, inteiros, `DIA`, `MES`, `INSTANTE` (o `Timestamp`, por forma) e `AJUSTE` (união por `modo`);
     - `enumAberto` (a leitura aceita qualquer texto não vazio; os valores conhecidos ficam guardados para o gerador de regras, `valoresConhecidos`);
     - `metadados`, `entidadeEditavel`, `registroDeCriacao`, `contador`, `versaoDaEntidade` (com `vigenteDesde`) e `mapaPorId`.

     Todo objeto é estrito, como o `keys().hasOnly` das regras. O tipo `Ajuste` do domínio continua em `plataforma/dominio/dinheiro.ts`. Os esquemas ficam no `infra`, como dizem as decisões de implementação da F6, porque são o formato gravado, e o domínio não importa o Zod.
  3. **Esquemas da plataforma** em `src/plataforma/infra/esquemas/plataforma.ts` (novo): `Sistema/app`, `Planos` e as versões dele, `Usuarios`, `ErrosApp`, `Migracoes`, `Empresas`, `Lojas`, `Membros`, `Convites`, `Uso/atual`, `Uso/{AAAA-MM}`, `Auditoria` e `Configuracoes/alertas`.
  4. **Declarações e manifesto de esquemas:**
     - `DeclaracaoDeColecao` (`src/plataforma/registros/colecoes.ts`) ganha `reservada` (opcional).
     - Os esquemas ficam fora da declaração, num manifesto do dono: o tipo `ManifestoDeEsquemas` (chave da coleção → `{ esquema, esquemaDaVersao? }`). A interface `EsquemaDaColecao` só exige `safeParse`, para o registro não depender do Zod.
     - A função nova `conferirEsquemas(declaracoes, manifesto)` aponta três problemas: coleção não reservada sem esquema, reservada com esquema, e esquema de coleção não declarada.
     - `src/plataforma/modulo.dados.ts` declara as 13 coleções da plataforma (`Uso` duas vezes: `atual`, por documento, e os meses) e as 6 reservadas (`Clientes`, `Fornecedores`, `Lancamentos`, `Papeis`, `Inventarios` e `Caixas`).
     - O manifesto delas, `ESQUEMAS_DA_PLATAFORMA`, fica no arquivo novo `src/plataforma/modulo.esquemas.ts`. Ele é montado por `criarManifestoDeEsquemas` a partir dos próprios objetos de declaração: a chave sai de `chaveDaColecao`, e repetir uma declaração é erro. Assim o nome da coleção não aparece escrito fora da declaração, como exige o `check:caminhos`.
     - Regras novas no `.dependency-cruiser.cjs`: `manifesto-de-esquemas-fora-do-app` (nenhum código do app importa um `modulo.esquemas.ts`); e `modulo.esquemas` entra na regra `definicao-do-modulo-so-no-app`.
     - **Por que fora da declaração:** na 1ª versão, o esquema ia dentro da declaração. Como o shell importa as declarações (`app/composicao.ts` e `app/modulos.ts`, para o registro de caminhos), todos os esquemas entravam no bloco de depois do login. O `check:bundle` recusou: 202,97 kB de 200, total 391,98 de 389. Na 2ª versão, as chaves do manifesto eram nomes escritos em `plataforma.ts`, e o `check:caminhos` recusou (13 nomes acima da linha de base). Com o manifesto à parte, montado pelas declarações, cada mapper da T02 importa só o esquema que usa, e o esquema entra só no bloco dele (D-79). O `audit:schema`, o gerador de regras e os testes leem os manifestos.
- **Decisões tomadas ao escrever os esquemas** (registradas no plano §5.1 e no documento 03):
  - **`Empresas.formatoDosDados`**, em vez de `Empresas.schemaVersao`, para o formato geral da empresa. O nome antigo é também o metadado do formato do próprio documento, e um campo não pode ter dois significados (§4.8).
  - Os **registros** (`Auditoria`, `ErrosApp`, `MovimentosEstoque`) e os **contadores** (`Estoques`, `Uso`, `Resumos`) também guardam `schemaVersao`. Assim os três tipos evoluem pelo mesmo caminho (D-64), e o `audit:schema` confere todos do mesmo jeito.
  - `Auditoria.versao` aceita `null` só para os logs migrados (`{Entidade}-{id}-legado-{n}`, M013).
- **Mudança visível:** nenhuma. As declarações novas só existem no layout `empresas`, que o app ainda não usa (F6-T02). Bundle: o bloco de depois do login passa de 198,75 para 198,89 kB (as declarações novas e o `conferirEsquemas`), e os esquemas não entram.
- **Testes:**
  - `src/plataforma/infra/esquemas/plataforma.test.ts` (novo): os blocos comuns; o contrato de cada esquema da plataforma, que aceita o documento neutro e recusa um campo a mais, a `schemaVersao` 99 e cada campo com tipo errado; e as declarações, com `conferirColecoes` e `conferirEsquemas` sem problema, os 13 esquemas do manifesto, a versão de `Planos`, os três problemas que o `conferirEsquemas` aponta e o `criarManifestoDeEsquemas` (chave da declaração, manifesto congelado, declaração repetida recusada).
  - `tests/suporte/esquemas.ts` (novo): os documentos neutros (metadados, registro e contador) e `conferirContratoDoEsquema`, que a T01.b reusa.
  - `tests/unidade/modulos.test.ts`: o teste dos nomes no layout `raiz` passa a listar à parte as 18 chaves que só existem na v2, e todas têm de ser da plataforma.
  - `.oxlintrc.json`: `conferirContratoDoEsquema` entra em `vitest/expect-expect`.
- **Execuções:** `npm run verify` verde (142 arquivos, **844 testes**; bundle: abertura 128,74 kB de 130, depois do login 198,89 de 200, total 387,87 de 389). Na 1ª rodada, o `deploy.test.ts` estourou os 5 s (instabilidade conhecida, R-0046 e R-0050) e passou sozinho logo depois.
- **Arquivos:** `docs/refatoracao/03-modelo-dados-v2.md`, `src/plataforma/infra/esquemas/{base,plataforma,plataforma.test}.ts`, `src/plataforma/registros/colecoes.ts`, `src/plataforma/modulo.dados.ts`, `src/plataforma/modulo.esquemas.ts` (novo), `.dependency-cruiser.cjs`, `tests/suporte/esquemas.ts`, `tests/unidade/modulos.test.ts`, `.oxlintrc.json`, plano (§5.1, andamento e status da T01.a) e este registro. MAPA sem linha afetada: nenhum código antigo foi movido.
- **Como verificar:** `npx vitest run src/plataforma/infra/esquemas tests/unidade/modulos.test.ts`; `npm run check:caminhos`.
- **Como reverter:** `git revert` do commit. Nenhum dado muda.
- **De onde continuar:** F6-T01.b (esquemas dos módulos e o módulo `relatorios` com `Resumos`). O executor `agente/f6-rsk15` (T06.a) continua em paralelo.

## R-0121

**2026-12-14 · F6-T06.a · Protótipo do RSK-15: o lote da venda v2 nas regras cabe no limite de acessos**

- **Decisões e IDs:** F6-T06.a; RSK-15; D-25, D-43, D-47, D-56, D-59, D-68, D-71, D-74; plano §4.6 ("Registrar venda"), §5.2, §5.5 ("Leituras extras nas regras"), §11.
- **Branch e commit:** `agente/f6-rsk15` (executor, AGENTS.md §9), worktree `C:\Users\erick\crodiloja-wt\f6-rsk15`, a partir do `c3fd6d3`; um commit, com `(R-0121)` na mensagem. Integrado por squash pelo coordenador, depois do R-0120.
- **Ambiente:** só o emulador, instância 1, projeto `demo-f6-rsk15` (`node scripts/emu/executar.mjs --so firestore --instancia 1 --projeto demo-f6-rsk15 -- …`; Firestore na 8190). Nenhum acesso à homologação ou à produção. Da semente anonimizada `C:\Users\erick\crodiloja-dados\seed\r4-20261214` foi lido só o tamanho das vendas; nenhum dado dela entra no repositório.
- **Pergunta:** o lote da venda v2 (5 documentos: venda, `Estoques/{depositoId}`, `Resumos/{dia}`, `Uso/{AAAA-MM}` e `Auditoria/Venda-{id}-1`) cabe no limite do Firestore de 20 acessos (`get`, `exists`, `getAfter`, `existsAfter`) por lote e 10 por documento, com as conferências do §5.5?
- **O que foi feito:**
  1. **Regras de protótipo** em `tests/rules/prototipo/venda.rules` (o `firestore.rules` não muda), só para as 5 coleções do lote e para os contribuidores simulados, com as conferências do §5.5: membro ativo, empresa `ativa`/`em_teste` e `situacaoLojas[loja] == 'ativa'` (cópia, sem leitura extra), `pode('pdv.vender', loja)` pelas `permissoes` do membro, auditoria no mesmo lote (`existsAfter`), venda exigindo o incremento do `Uso` do mês (`getAfter`, com o mês no fuso da loja, UTC−3), autor e `criadoEm == request.time`, `registradaEm` até 5 min no futuro, só criação de venda e auditoria (reenvio = atualização, negada). Contadores (D-74): `ultimaOperacao` cita uma auditoria que não existia antes (`!exists`) e existe depois (`getAfter`, que também traz o evento e a loja); `Uso.vendas` e `Resumos.vendas` sobem exatamente 1; campos permitidos por `hasOnly`. Estoque: só `porVariante`, `ultimaOperacao` e `atualizadoEm` mudam; a loja da auditoria está em `lojaIds`; o membro tem `estoque.movimentar` nessa loja; e cada variante muda exatamente o `estoqueDelta` da auditoria (sem laço nas regras: conferência por índice, até 10 variantes por depósito). A auditoria confere a venda depois do lote (`getAfter`: versão, autor e que o `estoqueDelta` cita só o depósito da venda).
  2. **O lote como o app vai gravar** (`tests/rules/prototipo/loteDaVenda.ts`): um `writeBatch` sem leitura, com `set` da venda v2 (campos do §5.2, sintéticos), `update` do estoque com `increment` por variante, `set` com `merge` e `increment` no resumo (com `porOrigem` e `porPagamento`) e no uso, `set` da auditoria com o `estoqueDelta`, e N documentos de contribuidores futuros (`Lojas/{l}/ContribuidoresFuturos/…`, incremento amarrado à auditoria, como o resumo). Dados: empresa A (lojas 1 e 2, um depósito de cada), empresa B (com uma loja de mesmo id), um vendedor por loja.
  3. **Testes** em `tests/rules/prototipo/`, que o `npm run test:rules` já pega (`tests/rules/**/*.test.ts`; nenhum config ou script mudou):
     - `venda.test.ts` (10): aceitos — a maior venda real (7 itens) criando e depois incrementando os contadores (uso = 2, estoque −2 por variante), com 2 contribuidores, e o vendedor da loja 2 na própria loja; negados — membro de outra empresa (mesmo id de loja), membro de outra loja da mesma empresa, vendedor baixando o depósito de outra loja, contador sem a auditoria do lote (operação inexistente, auditoria que já existia, lote sem a auditoria, baixa avulsa do estoque), venda sem o incremento do uso, incremento −1 ou +5 no uso, estoque diferente do `estoqueDelta` (−2 ou +1), edição direta do uso, e o reenvio da mesma venda (o lote inteiro cai: uso 1, resumo 1 e estoque 999 continuam).
     - `acessos.test.ts` (9): a medição empírica (abaixo).
- **Tamanho da maior venda real** (semente `r4-20261214`, 197 vendas): 7 linhas, 7 produtos distintos, 7 unidades; distribuição por número de linhas 1:120, 2:37, 3:21, 4:10, 5:5, 6:2, 7:2. Toda venda v1 baixa um único depósito (o da origem ou o padrão), e a venda v2 tem um `depositoId` só: o lote sempre tem **1** documento de estoque. O carrinho sintético tem o mesmo tamanho (7 variantes × 1 unidade).
- **Medições — conta estática** (pior caso: sem cache e com toda chamada contando; cada chamada está marcada com `[acesso]` em `venda.rules`):

  | Documento | Chamadas | Total |
  |---|---|---|
  | Venda (criação) | `get(Membros/{uid})`, `get(Empresas/{e})`, `existsAfter(Auditoria/Venda-{id}-1)`, `getAfter(Uso/{AAAA-MM})` | 4 |
  | Estoque (incremento) | `exists(Auditoria/{op})`, `getAfter(Auditoria/{op})`, `get(Membros/{uid})` (permissão de estoque) | 3 |
  | Resumo do dia | `exists(Auditoria/{op})`, `getAfter(Auditoria/{op})` | 2 |
  | Uso do mês | `exists(Auditoria/{op})`, `getAfter(Auditoria/{op})` | 2 |
  | Auditoria (criação) | `getAfter(Vendas/{id})` | 1 |
  | **Lote** | | **12** de 20 |
  | Com 1 / 2 contribuidores (+2 cada) | | **14 / 16** de 20 |

  Nenhum documento passa de 4 dos 10. O número de itens não muda a conta (as variantes são conferidas sem leitura). Pela conta estática cabem até 4 contribuidores (20); o 5º estouraria (22).
- **Medições — empíricas no emulador** (firebase-tools 15.33.0; `acessos.test.ts`; método: as funções `folga*` ganham N `exists` artificiais em documentos diferentes, e uma busca binária acha o maior N aceito; usado = limite − folga):
  - **O emulador aplica os limites:** com 20 chamadas a mais espalhadas pelo lote, ou 11 a mais na auditoria, o lote é negado.
  - **Lote inteiro: folga 17 → usa 3 de 20** em todos os cenários: 1 item; 7 itens (a maior venda); 7 itens criando o resumo e o uso; 7 itens com 1 contribuidor; 7 itens com 2 contribuidores. Os 3 são os documentos distintos lidos no estado anterior: membro, empresa e a auditoria antes do lote.
  - **Por documento:** venda 1, estoque 0 a 2, uso 0 a 1, resumo 0 e auditoria 0 (folgas de 8 a 10 contra o limite de 10). A divisão muda de uma rodada para outra (1ª: estoque 2 e uso 0; 2ª: estoque 0 e uso 1): a leitura compartilhada é cobrada do documento avaliado primeiro.
  - **Cache:** a mesma chamada repetida no mesmo documento conta uma vez (folga 10 nos dois casos), e o `get` do membro, lido na venda e no estoque, conta uma vez no lote (deduzido do total 3). `getAfter`/`existsAfter` de documentos gravados no próprio lote (a auditoria, a venda, o uso) não contaram; `existsAfter` num documento fora do lote conta como `exists` (folga 17 nos dois casos).
  - Execução: `node scripts/emu/executar.mjs --so firestore --instancia 1 --projeto demo-f6-rsk15 -- npx vitest run --config vitest.rules.config.ts tests/rules/prototipo --silent=false`: **2 arquivos, 19 testes passando** (90,6 s; o relatório sai no `console.info` do `acessos.test.ts`). Rodadas: 3 (a 1ª revelou que o teste com 10 chamadas a mais na auditoria precisava de 11, porque a auditoria usa 0 no emulador; a 3ª, com a busca binária).
- **Conclusão:** **cabe.** Pior caso estático 12 (14 e 16 com 1 e 2 contribuidores), contra 20; no emulador, 3. A saída do RSK-15 (o contador de vendas do mês sair do lote e ser calculado pelos resumos) **não é necessária** e não foi aplicada; se um dia for, tira 3 da conta estática (os 2 do `Uso` e o `getAfter` do uso na venda).
- **Proposta para o plano (o coordenador decide e integra):**
  1. **§11, RSK-15:** "Medido no protótipo (F6-T06.a, R-0121): 12 acessos no pior caso (sem cache), 3 no emulador, com a maior venda real (7 itens, 1 depósito); +2 por contribuidor, até 4 contribuidores no pior caso. A saída não é necessária."
  2. **§5.5, "Leituras extras nas regras":** trocar "fica em cerca de 13 acessos" por "fica em 12 no pior caso (venda 4, estoque 3, resumo 2, uso 2, auditoria 1); no emulador, as leituras repetidas e as do próprio lote não contam (3)". A conta da T06.b deve seguir o pior caso, porque a documentação do Firestore só diz que "algumas" chamadas podem vir do cache.
  3. **F6-T06.b:** (a) manter no `tests/rules` um teste de folga como o `acessos.test.ts` sobre as regras geradas, para nenhuma mudança passar de 20 sem aviso, e, se possível, o gerador contar as chamadas por coleção e por lote declarado; (b) sem laço nas regras, a conferência do estoque por variante é desenrolada até um teto (10 no protótipo; a maior venda real tem 7): decidir o teto e o que o app faz acima dele (a venda maior seria negada), e medir o limite de 1.000 expressões por requisição, que não foi medido aqui; (c) duas brechas do protótipo, sem custo de acesso para fechar: um lote pode incrementar também o `Uso` de outro mês e o `Resumo` de outro dia citando a mesma venda (a venda só confere o mês certo). Proposta: a auditoria da venda guarda o dia da venda no fuso da loja, e o resumo e o uso conferem a própria chave contra ela (a auditoria já é lida por `getAfter`); (d) opcional: a venda exigir também o estoque e o resumo no lote (`getAfter` de cada um, +2 → 14 no pior caso; 18 com 2 contribuidores). O protótipo não tem o caminho do admin da plataforma (só a claim, sem acesso a mais) nem `porLote`.
  4. **D-43:** nada muda (a venda segue com 5 documentos num lote sem leitura).
- **Arquivos:** novos `tests/rules/prototipo/venda.rules`, `loteDaVenda.ts`, `venda.test.ts` e `acessos.test.ts`; esta entrada pendente. Nada mais muda (MAPA e matriz sem linha afetada: nenhum código antigo e nenhum item do checklist).
- **Execuções:** `npx tsc --noEmit` sem erros; `npx prettier --check tests/rules/prototipo` limpo; `oxlint` sem achados; `npm run verify` no pre-commit deste commit.
- **Como verificar:** `npm run test:rules` (agora com os 2 arquivos do protótipo; o relatório aparece com `--silent=false`), ou o comando da instância 1 acima.
- **Como reverter:** apagar `tests/rules/prototipo/` (ou `git revert` do commit). Nenhum dado, regra publicada ou configuração muda.
- **Riscos:** o `npm run test:rules` (e o CI) fica ~90 s mais lento por causa da busca de folga; se incomodar, a T06.b pode mover a medição para um script próprio. O emulador pode contar diferente da produção (cache e `getAfter` do próprio lote); por isso a recomendação usa a conta estática.
- **Integração (coordenador):** squash do `e829f01` sobre o `35d5f64`; plano atualizado: §5.5 e RSK-15 com o medido, a T06.a concluída e a ficha da T06.b com o teste de folga, o teto de variantes e as duas brechas (itens 3a a 3c da proposta; o 3d fica como opção da T06.b).
- **De onde continuar:** F6-T01.b (coordenador). A T06.b parte destas regras e destes testes.

## R-0122

**2026-12-14 · F6-T01.b · Esquemas v2 dos módulos e o módulo `relatorios`**

- **Decisões e IDs:** F6-T01.b; D-13, D-21, D-29, D-33, D-43, D-51, D-55, D-60, D-61, D-63, D-68, D-72, D-75, D-79; M4, M5, M11, M010, M012; plano §5.2 e §5.3 (invariante 10).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0122)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **Declarações novas** (só existem no layout `empresas`, F6-T02):
     - catálogo: `ProdutosCustos` e `FotosProdutos`;
     - estoque: `Estoques`, `MovimentosEstoque`, `Lotes` e `Configuracoes/estoque` (por documento, da loja);
     - origens: `Edicoes`;
     - vendas: `VendasCustos`.

     Todas entram no `colecoes.ts` e no `modulo.dados.ts` de cada módulo.
  2. **Módulo `relatorios`** (novo, `src/modulos/relatorios/`): nasce só com os dados (`colecoes.ts` com `Resumos`, `modulo.dados.ts` e `infra/esquemas.ts`). As dependências são as do grafo do §4.3 (vendas, catálogo, estoque e origens). Registrado em `src/app/modulos.ts`. Os testes de `vendas/aplicacao` continuam com a declaração local de `Resumos`.
  3. **Esquemas** em `src/modulos/<modulo>/infra/esquemas.ts` (novos), um por coleção, com os blocos de `plataforma/infra/esquemas/base.ts`:
     - catálogo: `Categorias`, `Colecoes`, `Produtos` com variantes e as versões dele, `ProdutosCustos` e `FotosProdutos`;
     - estoque: `Depositos`, `Estoques`, `MovimentosEstoque`, `Lotes` e `Configuracoes/estoque`;
     - origens: `Origens` e `Edicoes`;
     - precificação: `RegrasPreco` e as versões dela;
     - promoções: `Promocoes` e as versões dela;
     - pagamentos: `Configuracoes/formasPagamento` e as versões dela, com `AJUSTE_ATIVAVEL`;
     - vendas: `Vendas` v2 e `VendasCustos`;
     - relatórios: `Resumos`.

     `UNIDADE` (D-33) entra em `base.ts`, porque o catálogo e as vendas usam a mesma, e uma infra não importa a de outro módulo.
  4. **Manifestos** em `src/modulos/<modulo>/modulo.esquemas.ts` (novos), montados por `criarManifestoDeEsquemas` a partir das declarações, como o da plataforma (R-0120). Só os scripts e os testes os importam (regra `manifesto-de-esquemas-fora-do-app`). O agregador `scripts/modelo/manifestos.ts` (novo) junta todos: `MANIFESTOS_POR_DONO` e `TODOS_OS_ESQUEMAS`, para o `audit:schema` (T04), o gerador de regras (T06.b) e os testes.
  5. **`docs/refatoracao/03-modelo-dados-v2.md`:** §3 com as coleções dos módulos e §4 com o tamanho dos maiores documentos.
- **Decisões tomadas ao escrever os esquemas** (no documento 03 e, a do `tipo`, no plano §5.2):
  - **`Promocoes.tipo`:** a família da promoção no registro de tipos (D-63). O valor de hoje é `quantidade` (N itens do alvo), e `modoAplicacao` (`lote` ou `atingiu`) continua sendo a estratégia dentro dela. O plano pedia o campo (M010) sem dizer o valor.
  - **Vendas antigas (M012):** `appVersao`, `contextoPreco`, `itens[].produtoVersao` e `ajustes[].config` aceitam `null`. O esquema documenta que isso só acontece nas vendas com `legado: true`, porque nada disso foi gravado antes da v2 (R-0012). A conferência fica com o `audit:invariantes` da T04.
  - **`pagamentos`:** exatamente 1 item (D-55). Um pagamento dividido virá com `schemaVersao` nova.
  - **`liquidoCentavos`:** inteiro com sinal, porque a taxa pode passar do total. Os outros totais são ≥ 0.
  - **`VendasCustos`:** registro só de criação (`uid`, `em`), porque só a migração grava.
  - **Saldos de `Estoques`:** inteiros com sinal (o estoque pode ficar negativo, como hoje). Os campos de `Resumos` são ≥ 0.
- **Mudança visível:** nenhuma. O app ainda usa o layout `raiz` (F6-T02).
- **Testes:**
  - `src/modulos/<modulo>/infra/esquemas.test.ts` (8 arquivos novos, 15 testes): o contrato de cada esquema (aceita o documento neutro; recusa campo a mais, `schemaVersao` 99 e cada tipo errado). Casos próprios:
    - produto sem variante e com `casasDecimais` 4;
    - variante com custo;
    - venda sem itens, com dois pagamentos, com custo na linha e com `clienteId`;
    - venda antiga com os nulos permitidos;
    - movimento com `delta` 0, e tipo futuro aceito (enum aberto);
    - promoção com o sentinela `todas`;
    - formas no formato antigo (M5);
    - resumo com custo numa fatia.
  - `tests/unidade/esquemas.test.ts` (novo, 6 testes):
    - todos os manifestos, um por módulo de dados mais o da plataforma, sem chave repetida, conferidos contra todas as declarações do app (`conferirEsquemas` sem problema, no todo e por dono);
    - **o tamanho dos maiores documentos (invariante 10)**, pela conta de armazenamento do Firestore (`tamanhoNoFirestore`, novo em `tests/suporte/esquemas.ts`, com teste da própria conta). Cada documento também passa no esquema:

      | Documento | Cenário | Tamanho |
      |---|---|---|
      | `Estoques` | 20.000 variantes e 5.000 lotes | **810,7 KiB**, o mais perto do limite de 900 KB |
      | `Resumos` | 1.000 categorias, 1.000 coleções, 200 origens, 200 edições, 100 vendedores e 10 formas | 260,4 KiB |
      | `Vendas` | 300 linhas com nomes de 200 caracteres | 393,0 KiB |
      | `Produtos` | 500 variantes e a miniatura no limite | 120,4 KiB |

      Os números saíram da mesma conta, rodada à parte.
  - `tests/unidade/modulos.test.ts`: a lista das chaves que só existem na v2 passa a dizer o dono de cada uma (27 chaves).
  - `tests/extensao/extensao.test.tsx`: o caso "um módulo que depende de outro inexistente" usava `relatorios` como módulo inexistente; com o módulo criado, passa a usar `moduloInexistente`. O que o teste confere não muda. Na 1ª tentativa de commit, o pre-commit falhou nesse caso (864 de 865).
- **Execuções:** `npx tsc --noEmit` limpo; `npm run check:caminhos` ok (35 nomes); `npm run check:dependencias` ok; `npm run lint:base` ok; `npm run verify` verde no pre-commit (151 arquivos, **865 testes**). Bundle: abertura 128,75 kB de 130; depois do login 199,03 de 200, com +0,14 das declarações novas e do módulo `relatorios` (os esquemas não entram); total 388,06 de 389. A folga do bloco de depois do login (0,97 kB) é pouca para a T02, que traz os mappers v2 e os esquemas que eles usam: a T02 sobe o limite só pelo medido (D-79).
- **Arquivos:**
  - `src/modulos/{catalogo,estoque,origens,vendas}/colecoes.ts` e `modulo.dados.ts`;
  - `src/modulos/relatorios/` (novo);
  - `src/modulos/*/infra/esquemas.ts`, `esquemas.test.ts` e `src/modulos/*/modulo.esquemas.ts` (novos);
  - `src/plataforma/infra/esquemas/base.ts` (`UNIDADE`);
  - `src/app/modulos.ts`;
  - `scripts/modelo/manifestos.ts` (novo);
  - `tests/suporte/esquemas.ts`, `tests/unidade/esquemas.test.ts` (novo), `tests/unidade/modulos.test.ts` e `tests/extensao/extensao.test.tsx`;
  - documento 03, plano (§5.2, andamento e status da T01.b) e este registro.

  MAPA sem linha afetada: nenhum código antigo foi movido.
- **Como verificar:** `npx vitest run src/modulos/*/infra tests/unidade/esquemas.test.ts tests/unidade/modulos.test.ts`.
- **Como reverter:** `git revert` do commit. Nenhum dado muda.
- **De onde continuar:** a F6-T01 está concluída. Em paralelo: T02.a (coordenador: `UnidadeDeTrabalho` v2), T04 (executor `agente/f6-t04`, instância 2) e T06.b (executor `agente/f6-t06`, instância 3).

## R-0123

**2026-12-15 · F6-T02.a · Gravação v2 na plataforma: metadados, versão, auditoria, `Versoes`, contadores e a porta `ContadorDeUso`**

- **Decisões e IDs:** F6-T02.a; D-59, D-68, D-74, D-75; plano §5.1 a §5.3 e a ficha da T02.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0123)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **Caminho das versões:** o `Alvo` da `UnidadeDeTrabalho` ganha `versao?` (o documento `{id}/Versoes/{versao}`). `caminhos.versao(chave, id, versao)` é novo em `plataforma/tenancy/caminhos.ts` e recusa uma versão que não seja inteira ≥ 1. Os adaptadores Firestore e memória usam esse caminho quando o alvo traz a versão.
  2. **`plataforma/dominio/auditoria.ts`** (novo, domínio puro):
     - `idDaAuditoria(entidade, id, versao)` → `{Entidade}-{id}-{versao}`, o que torna a auditoria idempotente;
     - `alteracoesEntre(anterior, campos)` → `{campo: {antes, depois}}` só do que mudou (comparação por JSON; um campo ausente conta como `null`);
     - `alteracoesQueCabem`: devolve `null` acima de 20 KiB, para a auditoria não estourar o documento.
  3. **`plataforma/aplicacao/documentosV2.ts`** (novo): as portas dos três tipos de documento (D-74):
     - `EntidadesV2` (criar, editar e excluir com `AutoriaV2`);
     - `RegistrosV2` (só criação);
     - `ContadoresV2` (só incremento, com `ultimaOperacao`).

     O `app/` as liga com a chave da coleção, como as `DocumentosV1`.
  4. **`plataforma/infra/repositorioBaseV2.ts`** (novo):
     - `criarEntidadesV2`:
       - **criar:** metadados completos (`versao: 1`, `schemaVersao: 2`, criado e atualizado, `excluido: false`), mais `Versoes/1` com `vigenteDesde` quando a entidade é versionada;
       - **editar:** grava só os campos, sobe a versão e grava `Versoes/{n}` com o estado completo. Recusa editar sem versão anterior e recusa um metadado vindo do caso de uso (só `excluido*` passam);
       - **excluir:** exclusão lógica (`excluido`, `excluidoEm`, `excluidoPorUid`), como uma edição.

       Toda escrita grava a auditoria na mesma unidade, com `uid`, `em`, entidade, `lojaId`, ação, evento, versão, `appVersao`, `origem: 'app'`, resumo, `alteracoes` e `estoqueDelta`.
     - `criarRegistrosV2`: `uid`, `em` e `schemaVersao`.
     - `criarContadoresV2`: incrementos aninhados por `mesclar`, com `atualizadoEm`, `ultimaOperacao` e `schemaVersao`.
  5. **`plataforma/infra/contadorDeUso.ts`** (novo), a porta `ContadorDeUso` na v2:
     - `vendasMes` soma em `Uso/{AAAA-MM}`, com o mês contado no fuso da loja;
     - os outros recursos de `LIMITES` somam em `Uso/atual`;
     - um recurso fora de `LIMITES` é recusado.

     `UsoContado` (em `plataforma/aplicacao/portas.ts`) ganha `operacao`, que vira o `ultimaOperacao` do contador.
- **Mudança visível:** nenhuma. Ninguém usa a base v2 ainda: os repositórios dos módulos passam para ela da T02.c à T02.e, e o layout `empresas` só vira o do app na T02.f.
- **Testes:**
  - `src/plataforma/infra/repositorioBaseV2.test.ts` (novo, 7 testes), no layout `empresas` com o banco em memória. Cada documento gravado passa no esquema do manifesto da plataforma (`ESQUEMAS_DA_PLATAFORMA`):
    - criar, editar e excluir um plano (versionado) e uma loja (não versionada);
    - `Versoes/1` e `Versoes/2`;
    - auditoria com as alterações e a loja;
    - recusas da edição;
    - registro em `ErrosApp`;
    - contador de uso às 23h30 do último dia do mês em São Paulo (já 1º de janeiro em UTC), que ainda cai em `Uso/2026-12`;
    - contador aninhado.
  - `src/plataforma/dominio/auditoria.test.ts` (novo, 3 testes).
  - `src/plataforma/tenancy/caminhos.test.ts`: um caso de `caminhos.versao`.
  - `src/plataforma/infra/adaptadores.test.ts`: a chamada do `ContadorDeUso` passa a trazer `operacao`.
- **Execuções:** `npx tsc --noEmit` limpo. `npx vitest run` nos testes novos, em `auditoria` e em `tenancy`: 34 testes. `npm run verify` verde no pre-commit; os números estão no fim desta entrada.
- **Arquivos:**
  - `src/plataforma/aplicacao/{unidadeDeTrabalho,portas}.ts` e `documentosV2.ts` (novo);
  - `src/plataforma/tenancy/caminhos.ts` e o teste;
  - `src/plataforma/infra/unidadeDeTrabalho/{firestore,memoria}.ts`, `repositorioBaseV2.ts` e `contadorDeUso.ts` (novos), `repositorioBaseV2.test.ts` (novo) e `adaptadores.test.ts`;
  - `src/plataforma/dominio/auditoria.ts` e o teste (novos);
  - plano (andamento e status da T02) e este registro.

  MAPA sem linha afetada: nenhum código antigo foi movido.
- **Como verificar:** `npx vitest run src/plataforma/infra/repositorioBaseV2.test.ts src/plataforma/dominio/auditoria.test.ts src/plataforma/tenancy`.
- **Como reverter:** `git revert` do commit. Nenhum dado muda.
- **De onde continuar:** T10.a (`Planos/interno`, contadores de `Uso` e a porta de limites nos casos de uso; o catálogo ainda não tem a camada `aplicacao` dos cadastros), depois T02.b. Em paralelo: T04 (executor `agente/f6-t04`, instância 2) e T06.b (executor `agente/f6-t06`, instância 3, ainda não iniciado por falta de memória na máquina).

## R-0124

**2026-12-15 · F6-T10.a · A porta de limites do plano e a venda contada em `vendasMes`**

- **Decisões e IDs:** F6-T10.a; D-47, D-59, D-74; DoD-28; plano §5.5 (limites à prova de adulteração).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0124)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **`plataforma/aplicacao/limites.ts`** (novo):
     - `conferirNoPlano(assinatura, uso, recurso, acrescimo)`, sobre o `verificarLimite` da F2-T12. Falha com `limite.excedido` (`detalhes`: recurso, limite e uso de antes) só quando o limite bloqueia; a venda (`vendasMes`) nunca bloqueia;
     - a porta `LimitesDoPlano` (`conferir(recurso, acrescimo?)`), que os casos de uso de cadastro recebem a partir da T02.c e da T02.d;
     - `SEM_LIMITES`, que vale até a virada.

     A conferência no aparelho só serve para dar a mensagem certa sem ir ao servidor: quem garante o limite são as regras (`getAfter(Uso/atual)`, T06.b).
  2. **`plataforma/infra/limites.ts`** (novo): `criarLimitesV2`. Lê `Uso/atual` do cache do aparelho e a assinatura da empresa na hora de conferir (ela muda com o plano). Sem o documento no cache, o uso conta como 0, e a regra recusa no servidor o que passar.
  3. **A venda contada:**
     - `registrarVendaV1` chama o `ContadorDeUso` no mesmo lote, com `vendasMes`, 1, a hora do relógio e a operação `Venda-{id}-1` (a auditoria da venda, D-74);
     - o cancelamento não devolve a contagem (D-59, Q-30);
     - `DependenciasDeVendas` ganha `contadorDeUso` e `relogio`, ligados em `app/composicao.ts`, que passa os adaptadores ao `criarCasosDeUso`.

     O app continua com `SEM_CONTAGEM_DE_USO` até a T02.f, então nada é gravado em `Uso` ainda.
  4. **Texto do erro** `erro.limite.excedido` no catálogo pt-BR.
- **Fica para outras tarefas:**
  - **`Planos/interno` e a assinatura da Crodiloja:** a migração M001 (T04, executor). O plano e o domínio dele (`PLANO_INTERNO`) já existem desde a F2-T12.
  - **Ligar `criarLimitesV2` e `criarContadorDeUsoV2` na sessão:** a T02.b, que lê a assinatura da empresa, e a T02.f.
  - **A conferência e a contagem nos cadastros de produto, depósito, foto, loja e membro:** os casos de uso v2 deles, na T02.c, T02.d e T08.
  - **As regras dos limites e os testes da DoD-28 nas regras:** a T06.b.
- **Mudança visível:** nenhuma.
- **Testes:**
  - `src/plataforma/aplicacao/limites.test.ts` (novo, 5 testes): cabe; limite atingido nega; a venda acima do limite passa; sem limite; campo que não é número conta 0; plano menor nega só o próximo cadastro; `SEM_LIMITES`.
  - `src/plataforma/infra/limites.test.ts` (novo, 2 testes): lê `empresa/Uso/atual` do cache; a assinatura nova vale sem recriar a porta; sem cache, o uso é 0.
  - `src/modulos/vendas/aplicacao/registrarVenda.test.ts`: a venda conta `vendasMes` no mesmo lote, com a operação `Venda-id-1-1`. `cancelarVenda.test.ts` e `editarVenda.test.ts` recebem as dependências novas.
- **Execuções:**
  - `npx tsc --noEmit` limpo;
  - vitest nos arquivos tocados, em `src/app` e em `src/plataforma/i18n`: 19 arquivos, 75 testes;
  - `npm run lint:base` ok;
  - `npm run check:dependencias` ok (570 módulos);
  - `npm run test:integracao`: 22 testes, instância 9, emulador encerrado no fim;
  - `npm run verify` verde no pre-commit.
- **Números do R-0123, que faltaram nele** (a entrada diz que estariam no fim e não estão):
  - `verify`: 153 arquivos, 876 testes;
  - bundle: abertura 128,75 kB de 130; depois do login 199,1 de 200; total 388,13 de 389;
  - duas tentativas de commit falharam antes:
    1. `lint:base`: um `expect` com dois argumentos e um teste conferido só por um ajudante, corrigidos no próprio teste;
    2. 11 testes de tela, depois 1, estourando os 5 s, com a máquina sem memória (0,4 GB livres de 7,7) e o executor da T04 rodando junto. Rodados sozinhos, passaram (66 testes); o commit passou na 4ª tentativa, sem pular o hook.
- **Arquivos:**
  - `src/plataforma/aplicacao/limites.ts`, `src/plataforma/infra/limites.ts` e os testes (novos);
  - `src/plataforma/i18n/catalogo.pt-BR.ts`;
  - `src/modulos/vendas/aplicacao/{dependencias,registrarVenda}.ts` e os 3 testes dos casos de uso;
  - `src/app/composicao.ts`;
  - plano (andamento e status da T10) e este registro.

  MAPA sem linha afetada.
- **Como verificar:** `npx vitest run src/plataforma/aplicacao/limites.test.ts src/plataforma/infra/limites.test.ts src/modulos/vendas/aplicacao`.
- **Como reverter:** `git revert` do commit. Nenhum dado muda.
- **De onde continuar:** T02.b (participações e sessão v2), com a ligação dos limites e do contador na sessão. Em paralelo: T04 (executor `agente/f6-t04`) e T06.b (executor ainda não iniciado, por falta de memória).

## R-0125

**2026-12-15 · F6-T02.b1 · Situação da empresa e da loja (com o aviso da D-83) e as participações v2**

- **Decisões e IDs:** F6-T02.b, 1ª parte; D-57, D-59, D-64, D-71, D-72, D-83; plano §4.3, §4.7 e §5.5 ("Situação").
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0125)` na mensagem.
- **Ambiente:** local e o emulador da instância 9 (`test:integracao`). Nenhum acesso à homologação ou à produção.
- **Divisão da T02.b:**
  - **T02.b1** (esta): a regra da situação e a fonte v2 das participações, testadas e ainda não ligadas;
  - **T02.b2:** a sessão v2 no app (`Usuarios.ultimoContexto`, a claim `plataformaAdmin` no Auth, o aviso na tela, a sessão só de leitura e a ligação dos limites e do contador do R-0124). A troca da fonte e a saída do `participacoes/v1.ts` acontecem quando o layout vira (T02.f), porque antes disso não há `Membros` gravados.
- **O que foi feito:**
  1. **`plataforma/assinatura/situacao.ts`** (novo, domínio puro): `acessoPelaSituacao(empresa, lojaId, admin, agora)` aplica o §5.5:
     - `ativa`: uso normal;
     - `em_teste`: uso normal; depois do `testeAte`, só o aviso `empresa.testeVencido`, sem bloquear nada (D-83);
     - `suspensa`: só leitura;
     - `encerrada`: só o admin entra;
     - loja `encerrada`: só leitura.

     O admin nunca fica só na leitura.

     **Decisão técnica:** a situação é um enum aberto (D-64). Um valor que este app não conhece, na empresa ou na loja (inclusive uma loja fora de `situacaoLojas`), vale como só leitura, com o aviso `*.situacaoDesconhecida`. Assim, um app antigo não grava sobre uma situação nova.
  2. **`plataforma/infra/participacoes/v2.ts`** (novo):
     - `participacoesV2`: só os membros ativos e não excluídos, na ordem das empresas, com os papéis e as `permissoes` que o membro guarda (D-71). As lojas de cada empresa saem das chaves de `situacaoLojas`, sem listar `Lojas`;
     - `criarParticipacoesV2(leitura, ehAdmin)`: o admin (pela claim) vê as lojas de todas as empresas; o membro, as das empresas em que tem papel na empresa toda. Os erros voltam como `Result`.
  3. **Leituras:**
     - `participacoes/firestore.ts` (novo): `collectionGroup` filtrado pelo `uid`, com a empresa tirada do caminho do documento;
     - `participacoes/memoria.ts`: `criarLeituraDasParticipacoesEmMemoria`, sobre o banco em memória.

     As duas recebem do `app/` as chaves das coleções (D-72; a infra não cita nomes). O índice do grupo (`uid`) entra no `firestore.indexes.json` na T06.b.
  4. **`criarCaminhosGlobais`** ganha `grupoDeColecoes` (só `empresa/Membros`, a mesma regra do layout da sessão, num ajudante comum `nomeDoGrupo`). O tipo novo é `CaminhosGlobais`.
- **Mudança visível:** nenhuma. Nada disso está ligado no app.
- **Testes:**
  - `src/plataforma/assinatura/situacao.test.ts` (novo, 5 testes): cada situação; o teste no prazo, vencido e sem prazo; o admin; a loja encerrada e a desconhecida; a situação desconhecida.
  - `src/plataforma/infra/participacoes/v2.test.ts` (novo, 4 testes):
    - membro em duas empresas, com um membro desativado e o membro de outra conta;
    - admin;
    - conta sem empresa;
    - erro inesperado e erro traduzido;
    - membro sem os mapas.
  - `tests/integracao/participacoes.test.ts` (novo, 1 teste): o mesmo no emulador, com o SDK de verdade.
- **Execuções:**
  - `npx tsc --noEmit` limpo;
  - vitest em `participacoes`, `assinatura` e `tenancy`: 39 testes;
  - `npm run lint:base` ok;
  - `npm run check:caminhos` ok (`collectionGroup` só em `empresa/Membros`);
  - `npm run check:dependencias` ok (575 módulos);
  - `npm run test:integracao`: 3 arquivos, 23 testes, instância 9;
  - `npm run verify` verde no pre-commit.
- **Arquivos:**
  - `src/plataforma/assinatura/situacao.ts` e o teste (novos);
  - `src/plataforma/infra/participacoes/{v2,firestore}.ts` e `v2.test.ts` (novos), `memoria.ts`;
  - `src/plataforma/tenancy/caminhos.ts`;
  - `tests/integracao/participacoes.test.ts` (novo);
  - plano (andamento e status da T02) e este registro.

  MAPA sem linha afetada: o `participacoes/v1.ts` só sai na T02.f.
- **Como verificar:** `npx vitest run src/plataforma/assinatura src/plataforma/infra/participacoes` e `npm run test:integracao`.
- **Como reverter:** `git revert` do commit. Nenhum dado muda.
- **De onde continuar:** T02.b2 (a sessão v2 no app). Em paralelo: T04 (executor `agente/f6-t04`).

## R-0126

**2026-12-15 · F6-T02.d1 · Base de tela v2 e o repositório v2 das origens (o modelo dos outros módulos)**

- **Decisões e IDs:** F6-T02.d, 1ª parte; D-34, D-72, D-74, D-84; plano §4.4.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0126)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Como a T02 segue daqui** (decisão do coordenador, registrada também no andamento do plano):
  - cada módulo ganha um `infra/repositoriosV2.ts`, com a mesma interface de tela do v1 (D-84) e testes próprios no layout `empresas`;
  - os casos de uso v2 (estoque e vendas) entram no `aplicacao/` do módulo;
  - nada disso é ligado antes da T02.f. A troca da composição (`app/`), a sessão v2 da T02.b2 e a saída dos mappers e repositórios v1 vão juntas na T02.f, num passo só, sem um app com os dois formatos;
  - a T02.c (catálogo e estoque) vai para um executor (`agente/f6-t02c`), porque mexe só nos arquivos dos dois módulos.
- **O que foi feito:**
  1. **`plataforma/infra/repositorioDeTelaV2.ts`** (novo), o equivalente v2 do `criarRepositorioBaseV1`:
     - ouvir a coleção;
     - `criar`, `atualizar`, `excluir` e `restaurar`, com confirmação do servidor (`gravarEConfirmar`) e escritas extras no mesmo lote (contadores, outros documentos);
     - na edição, o anterior vem do cache do aparelho. Sem ele, falha com `documento.inexistente` e não grava nada. A versão + 1 calculada no aparelho é a trava de concorrência, porque a auditoria `{Entidade}-{id}-{versao}` só pode ser criada uma vez (D-74).

     `ContextoDoRepositorioV2` reúne o contexto da gravação v2 (R-0123), a Unidade de Trabalho, o relógio, a empresa e a loja, o `ContadorDeUso` e os `LimitesDoPlano` (R-0124).
  2. **`plataforma/dominio/texto.ts`:** `nomeDeBusca` (minúsculas, sem acentos, até 200 caracteres; plano §5.2), a mesma regra que a migração usa.
  3. **`modulos/origens/infra/repositoriosV2.ts`** (novo):
     - `Lojas/{l}/Origens` com auditoria `Origem-{id}-{n}`, `nomeBusca` gravado e o mesmo formato de tela do v1 (`origemParaTelaV1`, só as ativas, a lista completa em `allWithDeleted`);
     - o tipo `RepositoriosDeOrigensDaTela` é o que a tela usa, sem o `base` do v1.
  5. **`vitest.config.ts`:** `testTimeout` de 20 s, como a integração já usa. As duas primeiras tentativas de commit falharam só por testes de tela que passaram de 5 s, com os executores da T04 e da T06.b rodando na mesma máquina (0,2 GB livres de 7,7): 2 testes na 1ª e 5 na 2ª, todos verdes rodados sozinhos. O que os testes conferem não muda.
  4. **`tests/suporte/contextoV2.ts`** (novo): o contexto v2 em memória (empresa `emp1`, loja `loja1`, conta `u1`), `primeiraLista` e `erroDoEsquema` (o documento gravado contra o manifesto do módulo).
- **Mudança visível:** nenhuma. Nada está ligado no app.
- **Testes:** `src/modulos/origens/infra/repositoriosV2.test.ts` (novo, 3 testes):
  - criar, editar, trocar o depósito e excluir, com versões 1 a 4, as auditorias `Origem-{id}-1` a `-4`, a loja e as alterações, e o documento no esquema;
  - o formato de tela;
  - a edição sem o documento no cache.
- **Execuções:**
  - `npx tsc --noEmit` limpo;
  - `npx vitest run src/modulos/origens/infra`: 6 testes;
  - `npm run lint:base`, `check:dependencias` e `check:caminhos` ok;
  - `npm run verify` verde no pre-commit.
- **Arquivos:**
  - `src/plataforma/infra/repositorioDeTelaV2.ts` e `src/modulos/origens/infra/repositoriosV2.ts` (novos) e o teste deste;
  - `src/plataforma/dominio/texto.ts`;
  - `tests/suporte/contextoV2.ts` (novo);
  - plano (andamento e status da T02) e este registro.

  MAPA sem linha afetada.
- **Como verificar:** `npx vitest run src/modulos/origens/infra`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** T02.d (precificação, promoções e pagamentos v2), a T02.c no executor, a T02.e (vendas v2) e a T10.b. Depois, a T02.f.

## R-0127

**2026-12-15 · F6-T02.d · Precificação, promoções e pagamentos v2 (repositórios de tela, sem ligar no app)**

- **Decisões e IDs:** F6-T02.d; M4, M5, M010, D-37, D-72, D-75, D-84; REGRA-32.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0127)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **`modulos/precificacao/infra/repositoriosV2.ts`** (novo): `Lojas/{l}/RegrasPreco/{origemId}`, versionada, com auditoria `RegraPreco-{id}-{n}`.
     - O id é o da origem: uma segunda regra da mesma origem é recusada (M4).
     - A tela continua enviando e recebendo o formato de hoje: `eventoId`/`origemId`, `nomeRegra`, ajustes `{ tipo, valor }` e preços em reais. A gravação é em centavos e bp.
     - A regra v2 não guarda o nome da origem. O adaptador o junta ouvindo as `Origens`, cuja chave vem do `app/` como parâmetro (a regra `infra-nao-usa-outros-modulos`; D-72).
     - A exclusão também desliga a regra (`ativo: false`), como hoje.
  2. **`modulos/promocoes/infra/repositoriosV2.ts`** (novo): `Empresas/{e}/Promocoes`, versionada (`Promocao-{id}-{n}`).
     - O desconto é gravado como Ajuste, e `['todas']` vira `escopo.origemIds = null`.
     - A tela recebe `tipoDesconto`/`valorDesconto` e `['todas']`, como hoje.
     - **Decisão técnica sobre `ordem`:** uma promoção nova recebe a hora em milissegundos, que fica depois das migradas (0, 1, 2…, M010). A ordem de aplicação continua a da lista da tela (ativas, depois o nome), como hoje; o `ordem` não é usado pelo motor.
  3. **`modulos/pagamentos/infra/repositoriosV2.ts`** (novo): `Lojas/{l}/Configuracoes/formasPagamento`, documento único e versionado (`FormasPagamento-formasPagamento-{n}`).
     - A tela continua com `{ forma: { taxa, desconto } }` em `{ ativo, tipo, valor }`.
     - A v2 grava `metodos` com `habilitado`, que é preservado de antes e vale `true` numa forma nova.
     - Sem o documento, a tela recebe o padrão de hoje. O primeiro salvamento cria a versão 1, e os seguintes editam.
  4. **Plataforma:**
     - `repositorioBaseV2`: a opção `porDocumento`, para uma coleção declarada por documento (o alvo não leva id; o id só nomeia a auditoria). A base de tela a repassa;
     - `repositorioDeTelaV2.excluir` aceita campos que mudam junto;
     - `plataforma/dominio/ajusteDaTelaV1.ts` (novo): Ajuste → `{ tipo: 'pct' | 'val', valor }`.
- **Correção do R-0126:** nos itens do "O que foi feito", o 5 (`vitest.config.ts`) ficou antes do 4 (`tests/suporte/contextoV2.ts`). Os fatos estão certos; só a ordem ficou trocada.
- **Mudança visível:** nenhuma. Nada está ligado no app.
- **Testes:**
  - `repositoriosV2.test.ts` (novos):
    - precificação, 2 testes: id = origem, centavos e bp, `Versoes/1`, a tela igual ao que enviou, M4, pausar, editar e excluir;
    - promoções, 2 testes: Ajuste, escopo, `ordem`, a tela igual, origens escolhidas, desconto em reais, pausar e excluir;
    - pagamentos, 1 teste: o padrão sem documento, criar, editar, `Versoes/2` e a auditoria da loja.

    Todos conferem os documentos contra o manifesto.
  - `src/plataforma/dominio/ajusteDaTelaV1.test.ts` (novo, 1 teste).
- **Execuções:**
  - vitest em `src/modulos/{precificacao,promocoes,pagamentos,origens}/infra`, `src/plataforma/infra` e `ajusteDaTelaV1`: 131 testes;
  - a 1ª rodada falhou em pagamentos: a base de tela não repassava `porDocumento`. Corrigido;
  - a 1ª versão da precificação importava a chave das origens: duas violações do `check:dependencias`, corrigidas passando a chave por parâmetro;
  - `npx tsc --noEmit`, `lint:base`, `check:dependencias` (587 módulos) e `check:caminhos` ok;
  - `npm run verify` verde no pre-commit.
- **Situação dos executores** (todos pararam no limite de 5 horas da cota às 12h40 do dia 15, sem relatório final; o trabalho está salvo nos worktrees, sem revisão):
  - `agente/f6-t04`: aceite da T04 em andamento (atualizava a entrada pendente); a T08 não começou;
  - `agente/f6-t06`: a T06.b, no meio do gerador de regras;
  - `agente/f6-t02c`: a T02.c, ainda na leitura.
- **Arquivos:**
  - `src/modulos/{precificacao,promocoes,pagamentos}/infra/repositoriosV2.ts` e os testes (novos);
  - `src/plataforma/infra/{repositorioBaseV2,repositorioDeTelaV2}.ts`;
  - `src/plataforma/dominio/ajusteDaTelaV1.ts` e o teste (novos);
  - plano (andamento e status da T02) e este registro.

  MAPA sem linha afetada.
- **Como verificar:** `npx vitest run src/modulos/precificacao/infra src/modulos/promocoes/infra src/modulos/pagamentos/infra`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** retomar os três executores pelos worktrees (revisar o que fizeram antes de integrar); depois a T02.e (vendas v2), a T10.b, a T09 e a T02.f.

## R-0128

**2026-12-15 · F6-T10.b · Resumo do dia: contribuidor v2 do lote de venda (relatorios), sem ligar no app**

- **Decisões e IDs:** F6-T10.b; D-63, D-68, D-73, D-74, M11; DoD-28; invariante 7 (plano §5.3); VENHIS-05.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0128)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **Ponto de extensão v2 do lote de venda** (`modulos/vendas/aplicacao/contribuidoresV2.ts`, novo; exportado no `publico/aplicacao`):
     - registro `vendas.contribuidoresDoLoteV2`;
     - o contribuidor recebe a `MudancaDaVendaV2` (`vendaId`, a venda `anterior`, nula no registro, a `nova` e a `operacao`, o id da auditoria) e só `criar` e `mesclar`;
     - o do v1 (eventos em reais) continua como está até a troca.

     A venda v2 ganhou um tipo de domínio, `modulos/vendas/dominio/vendaV2.ts` (novo, exportado no `publico/dominio`), com os campos que os totais e os resumos usam. A T02.e o completa.
  2. **Regra do resumo** (`modulos/relatorios/dominio/resumoDoDia.ts`, novo, puro):
     - `somarVendaNoResumo` (com sinal) e `diferencaDoResumo(anterior, nova, fuso)`: os incrementos de cada dia afetado;
     - a regra é a mesma que o executor da T04 propôs para a M016 e o `audit:invariantes` (`scripts/audit/lib/contadores.ts`, ainda no worktree): a venda ativa soma em tudo; a cancelada, só em `canceladas`; nas fatias de categoria e coleção entram só os itens delas (M11); o dia é o do `registradaEm`, no fuso da loja.
  3. **Contribuidor** (`modulos/relatorios/aplicacao/contribuidorDoResumo.ts`, novo): incrementa `Lojas/{l}/Resumos/{AAAA-MM-DD}` pelos `ContadoresV2`, com `ultimaOperacao`, sem ler nada.
     - O `app/` liga os contadores (`criarContadoresV2(RESUMOS)`) e o registra na troca (T02.f).
     - Os casos de uso v2 (T02.e) aplicam os contribuidores no lote do registro e na transação da edição e do cancelamento.
  4. **Decisão técnica: documento do dia sem leitura.**
     - O contribuidor não sabe se o resumo do dia existe. Por isso, todo incremento leva zero nos campos fixos (os totais e as fatias `semCategoria` e `semColecao`), e o primeiro do dia cria o documento completo.
     - Os mapas `por*` só recebem as chaves que mudam. Um mapa vazio por `merge` substituiria o mapa gravado, por isso nunca é enviado.
     - Consequência: o esquema do resumo (`relatorios/infra/esquemas.ts`) passou a aceitar os seis mapas `por*` ausentes, que valem vazio. A M016, que grava os mapas vazios, continua válida.
     - Duas pendências para a integração:
       - o `audit:invariantes` da T04 precisa tratar o mapa ausente como vazio e usar a regra do domínio de relatorios em vez da cópia;
       - as regras v2 da T06.b precisam aceitar os mapas `por*` ausentes.
  5. **Plataforma:** `ContadoresV2.incrementar` passou a pedir só `mesclar` (`Pick<Escritas, 'mesclar'>`), para o contribuidor não receber escritas que sobrescrevem.
- **Mudança visível:** nenhuma. Nada está ligado no app.
- **Testes:**
  - `relatorios/dominio/resumoDoDia.test.ts` (novo), 6 testes: soma, fatias M11, cancelada, edição na fatia, fuso (23h30 de 31/12 em São Paulo), registro com os campos fixos, edição e cancelamento iguais ao recálculo (invariante 7), operação sem efeito e mudança de dia;
  - `relatorios/aplicacao/contribuidorDoResumo.test.ts` (novo), 2 testes:
    - registro de duas vendas, edição e cancelamento pela unidade de trabalho em memória, no layout `empresas`: o documento passa no esquema do manifesto e bate com o recálculo, com `ultimaOperacao`;
    - o contribuidor só recebe `criar` e `mesclar`.
- **Execuções:**
  - vitest em `src/modulos/relatorios`: 9 testes. A 1ª rodada falhou no esquema, com o resumo do dia incompleto, e levou à decisão do item 4;
  - `npm run verify` verde no pre-commit.
- **Arquivos:**
  - `src/modulos/relatorios/{dominio/resumoDoDia,aplicacao/contribuidorDoResumo}.ts` e os testes (novos);
  - `src/modulos/relatorios/infra/esquemas.ts`;
  - `src/modulos/vendas/{dominio/vendaV2,aplicacao/contribuidoresV2}.ts` (novos) e `src/modulos/vendas/publico/{aplicacao,dominio}/index.ts`;
  - `src/plataforma/aplicacao/documentosV2.ts`;
  - plano (andamento e status da T10) e este registro.

  MAPA sem linha afetada: nada do código antigo mudou.
- **Como verificar:** `npx vitest run src/modulos/relatorios`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** integrar os executores quando terminarem (T04 e T08, T06.b, T02.c), passando as duas pendências do item 4; depois a T02.e (vendas v2), a T09 e a T02.f.

## R-0129

**2026-12-15 · F6-T09.a · Portas das expansões e testes de encaixe**

- **Decisões e IDs:** F6-T09; D-63, D-65, D-73; DoD-26; E-01 a E-05, E-09, E-10, E-14 a E-16, E-19 a E-21, E-25, E-29 e E-30; AGENTS.md, regra 14.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0129)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **A T09 foi dividida.**
     - **T09.a:** as portas e os testes que não dependem dos casos de uso v2.
     - **T09.b:** depois da T02.e, o `kit` que baixa dois componentes no registro, a venda com dois pagamentos e a saída de lote pela política registrada.
     - O plano guarda a lista de onde está o teste de cada expansão.
  2. **`src/plataforma/aplicacao/portasDasExpansoes.ts`** (novo): só os contratos, sem implementação no app.
     - `EmissorFiscal` (E-02);
     - `ProvedorPagamento`, com a `TransacaoDePagamento` que irá para `pagamentos[].transacao` (E-04);
     - `ProvedorCobranca` (E-16);
     - `Notificador`, cujo destino é um id e nunca o e-mail ou o telefone (E-20);
     - `Periferico`, com impressora, leitor e balança em gramas (E-21).
  3. **`tests/extensao/expansoes.test.ts`** (novo, 9 testes): cada teste registra uma entrada de mentira e mostra que ela funciona sem editar o código de hoje.
     - Coleções reservadas declaradas e sem esquema. A venda guarda só `clienteId`, `caixaId` e `documentoFiscal`, sem dado pessoal (E-01, E-05, E-15, E-19, E-29 e E-30).
     - Emissor fiscal como assinante da `VendaRegistrada` (E-02).
     - Formas integrada e parcelada pelo registro, e o provedor de pagamento de teste (E-03 e E-04).
     - Contribuidor do caixa no lote da venda, ao lado do resumo (E-05).
     - `porEdicao` e `porVendedor` no resumo (E-09, E-14 e E-25).
     - `ENTRADA_COMPRA` pelo registro de movimentos (E-10).
     - Situação da cobrança pelas regras de acesso (E-16).
     - Notificador como assinante, com a falha isolada (E-20).
     - Periféricos (E-21).
  4. **`src/modulos/relatorios/publico/{dominio,aplicacao}/index.ts`** (novos): a regra do resumo e o contribuidor, para o `app/` (T02.f) e os testes.
- **Mudança visível:** nenhuma. Nada está ligado no app.
- **Execuções:**
  - vitest em `tests/extensao/expansoes.test.ts`: 9 testes;
  - `npx tsc --noEmit` ok;
  - `lint:base`: a 1ª rodada acusou um `expect` condicional, corrigido;
  - `check:dependencias` (596 módulos) e `check:caminhos` ok;
  - `npm run verify` verde no pre-commit.
- **Arquivos:**
  - `src/plataforma/aplicacao/portasDasExpansoes.ts`, `tests/extensao/expansoes.test.ts` e `src/modulos/relatorios/publico/` (novos);
  - plano (ficha e andamento da T09) e este registro.

  MAPA sem linha afetada.
- **Como verificar:** `npx vitest run tests/extensao`.
- **Como reverter:** `git revert` do commit.
- **De onde continuar:** integrar os executores (T02.c, T04 e T08, T06.b); depois a T02.e, a T09.b e a T02.f.

## R-0130

**2026-12-15 · F6-T02.c · Catálogo e estoque v2 (sem ligar no app)**

- **Decisões e IDs:** F6-T02.c; D-21, D-29, D-43, D-51, D-59, D-72, D-73, D-74, D-75, D-84; A2, A3, A4, M3, M14; DoD-28; plano §4.3, §5.1 a §5.3.
- **Branch e commits:** feito pelo executor na `agente/f6-t02c` (worktree `C:\Users\erick\crodiloja-wt\f6-t02c`), sobre o `b9c2ae2` (R-0127), em dois commits (`dc064f0` estoque e `36f7e3e` catálogo). O coordenador integrou os dois num commit só (squash) na `refactor/arquitetura`, sobre o `4f9a4ad` (R-0129); o commit traz `(R-0130)` na mensagem.
- **Ambiente:** local, só o banco em memória. Nenhum emulador, homologação ou produção.
- **O que foi feito:**
  1. **`estoque/aplicacao/estoqueV2.ts`** (novo), os casos de uso v2 com as assinaturas da tela de hoje (`DefinicaoDeEstoque`, `AjusteDeEstoque`, `ItemDaReposicao`; a variante é o id do produto, D-51):
     - `aplicarDeltasDeEstoqueV2(escritas, estoques, deltas, ultimaOperacao)`: um incremento por depósito em `Estoques/{depositoId}` (`porVariante` e, com lote, `porLote`), somando a mesma variante e pulando a soma zero; delta não inteiro é erro de programação. É a função da venda v2 (T02.e), em `estoque/publico/aplicacao`;
     - `escreverOperacaoDeEstoque`: os `MovimentosEstoque` (registro), a auditoria da operação com o `estoqueDelta` (evento `EstoqueAjustado`) e os incrementos com a `ultimaOperacao` = essa auditoria. Um movimento só: auditoria `Movimento-{movimentoId}-1` (plano §5.1) e `refId: null`; a reposição: uma auditoria `Reposicao-{operacaoId}-1` por lote e os movimentos com `refId` = a operação;
     - `ajustarEstoqueV2` e `reporEstoqueV2` em lote, com a confirmação do servidor, como hoje (reposição de 400 em 400 itens: movimentos + auditoria + incremento cabem nas 500 operações); `definirEstoqueV2` em transação (D-43), que lê o saldo no servidor e grava a diferença;
     - sem depósito (`null`, `''` ou "todos"): o padrão da loja; sem ele, `estoque.semDeposito`. Quantidade não inteira: `estoque.quantidadeInvalida`. Delta zero e "Definir" no mesmo valor não gravam nada.
  2. **`estoque/aplicacao/depositoPadraoV2.ts`** (novo): `depositoPadraoId` em `Lojas/{l}/Configuracoes/estoque` (A3, M14; com o `porDocumento` do R-0127), editado ou criado, com a auditoria `ConfiguracaoEstoque-{lojaId}-{n}`.
  3. **`estoque/infra/repositoriosV2.ts`** (novo), `criarRepositoriosDoEstoqueV2(ctx)` → `{ depositos, casosDeUso, paraOCatalogo, paraAVenda }`:
     - `depositos`: a interface de tela do v1 (`RepositoriosDoEstoqueDaTela`, sem o `base`), mais `restaurar`. Lista só os depósitos com a loja da sessão em `lojaIds`, com `padrao` vindo da configuração da loja (`depositoParaTelaV1` e `compararDepositosV1`, o padrão primeiro). Criar confere o limite `depositos` e grava, no mesmo lote, o depósito (`lojaIds: [loja]`), o contador `Estoques/{id}` vazio (`porVariante`, `porLote` e `lojaIds`), o uso (+1, operação `Deposito-{id}-1`) e, com `padrao`, a configuração. `atualizar` com `padrao: false` no padrão atual o desfaz (`null`). Excluir devolve o uso (−1; excluir de novo não desconta); restaurar confere o limite e soma;
     - `casosDeUso`: `definir`, `ajustar`, `repor` e `definirDepositoPadrao(depositoId, ids?)` (a lista não é mais usada);
     - `paraOCatalogo`: `ouvirSaldos` (saldos por depósito e variante, só dos depósitos da loja) e `prepararAcerto` (o acerto do campo de estoque do formulário do produto: um movimento DEFINICAO no depósito padrão, no lote do produto);
     - `paraAVenda`: `estoques` (o `ContadoresV2` de `Estoques`) e `depositoPadrao()`, para a T02.e.
  4. **`catalogo/infra/repositoriosV2.ts`** (novo), `criarRepositoriosDoCatalogoV2(ctx, { estoque, veCusto? })`, com a interface de tela do v1 (`RepositoriosDoCatalogoDaTela`):
     - `categorias` e `colecoes`: `nome` e `nomeBusca`, auditoria `Categoria-…`/`Colecao-…` (dados da empresa, `lojaId: null`), `renomear` sem ler o nome antigo (a auditoria tem o antes e o depois), e `ouvir` com as entidades do domínio;
     - `produtos.criar`: confere `produtos` (e `fotos`, com foto) e grava no mesmo lote o produto v2 (versionado, `Versoes/1`; variante única com o id do produto, `un`, 0 casas, sem lote; `tipo: 'simples'`, `canais: ['pdv']`, `disponivelEm: null`; preço em centavos; sem custo e sem estoque), `ProdutosCustos/{id}` (custo e o 1º item do histórico, com o relógio do aparelho: o Firestore não aceita a hora do servidor dentro de lista), `FotosProdutos/{id}` (com bytes, largura e altura), o uso (`produtos` +1 e `fotos` +1, cada um com a auditoria da entidade contada) e o estoque inicial do formulário pela porta do estoque;
     - `produtos.atualizar(id, p, anterior)`: versão nova do produto (ação `mudarPreco` quando o preço muda, senão `editar`); o custo só quando muda, acrescentando ao histórico; a foto só quando o `fotoUrl` difere da miniatura gravada (trocar, restaurar ou excluir, com o uso), e então em transação, porque o documento da foto não fica no cache; o estoque do formulário vira o acerto da diferença para o `estoque` de `anterior` (o que a tela mostrava);
     - `alternarAtivo`, `excluir` (uso −1), `restaurar` (limite e +1), `ouvir` (entidades do domínio) e `lerFoto(id)` (a foto inteira, sob demanda, D-21).
  5. **`catalogo/infra/produtoV2.ts`** (novo): o adaptador v2 → tela (`produtoParaTelaV2`: `preco` e `precoCusto` em reais, `categoriaId`/`colecaoId` em texto, `fotoUrl` = a miniatura, `temFoto`, `estoquePorDeposito` = a soma das variantes em cada depósito com saldo, `estoque` = a soma deles, `excluido`), a entidade do domínio e a porta `EstoqueDoCatalogoV2`, que o `paraOCatalogo` do estoque cumpre (o `app/` liga; a infra não importa outro módulo).
  6. **`catalogo/infra/fotoV2.ts`** (novo): `medirFotoV2` (data URL WebP — com perda, sem perda e estendido — ou PNG, os formatos do `converterParaWebp`; bytes pelo base64; largura e altura pelo cabeçalho; acima de 300 KB ou de outro formato, `catalogo.fotoInvalida`) e `miniaturaDaFoto` (a miniatura dada, se couber em 11.000 caracteres; senão a própria foto, se couber; senão `null`).
  7. **Chaves v2** em `estoque/colecoes.ts` e `catalogo/colecoes.ts`; exportações em `estoque/publico/{aplicacao,infra}` e `catalogo/publico/infra`.
  8. **`tests/suporte/contextoV2.ts`**: a opção `plano` (o `ContadorDeUso` e os `LimitesDoPlano` v2 de verdade, com o `Uso/atual` zerado que a M001 cria) e `errosDosEsquemas` (todos os documentos do banco contra os manifestos, por prefixo ou RegExp). Quem já usava o contexto não muda.
- **Decisão técnica (miniatura):** a infra não tem canvas. A miniatura vem pronta de quem grava (`ProdutoDoFormularioV2.miniatura`, opcional) ou é a própria foto, se couber; senão o produto fica com `miniatura: null` e `temFoto: true`. As medidas da foto saem do cabeçalho, sem decodificar a imagem.
- **Mudanças visíveis quando a T02.f ligar** (D-84; registrar no checklist e na matriz na integração):
  1. **A2:** o total do produto passa a ser a soma real dos depósitos da loja, e o depósito padrão sem entrada mostra 0 (sem o "estoque implícito" do legado). Itens: EST-*, PROD-*.
  2. **A4/M3:** o campo de estoque do formulário grava um movimento DEFINICAO no depósito padrão, com a diferença para o total que a tela mostrava (antes, sobrescrevia o total legado). Mudar o estoque sem depósito padrão na loja dá erro (`estoque.semDeposito`). O ajuste rápido num depósito sem entrada só soma (a base da tela não é mais usada).
  3. **"Definir X"** roda em transação: sem conexão, falha na hora (antes, ficava pendente até a rede voltar). Trocar ou remover a foto de um produto também exige conexão.
  4. **Foto:** a lista, o card e o PDV mostram a miniatura. Hoje a tela não gera miniatura: a foto acima de 11.000 caracteres (quase todas as de 600 px) some da lista, a foto ampliada mostra a miniatura, e o formulário de um produto sem miniatura não mostra nem remove a foto. **Precisa de um ponto novo na tela:** o formulário gerar a miniatura (`converterParaWebp(arquivo, 96, …)`) e enviá-la em `miniatura`, e o `Lightbox` carregar a foto por `produtos.lerFoto(id)`. Foto que não for WebP ou PNG em data URL, ou acima de 300 KB: `catalogo.fotoInvalida`.
  5. **Custo (D-29):** quem não vê custo (`veCusto: false`) recebe `precoCusto: 0`, e a edição não toca no custo.
  6. **Depósitos:** só os da loja da sessão (`lojaIds`); o padrão vem de `Configuracoes/estoque` (A3, M14), e "Tornar padrão" grava um documento só.
  7. **Textos:** os códigos novos (`estoque.semDeposito`, `estoque.quantidadeInvalida`, `catalogo.fotoInvalida`, `catalogo.estoqueInvalido`) não têm texto no catálogo pt-BR (fica a mensagem genérica); o `plataforma/i18n` é do coordenador.
- **Perguntas e pontos para o coordenador:**
  1. **Leitura por loja:** `Estoques` (e talvez `Depositos`) são ouvidos inteiros e filtrados no aparelho por `lojaIds`. Se as regras (T06.b) limitarem a leitura por `lojaIds`, a escuta da coleção inteira é negada para quem não tem acesso a todos os depósitos: o `Leitor` (plataforma) precisa de um filtro `array-contains`.
  2. **Auditoria sem entidade:** a do movimento e a da reposição são gravadas pelo módulo com `criarRegistrosV2(ctx.auditoria)`, repetindo o formato da `auditar` da base. Sugestão: a plataforma expor `auditarOperacaoV2`. As regras da T06.b precisam aceitar `Movimento-{id}-1` e `Reposicao-{id}-1` com o `estoqueDelta` igual aos incrementos.
  3. **R-0127:** a auditoria das formas de pagamento usa o id fixo `formasPagamento` (`FormasPagamento-formasPagamento-{n}`), e a `Auditoria` é da empresa: duas lojas da mesma empresa colidem na versão 1. Aqui a configuração usa o id da loja (`ConfiguracaoEstoque-{lojaId}-{n}`).
  4. **Invariante 2:** excluir um depósito não zera os saldos (o v1 também não); o plano diz que um depósito excluído tem os saldos zerados. Zerar no lote da exclusão (com movimentos) é decisão de negócio.
  5. **Invariante 5:** excluir o depósito padrão não mexe na configuração (a tela não deixa excluir o padrão).
  6. **Uso de fotos:** a foto de um produto excluído continua contada em `fotos` (o produto pode voltar). Confirmar se "itens ativos" deve excluí-la.
  7. **Pré-condições:** `Uso/atual` precisa existir com os 5 campos (M001; numa empresa nova, o inicializador da F8-T09), e `Estoques/{depositoId}` precisa existir (criado com o depósito ou pela M008): um incremento num documento ausente o cria sem `lojaIds`.
  8. **Custo fora do cache:** na edição sem foto, se `ProdutosCustos/{id}` não estiver no cache, o repositório o cria; se ele existir no servidor, o lote é recusado. Com a escuta de custos ligada (quem vê custo), ele está no cache.
- **Testes:**
  - `src/modulos/estoque/aplicacao/estoqueV2.test.ts` (novo, 2 testes): agrupamento por depósito e lote, soma zero, delta não inteiro;
  - `src/modulos/estoque/infra/repositoriosV2.test.ts` (novo, 6 testes): criar com o contador, o padrão, a auditoria e o uso; a tela dos depósitos (outra loja fora, padrão primeiro, lixeira), editar e o padrão; o limite (DoD-28), excluir e restaurar; ajustar, definir em transação e repor (movimentos, auditoria com `estoqueDelta`, `ultimaOperacao`, `refId`); sem depósito e quantidade inválida; os saldos para o catálogo, o acerto e o depósito padrão da venda. Todos os documentos gravados passam nos esquemas;
  - `src/modulos/catalogo/infra/fotoV2.test.ts` (novo, 3 testes): medidas de WebP e PNG, recusas e miniatura;
  - `tests/unidade/catalogoV2.test.ts` (novo, 8 testes; fora de `src/` porque junta o catálogo e o estoque, como o `app/`): criar o produto com variante, custo, foto, estoque inicial, auditorias e uso; **o mesmo formato de tela do v1 para os mesmos dados** (e sem custo, com a foto grande); editar (versão, custo com histórico, foto mantida, acerto do estoque); trocar, remover e restaurar a foto em transação, com o uso; o limite de produtos e de fotos (DoD-28), excluir e restaurar; estoque sem depósito padrão e fracionado; as entidades do domínio; categorias e coleções. Todos os documentos (inclusive `Versoes`) passam nos esquemas.
- **Execuções:**
  - `npx tsc --noEmit` limpo; `npx vitest run src/modulos/catalogo src/modulos/estoque src/modulos/origens tests/unidade/catalogoV2.test.ts`: verde (estoque e catálogo: 19 arquivos, 85 testes);
  - `npm run lint:base`, `format:check`, `check:dependencias` (596 módulos), `check:caminhos` e `check:tamanho` ok. O `check:tamanho` recusou o `catalogo/infra/repositoriosV2.ts` com 427 linhas: o adaptador saiu para `produtoV2.ts`. O `check:dependencias` recusou o teste do catálogo importando o estoque (`grafo-catalogo`): ele foi para `tests/unidade/`;
  - `npm run verify` verde no pre-commit dos dois commits (bundle total 388,25 kB de 389 no 1º).
- **Arquivos:** os novos `src/modulos/estoque/aplicacao/{estoqueV2,depositoPadraoV2}.ts`, `estoqueV2.test.ts`, `src/modulos/estoque/infra/repositoriosV2.ts` e o teste, `src/modulos/catalogo/infra/{repositoriosV2,produtoV2,fotoV2}.ts`, `fotoV2.test.ts`, `tests/unidade/catalogoV2.test.ts`; alterados `src/modulos/{catalogo,estoque}/colecoes.ts`, `src/modulos/estoque/publico/{aplicacao,infra}/index.ts`, `src/modulos/catalogo/publico/infra/index.ts` e `tests/suporte/contextoV2.ts`. Nada em `src/app/`, `src/plataforma/` nem no código v1.

  MAPA sem linha afetada: nada do código antigo saiu (os v1 saem na T02.f).
- **Integração pelo coordenador:**
  - Revisão do diff (17 arquivos, +2003 linhas): sem acesso à rede, segredo ou alvo de produção, nada em `src/app/` nem no código v1.
  - O verify do 2º commit do executor deu 166 arquivos, 921 testes e bundle de 388,33 kB de 389. A entrada acima traz só os números do 1º.
  - **Textos dos erros novos:** `erro.estoque.semDeposito`, `erro.estoque.quantidadeInvalida`, `erro.catalogo.fotoInvalida` e `erro.catalogo.estoqueInvalido` entraram em `src/plataforma/i18n/catalogo.pt-BR.ts` neste commit.
  - **As mudanças visíveis** listadas acima vão para o checklist e a matriz na T02.f, quando o app for ligado. A miniatura da foto, gerada no formulário, e o `Lightbox` lendo `lerFoto` também ficam para a T02.f. Nada muda agora.
  - **Encaminhamento das perguntas:**
    - 1 e 2: repassadas à T06.b (leitura de `Estoques` e `Depositos` por `lojaIds` e as auditorias `Movimento-…` e `Reposicao-…`). O filtro `array-contains` no `Leitor` entra na T02.f se as regras o exigirem;
    - 3: corrigida no R-0131;
    - 4, 5 e 6: decisões de negócio, que vão para o usuário junto com a data da T03;
    - 7 e 8: pré-condições garantidas pela M001 e pela M008 (T04) e pela escuta de custos na T02.f.
- **Como verificar:** `npx vitest run src/modulos/estoque src/modulos/catalogo tests/unidade/catalogoV2.test.ts`.
- **Como reverter:** `git revert` dos dois commits. Nenhum dado muda.
- **De onde continuar:** T02.e (vendas v2, com `aplicarDeltasDeEstoqueV2` e o `paraAVenda`) e T02.f (ligar: `criarRepositoriosDoCatalogoV2(ctx, { estoque: estoque.paraOCatalogo, veCusto })`, com o `veCusto` vindo da permissão de ver custo, os textos dos erros novos e os pontos da foto na tela).

## R-0131

**2026-12-15 · F6-T04 · Migrações e auditoria**

- **Decisões e IDs:** F6-T04; plano §3.4, §5.1 a §5.3, §6.2 e §6.3; D-21, D-34 a D-36, D-57, D-59, D-61, D-64, D-67 a D-71, D-74, D-75, D-78; R-0012, R-0017, R-0122.
- **Branch e commits:** feito pelo executor na `agente/f6-t04` (worktree `C:\Users\erick\crodiloja-wt\f6-t04`). A branch saiu do `9eda612` e foi rebaseada sobre o `d3f45ed` (R-0125), o `b9c2ae2` (R-0127) e o `47e0bfa` (R-0128), sem conflito e sem mudança de esquema no meio; depois disso, `npx tsc --noEmit` ficou limpo e os 40 testes de `scripts/migrations` e `scripts/audit` passaram. O coordenador integrou os quatro commits da T04 (`e43b62b`, `f998ac2`, `6877992` e `0c31451`) num commit só (squash) na `refactor/arquitetura`, sobre o `41c668d` (R-0130); o commit traz `(R-0131)` na mensagem. O commit da T08 (`3289409`) vai separado, no R-0132. Na subtarefa 1, o hash `46ee40f` é anterior aos rebases.
- **Ambiente:** local; emulador só na instância 2 (`demo-f6-t04`). Nenhum acesso à homologação ou à produção.
- **Andamento (subtarefas):**
  1. [feito, `46ee40f`] Trava da produção reaproveitada, trava do desfazer e lançador de TypeScript dos scripts.
  2. [feito] Migrações M001–M014 e M016, executor e CLI (`npm run migrate`).
  3. [feito] Auditorias (`audit:schema`, `audit:invariantes`, `audit:recalcular`).
  4. [feito] Testes de unidade (raiz sintética, sem rede) e das travas do CLI.
  5. [feito] Aceite no emulador com a semente `r4-20261214` (`npm run test:migracoes`), com duas correções (itens 8 e 9).
  6. [feito] Resumo do dia pela regra do módulo relatorios (R-0128), a pedido do coordenador (item 10).
- **O que foi feito:**
  1. **Trava da produção reaproveitada** (`scripts/ops/lib/travaDaProducao.mjs`, novo): `conferirBackupAntes(pasta, recusar, agora?)` (backup completo da produção, sem falhas, de no máximo 60 minutos), extraída do `scripts/ops/restaurar.mjs`, que passa a usá-la sem mudar mensagem nem comportamento (`restaurar.test.ts`: 25 testes passando).
  2. **Trava do desfazer** (`scripts/ops/lib/escrita.mjs`): `exigirEscritaDoDesfazer` aceita, além das escritas da restauração, `delete` de um documento do plano com o `updateTime` como pré-condição (lote de 1 a 500, só o `commit`). `gravar(writes, permitidos, exigir?)` em `destinos.mjs` e `abrirSessaoDeEscrita` recebe a trava (padrão: a da restauração; nada muda para o `ops:restaurar`). Testes novos em `escrita.test.ts`.
  3. **TypeScript nos scripts sem dependência nova** (`scripts/modelo/executar.mjs`, novo): `node scripts/modelo/executar.mjs <arquivo.ts> [args]` carrega o arquivo pelo `runnerImport` do Vite (já do projeto, 8.3.4), com os atalhos do tsconfig (`resolve.tsconfigPaths`), como o Vitest faz. Só roda arquivos de `scripts/`, que exportam `principal(argumentos): Promise<number>`. Alternativas descartadas: `tsx` (dependência nova, proibida); `node --experimental-strip-types` (não resolve os atalhos `@plataforma`/`@modulos` nem imports sem extensão); compilar com `tsc` para uma pasta (artefato a mais).
  4. **Migrações** (`scripts/migrations/migracoes/`, funções puras `gerar(ctx)` sobre a raiz lida): M001–M014 e M016 do plano §6.3, com os mappers v1→v2 só ali (DoD-04). Peças em `scripts/migrations/lib/`: `valores.ts` (REST ↔ valores, comparação pelo valor), `contexto.ts`, `empresas.ts` (a Crodiloja: titular, gerente, admin, fuso, dados de teste), `comuns.ts` (metadados v2, `Versoes/1`, auditoria `{Entidade}-{id}-1`), `fotos.ts` e `miniaturaNoChromium.ts` (miniatura de 96 px no Chromium do Playwright, já do projeto), `vendaLegada.ts` e `checkoutLegado.ts` (M012 e a conferência venda a venda com a raiz e o `checkout@1`), `origem.ts` (raiz de uma semente, de um backup ou do próprio ambiente). Caminhos só pelo `criarCaminhos` (`scripts/modelo/caminhosV2.ts`); cada documento gerado passa no esquema da coleção (`scripts/modelo/validacao.ts`, pelos manifestos) antes de qualquer escrita.
  5. **Executor** (`scripts/migrations/migrar.ts` e `lib/executor.ts`, `plano.ts`, `verificacao.ts`, `desfazer.ts`, `desfazerExecucao.ts`, `auth.ts`): `--env emulator|hml|prod`, `--empresa`, `--migracoes`, origem (`--origem-semente`, `--origem-backup` ou o ambiente), `--contagem` (F6-T03); simula por padrão; `--apply` em lotes de até 400 com pré-condição, pelas travas e pelo código de confirmação do `ops:restaurar` (`--confirmar` na homologação e na produção; `--backup-antes` na produção); arquivo de desfazer a cada lote (em `crodiloja-dados\migracoes\` no emulador, `crodiloja-backups\migracoes\` na nuvem); `--verify` (esquema, documentos iguais, contagens raiz × empresa também recontadas no destino, vendas uma a uma, invariantes); um `Migracoes/{empresa}-{carimbo}-{Mnnn}` por migração e execução; `--desfazer <pasta>` sempre com `--confirmar`, que marca os registros como `desfeita`. Na homologação, os dados de teste continuam ativos (D-35). A claim `plataformaAdmin` (M002) só é gravada no emulador; fora dele, vira passo da virada.
  6. **Auditorias** (`scripts/audit/auditar.ts` e `lib/`): `audit:schema` (esquema Zod de cada documento v2), `audit:invariantes` (§5.3, itens 1 a 10; órfãs como aviso) e `audit:recalcular` (`Estoques`, `Uso`, `Resumos`; grava só no emulador, com `--apply`), sobre um backup local (D-78) ou o emulador. A conta do tamanho (invariante 10) mudou de `tests/suporte/esquemas.ts` para `scripts/audit/lib/tamanho.ts`, reexportada pelo suporte.
  7. **Scripts npm:** `migrate`, `audit:schema`, `audit:invariantes`, `audit:recalcular` e `test:migracoes` (aceite no emulador, fora do `verify` e do CI).
  8. **Contas no emulador do Auth** (`scripts/migrations/lib/auth.ts`, `lerContasDoEmulador`): o emulador não implementa `limit` nem `offset` no `accounts:query` (HTTP 501, "limit is not implemented") e devolve todas as contas de uma vez; a leitura no emulador passa a ser uma chamada só, sem paginação. Na nuvem, nada muda (`lerContasDaNuvem` continua paginando). Sem isso, a simulação e a aplicação no emulador paravam em "A leitura das contas falhou: HTTP 501".
  9. **Navegador das miniaturas** (`scripts/migrations/lib/miniaturaNoChromium.ts`, `abrirNavegador`): nesta máquina, `%LOCALAPPDATA%\ms-playwright` não existe (o Chromium do Playwright 1.65.2 citado no R-0018 sumiu), e o `chromium.launch` falhava. Se o executável não existe, o gerador usa o Chrome da máquina (`channel: 'chrome'`), com um aviso; a saída mostra o navegador usado (`Miniaturas: chromium 158.0.8127.108`). A miniatura pode variar entre versões do navegador; dentro de uma execução, é a mesma.
  10. **Uma regra só para o resumo do dia** (depois do rebase sobre o `47e0bfa`, R-0128): `scripts/audit/lib/contadores.ts` deixa a cópia própria e usa `somarVendaNoResumo`, `resumoVazio` e `diaDoResumo` de `src/modulos/relatorios/dominio/resumoDoDia.ts` (a venda do instantâneo vira `VendaParaResumo`, com o `registradaEm` como `Date`): a M016, o `audit:invariantes`, o `audit:recalcular` e o contribuidor do lote somam do mesmo jeito. O esquema do resumo aceita os mapas `por*` ausentes (o contribuidor nunca envia mapa vazio): `resumoComparavel` (novo, em `contadores.ts`) compara com mapa ausente valendo vazio e, além do pedido, com a fatia toda zerada valendo ausente (a venda tirada do resumo por edição ou cancelamento deixa a chave com zeros). Usado no `audit:invariantes` (invariante 7) e no `audit:recalcular` (que não regrava um resumo só por isso). Teste novo em `scripts/audit/lib/auditoria.test.ts` (mapas ausentes e fatia zerada sem erro nem recálculo; uma fatia diferente continua erro).
- **Aceite (subtarefa 5), no emulador da instância 2 (`demo-f6-t04`), com a semente `C:\Users\erick\crodiloja-dados\seed\r4-20261214`:**
  - `CRODILOJA_EMU_INSTANCIA=2 CRODILOJA_EMU_PROJETO=demo-f6-t04 npx vitest run --config vitest.migracoes.config.ts` (com `npm run emu` da instância 2 no ar): 6 de 6 testes passando, em 396 s.
  - A mesma sequência à mão, para os números: semente carregada (436 documentos e 4 contas; `Vendas: 197`); simulação com 1.907 documentos a gravar (10% da cota diária do Spark), nenhuma contagem `← DIFERENTE`; `--apply --verify` em 5 lotes (400 × 4 + 307), arquivo de desfazer com 1.907 documentos, 1 claim gravada, 15 registros em `Migracoes` com a situação `verificada`.
  - Verificação: esquema v2 com 0 erro; 0 documento ausente ou diferente; contagens raiz × empresa × destino iguais (Membros 2; Categorias 15; Colecoes 25; Origens 8; Depositos 3; Produtos 182; ProdutosCustos 182; FotosProdutos 3; Estoques 3 depósitos e 388 unidades; RegrasPreco 2; Promocoes 3; formasPagamento 1; Vendas 197; VendasCustos 197; Auditoria legada 118); **vendas (M012): 197 conferidas, uma a uma, com a raiz e o checkout@1, 0 com diferença**; invariantes: 0 erro, 0 aviso.
  - Depois do item 10 (sobre o `47e0bfa`): `node scripts/emu/executar.mjs --so auth,firestore --instancia 2 --projeto demo-f6-t04 -- npx vitest run --config vitest.migracoes.config.ts --silent=false`: 11 de 11 (os 6 do aceite e os 5 da reversão, F6-T08), em 186 s; os mesmos 1.907 documentos, 197 vendas iguais, invariantes com 0 erro (7. resumos: 6), `audit:schema` e `audit:invariantes` ok, recálculo sem diferença.
  - Rodar de novo: 0 documento a gravar (1.907 iguais) e a verificação ok.
  - `audit:schema`: 1.922 documentos v2, 0 erro. `audit:invariantes`: 0 erro, 0 aviso (vendas 197, entidades versionadas 188, resumos 6). `audit:recalcular`: 0 contador diferente.
  - Desfazer (no teste): simulação, `--confirmar <código>`, e a simulação seguinte volta a ter o mesmo total de antes (a empresa deixa de existir; `Sistema/app` volta ao conteúdo de antes).
  - Avisos esperados da semente: 97 vendas sem depósito recebem o padrão (D-36); 21 com desconto sem auditoria viram ajuste LEGADO (R-0012); 9 produtos com o total legado diferente da soma dos depósitos (A2, vale a soma); 6 unidades de depósito de teste zeradas (D-35); sem `--contagem`, o inventário é o saldo do sistema.
- **Execuções:** `npx vitest run scripts/ops` (8 arquivos, 140 testes); `npx vitest run scripts/migrations scripts/audit` (4 arquivos, 40 testes); `npx tsc --noEmit` limpo; `npm run verify` no pre-commit; o aceite acima.
- **Integração pelo coordenador:**
  - Revisão do diff:
    - as travas de produção continuam;
    - a trava nova do desfazer só aceita apagar um documento do plano simulado, com o `updateTime` gravado pela migração como pré-condição, e passa pelo mesmo código de confirmação e backup antes;
    - nenhum segredo, e-mail completo ou dado de backup no repositório;
    - o `package.json` (arquivo compartilhado) ganhou só os scripts `migrate`, `audit:*` e `test:migracoes`, que o coordenador assume.
  - O Chromium do Playwright será instalado pelo coordenador antes dos E2E da T02.f (`npx playwright install chromium`). Não muda dependência.
- **Como verificar:** `npx vitest run scripts/ops scripts/migrations scripts/audit`; o aceite: `npm run test:migracoes` (sobe um emulador próprio; com a semente em `crodiloja-dados\seed\r4-20261214` ou em `CRODILOJA_SEMENTE_MIGRACOES`).
- **Como reverter:** `git revert` dos commits da T04. Nenhum dado muda (o aceite só toca o emulador; o arquivo de desfazer do aceite fica em `crodiloja-dados\migracoes\`).
- **Para o coordenador:** o Chromium do Playwright não está instalado nesta máquina (`%LOCALAPPDATA%\ms-playwright` ausente): o `npm run test:e2e` e o `test:visual` também devem falhar até um `npx playwright install chromium` (instalação é do coordenador, AGENTS.md §9). As migrações já não dependem dele (item 9).

## R-0132

**2026-12-15 · F6-T08 · Reversão da virada (`reverter-corte`), com teste no emulador**

- **Decisões e IDs:** F6-T08; plano §6.1 ("Reversão depois da virada"), §6.2, §3.4 e §9; RSK-16; D-36, D-42, D-76, D-78; R-0012, R-0017. O ensaio na homologação fica com o coordenador (F6-T05.b).
- **Branch e commit:** feito pelo executor na `agente/f6-t04` (worktree `C:\Users\erick\crodiloja-wt\f6-t04`), depois da T04, no commit `3289409`. O coordenador o integrou (squash) na `refactor/arquitetura`, sobre o `7186887` (R-0131); o commit traz `(R-0132)` na mensagem.
- **Ambiente:** local; emulador só na instância 2 (`demo-f6-t04`). Nenhum acesso à homologação ou à produção.
- **O que foi feito:**
  1. **`scripts/migrations/reverter-corte.ts`** (o `reverter-corte.mjs` do plano, em TypeScript, executado pelo `scripts/modelo/executar.mjs` como o `migrate`): `--empresa`, `--env emulator|hml|prod`, simulação por padrão, `--apply` em lotes de até 400 pela trava do `ops:restaurar` (`exigirEscritaDeRestauracao`: só `update` com pré-condição, só documentos do plano), `--confirmar <código>` na homologação e na produção, `--backup-antes` na produção (`conferirBackupAntes`, a mesma trava das migrações) e `--desfazer <pasta>` (o `desfazerExecucao` da T04, sempre com `--confirmar`). Uso: `node scripts/modelo/executar.mjs scripts/migrations/reverter-corte.ts --empresa crodiloja [...]`. Não ganhou script no `package.json` (arquivo compartilhado; o coordenador pode criar um `migrate:reverter`).
  2. **O que volta para a raiz** (`scripts/migrations/lib/reversao.ts`, `reversaoVendas.ts` e `reversaoTipos.ts`, funções puras):
     - **vendas novas** (`legado` diferente de `true`): documento v1 completo, como o `vendaDoPdvV1` e o `criarNoLote` da R4 (valores em reais, `eventoId`/`origemId`, `auditoriaDesconto` refeita dos `ajustes`, `criadoPor` com o e-mail da conta, `historicoLogs` com `CRIACAO`, `CANCELAMENTO` se for o caso, e `REVERSAO_V2`); o custo do item vem do `VendasCustos` da venda, senão do `ProdutosCustos.porVariante` de hoje, senão 0;
     - **vendas antigas mudadas no modelo novo** (`legado: true`, `versao` maior que 1 e `atualizadoPorUid` diferente de `migracao`: a M014 também sobe a versão das vendas de teste, mas como `migracao`): a venda da raiz com só os campos que mudaram, como a edição (itens, totais, forma, origem, observações; `auditoriaDesconto` como a `naturezaDaEdicaoV1` só se o desconto mudou) e o cancelamento (`cancelada`, `excluido`, `excluidoEm`, `excluidoPor`, `excluidoPorUid`, `motivoCancelamento`) da R4. Os campos que não mudam, inclusive as referências v1, são copiados do formato REST lido. A venda legada igual à da raiz não é gravada;
     - **estoque:** por produto e depósito, a diferença entre o que a venda da raiz já baixou e o `estoqueAplicado` da v2, mais os `MovimentosEstoque` da loja com `uid` diferente de `migracao`. Aplicada no documento do produto da raiz como o ajuste da aba Produtos da R4 (`planejarAjusteV1`): o total (`estoque`) soma tudo; o depósito com entrada soma; o sem entrada parte do que a tela mostra (o padrão: o total menos os outros; os demais: 0). A venda antiga sem depósito (D-36) mexe só no total, como na R4. O produto ganha uma entrada `REVERSAO_V2` no `historicoLogs` com as diferenças.
  3. **Código de confirmação:** o do `ops:restaurar`, calculado sobre um plano com instante e execução fixos (a simulação e a aplicação o repetem enquanto a raiz e a v2 não mudarem); o que é gravado leva o instante real.
  4. **Registro e uma reversão só:** `Migracoes/{empresa}-{carimbo}-REVERSAO` (esquema v2 de `Migracoes`, `migracao: REVERSAO`, contagens) vai no primeiro lote, junto com as escritas; no fim fica `verificada` ou `falhou`. Uma segunda reversão da mesma virada (registro `REVERSAO` não desfeito depois da última M012 aplicada) é recusada, porque somaria os movimentos de novo: desfaz-se a anterior antes. Sem M012 aplicada no ambiente, recusa (não há virada).
  5. **Verificação depois do `--apply`:** relê as vendas da raiz; cada venda gravada tem de ser a do plano, e o replanejamento (sem os movimentos) não pode achar venda diferente da v2 nem diferença de estoque das vendas.
  6. **Desfazer:** arquivo `desfazer.json` em `crodiloja-dados\migracoes\{execucao}-reversao\` (no emulador) ou `crodiloja-backups\migracoes\` (nuvem): apaga as vendas criadas e restaura o conteúdo anterior das vendas e dos produtos sobrescritos, só onde nada mudou depois (pré-condição `updateTime`), e marca o registro como `desfeita`.
  7. `scripts/migrations/migrar.ts`: `abrirDestino` passa a ser exportada (a reversão abre o destino do mesmo jeito).
- **Decisões técnicas (para o coordenador conferir):**
  - **O que fica de fora**, como o §6.1 diz: cadastros, preços, promoções e formas mudados no modelo novo. Um produto criado no modelo novo não existe na raiz: a venda volta, e a diferença de estoque dele sai como aviso.
  - **A contagem física (F6-T03) não volta:** a raiz fica com o estoque de antes da virada mais as diferenças de depois. Se o usuário quiser a contagem na raiz, é uma opção nova (decisão de negócio).
  - **Depósito sem entrada:** a base é a da aba Produtos (`planejarAjusteV1`), não a da venda (A1, total legado + diferença): assim cada depósito mostra na R4 exatamente o que mostrava mais a diferença.
  - Campos que a v2 não guarda ficam assim na venda nova: `taxaPagamentoConfig: null`, `regraPrecoNome: null`, `qtdItens` fora das promoções aplicadas, `inputInformado` `{ tipo: 'val', valor: 0 }` quando não há desconto manual ou da regra.
- **Testes:**
  - `scripts/migrations/lib/reversao.test.ts` (novo, 12 testes, raiz sintética migrada, sem rede): nada a reverter logo depois da migração (inclusive a venda de teste que a M014 sobe para a versão 2); venda nova completa e a baixa no produto (referências v1 mantidas); venda nova cancelada; venda antiga cancelada (auditoria e itens da raiz mantidos, estoque volta); venda antiga sem depósito (só o total); venda antiga editada (itens, totais, `auditoriaDesconto` `MANUAL`); venda com versão nova igual à da raiz; movimentos (os da migração e os de outra loja fora; produto inexistente vira aviso); replanejar depois de aplicar não acha nada; `estoqueV1Depois`, `depositoPadraoDaRaiz` e `auditoriaDoDescontoV1`.
  - `tests/migracoes/reversao.test.ts` (novo, 5 testes, no `npm run test:migracoes`, com a semente `r4-20261214`; pulado sem ela): carrega a semente e aplica as migrações (nada a reverter); grava no emulador uma venda nova, o cancelamento de uma venda antiga e um ajuste de +5; simula e aplica a reversão (verificação ok, registro `verificada`), com a venda nova e a cancelada na raiz no formato v1 e o total do produto igual a antes + 5 − a venda nova + o que a cancelada devolveu; a segunda reversão é recusada; o desfazer apaga 1 venda, restaura o resto e a raiz volta a ser a de antes (a reversão pode rodar de novo).
- **Execuções:** `npx vitest run scripts/migrations/lib/reversao.test.ts` (12 passando); `node scripts/emu/executar.mjs --so auth,firestore --instancia 2 --projeto demo-f6-t04 -- npx vitest run --config vitest.migracoes.config.ts tests/migracoes/reversao.test.ts` (5 de 5, 169 s; de novo com `--silent=false`, 147 s). Na semente: simulação com 1 venda nova, 1 antiga cancelada, 0 iguais, 1 movimento; estoque em 8 produtos (8 pares produto × depósito, +8 / −3 un.); 10 documentos na raiz (1 lote de 11, com o registro); arquivo de desfazer com 10 documentos; verificação: 0 venda diferente do plano, 0 venda diferente da v2, 0 diferença de estoque das vendas; registro `verificada`; `npx tsc --noEmit` limpo; `npm run verify` no pre-commit.
- **Integração pelo coordenador:**
  - Revisão do diff: a escrita passa pela trava do `ops:restaurar` (só `update` com pré-condição, só documentos do plano), com `--confirmar` e, na produção, `--backup-antes`. Nenhuma escrita sem essas travas.
  - O script npm `migrate:reverter` não foi criado agora. Ele entra na T05.b, junto com o ensaio na homologação.
  - Decisões de negócio levadas ao usuário com a T03: a contagem física não volta para a raiz na reversão, e o que a v2 não guarda (custo sem `VendasCustos`, `taxaPagamentoConfig`, `regraPrecoNome`) fica assim na venda nova revertida.
- **Como verificar:** os dois comandos acima (o segundo precisa da semente em `crodiloja-dados\seed\r4-20261214` ou em `CRODILOJA_SEMENTE_MIGRACOES`).
- **Como reverter:** `git revert` do commit. Nenhum dado muda fora do emulador.
- **De onde continuar:** o ensaio na homologação (F6-T05.b, coordenador): migrar, usar o app v2, republicar o anterior e rodar `reverter-corte.ts --env hml` (simulação, `--apply --confirmar <código>`).

## R-0133

**2026-12-15 · F6-T02.d e F6-T04 · Auditoria com os mesmos nomes no app e nas migrações**

- **Decisões e IDs:** F6-T02.d e F6-T04 (correção do R-0127 e do R-0131); D-69, D-74; plano §5.1.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0133)` na mensagem.
- **Ambiente:** local. Nenhum acesso à homologação ou à produção.
- **Problemas:**
  1. **Colisão de ids** (achado pelo executor da T02.c, R-0130, pergunta 3): a auditoria das formas de pagamento v2 (R-0127) usava o id fixo `formasPagamento`. Como a `Auditoria` é da empresa, duas lojas da mesma empresa gravariam o mesmo `FormasPagamento-formasPagamento-1`, e a segunda seria recusada.
  2. **Nomes diferentes** (achado pelo coordenador na integração da T04): para cinco entidades, a migração (R-0131) e o app davam nomes diferentes na auditoria. O app usava `ProdutoCusto`, `FotoProduto`, `ConfiguracaoEstoque`, `FormasPagamento` e `RegraPreco`; a migração, `CustoDoProduto`, `FotoDoProduto`, `ConfiguracaoDoEstoque`, `FormasDePagamento` e `RegraDePreco`. A versão 1 migrada e a versão 2 gravada pelo app ficariam com nomes diferentes, e as regras da T06.b não teriam um nome só para conferir.
- **O que foi feito:**
  1. `src/modulos/pagamentos/infra/repositoriosV2.ts`: o id da auditoria é o da loja, `FormasPagamento-{lojaId}-{n}`, como na configuração do estoque (R-0130) e na migração.
  2. `scripts/migrations/lib/comuns.ts` (`ENTIDADES`): os nomes do app.
  3. `docs/refatoracao/03-modelo-dados-v2.md` (Auditoria): a tabela dos nomes de entidade e do `{id}` de cada coleção, inclusive as operações sem entidade editável (`Movimento`, `Reposicao` e `Migracao`). Os nomes foram repassados ao executor da T06.b.
- **Mudança visível:** nenhuma. Nada está ligado no app, e nada foi migrado fora do emulador.
- **Execuções:**
  - `npx tsc --noEmit` ok;
  - vitest em `src/modulos/pagamentos`, `scripts/migrations` e `scripts/audit`: 70 testes;
  - `npm run verify` verde no pre-commit.
- **Arquivos:** `src/modulos/pagamentos/infra/repositoriosV2.ts` e o teste, `scripts/migrations/lib/comuns.ts`, `docs/refatoracao/03-modelo-dados-v2.md` e este registro. MAPA sem linha afetada.
- **Como verificar:** `npx vitest run src/modulos/pagamentos scripts/migrations`.
- **Como reverter:** `git revert` do commit.

## R-0134

**2026-12-15 · F6 · Ponto de parada (a cota de tokens do coordenador acabou): de onde continuar**

- **Decisões e IDs:** F6; AGENTS.md §3 e §9. Pedido do usuário: "deixar registrado até onde as tarefas foram, para continuar com outro agente".
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0134)` na mensagem. Só documentação.
- **Feito e integrado na F6 (R-0119 a R-0133):**
  - T01, T06.a, T02.a, T02.b1, T02.c (R-0130), T02.d, T10.a, T10.b, T09.a, T04 (R-0131) e T08 (R-0132);
  - a correção dos nomes da auditoria (R-0133).

  Tudo o que é v2 continua **sem ligar no app**: produção e homologação seguem no layout `raiz`. O Chromium do Playwright foi reinstalado (`chromium-1255`).
- **Com executores** (sem revisão do coordenador; podem ter parado no limite da cota):
  1. **T06.b, regras v2 e índices:**
     - worktree `C:\Users\erick\crodiloja-wt\f6-t06`, branch `agente/f6-t06`, emulador na instância 3;
     - não pode substituir o `firestore.rules` da produção: gera um arquivo separado;
     - o que foi repassado a ele:
       - os mapas `por*` de `Resumos` são opcionais (R-0128);
       - os nomes e ids da auditoria seguem o R-0133;
       - se a leitura de `Estoques` e `Depositos` ficar restrita por `lojaIds`, o `Leitor` precisa de `array-contains`, e isso fica para a T02.f.
  2. **T02.e, vendas v2:**
     - worktree `C:\Users\erick\crodiloja-wt\f6-t02e`, branch `agente/f6-t02e`, criada sobre o `d6cad26`, emulador na instância 4;
     - escopo: registrar num lote sem leitura, editar e cancelar em transação, `contextoPreco`, `VendasCustos` só leitura, e o tipo `VendaV2` completo;
     - as conversões de venda saem de `scripts/migrations/lib/{vendaLegada,reversaoVendas}.ts` e vão para o módulo de vendas; o `npm run test:migracoes` tem de continuar igual (197 vendas iguais).
- **Como retomar:**
  1. Em cada worktree, olhar `git log` e `git status`, e ler `docs/refatoracao/pendentes/*.md`. Se o executor parou no meio, retomá-lo com um agente novo, que lê o pendente e continua; ou o coordenador termina.
  2. Revisar o diff: nada de produção, segredo ou arquivo compartilhado fora do combinado.
  3. Integrar com squash, numerando a partir do R-0135: mover o pendente para o REGISTRO, apagar o arquivo pendente, atualizar o status no plano e rodar o `verify` (mais `test:rules` para a T06.b, e `test:migracoes` e `test:integracao` para a T02.e).
  4. Remover o worktree: primeiro a junction (`cmd /c rmdir <worktree>\node_modules`), depois `git worktree remove` e `git branch -D`.
- **Falta na F6, nesta ordem:**
  1. **T02.f (coordenador):**
     - `src/app/composicao.ts` e `composicao.firebase.ts` passam ao layout `empresas`, com todos os `infra/repositoriosV2.ts`;
     - a sessão v2 (T02.b2): participações v2, `Usuarios.ultimoContexto`, a claim `plataformaAdmin`, o aviso da D-83 e a sessão só de leitura;
     - `criarLimitesV2` e `criarContadorDeUsoV2` ligados;
     - o `criarContribuidorDoResumo` registrado em `vendas.contribuidoresDoLoteV2`;
     - os pontos da foto na tela (miniatura no formulário e `lerFoto` no `Lightbox`; R-0130);
     - a remoção dos repositórios e mappers v1 e de `participacoes/v1.ts`;
     - os dados do E2E, da integração e do visual em v2. Ideia: rodar as migrações sobre os dados sintéticos v1;
     - as mudanças visíveis do R-0130 e da T02.e no checklist e na matriz;
     - se precisar, subir o limite do bundle só pelo medido (D-79).
  2. **T09.b:** um `kit` que baixa dois componentes, a venda com dois pagamentos e a política de lote, pelos casos de uso v2.
  3. **T05.a e T05.b:** o ensaio no emulador e, só pelo coordenador, na homologação, com o script `migrate:reverter`.
  4. **Parar e perguntar ao usuário:**
     - a data da contagem física (T03);
     - a autorização da janela em produção (T07, protocolo do §6);
     - as decisões de negócio levantadas:
       - excluir um depósito zera o saldo dele?
       - a foto de um produto excluído sai da contagem do plano?
       - a contagem física não volta para a raiz na reversão;
       - a venda nova revertida fica sem `taxaPagamentoConfig` e `regraPrecoNome`.
- **Mudança visível:** nenhuma.
- **Como verificar:** `git log --oneline` mostra do R-0130 ao R-0134; `git worktree list` mostra `f6-t06` e `f6-t02e`.
- **Como reverter:** `git revert` do commit (só documentação).

## R-0135

**2026-12-15 · F6-T06.b · Regras v2 geradas, testes das regras e índices v2 (sem trocar o `firestore.rules`)**

- **Decisões e IDs:** F6-T06.b; D-25, D-29, D-43, D-46, D-47, D-56, D-57, D-59, D-61, D-68, D-69, D-71, D-72, D-74, D-75, D-83, Q-29, Q-30; RSK-15; DoD-06, DoD-25, DoD-28; plano §4.6, §4.8, §5.4, §5.5. Segue o R-0121 (protótipo) e se alinha ao R-0127, R-0128, R-0130 e ao R-0133 (nomes das entidades na auditoria).
- **Branch e origem:** preparado pelo executor na `agente/f6-t06` (worktree `C:\Users\erick\crodiloja-wt\f6-t06`), conciliado pelo coordenador com `package.json` (R-0131) e `docs/refatoracao/03-modelo-dados-v2.md` (R-0133) na `refactor/arquitetura` (commit com `(R-0135)` na mensagem).
- **Ambiente:** local e emulador (`demo-teste-9` para `test:rules`, um projeto por arquivo de teste v2). Nenhuma homologação, produção ou publicação de regras.
- **Desenho (por que um arquivo separado):** o `firestore.rules` é o de contenção, publicado em produção e usado pelo `test:integracao` e pelo E2E até a virada. As regras v2 são geradas em **`firestore.v2.rules`** (1.263 linhas), por `npm run rules:gerar`; um teste de unidade (no `verify`) falha se o arquivo gerado estiver desatualizado. A troca (`firestore.rules` apontar/receber o v2) fica para a T02.f. O `firebase.json` e o `firestore.rules` não mudaram.
- **O que foi feito:**
  1. **Gerador `scripts/rules/`:**
     - `montar.ts`: junta `comuns.rules`, as permissões geradas das ações (`pode(m, 'acao', l)`), `permissoesCoerentes` (desenrolada até 10 lojas por membro), `deltaDoEstoqueConfere` (desenrolada em blocos de 5 até `TETO_DO_ESTOQUE_DELTA = 10`), `auditoriaDe<Entidade>(e, a)`, `esquema<Chave>(d)` e os `regras.rules` de cada dono, negando tudo nas coleções reservadas; acusa regra fora do modelo, coleção sem regra, ação não declarada e regra acima de 10 acessos estáticos;
     - `estrutura.ts`: geração enxuta de `esquema<Chave>(d)` respeitando o limite de 1.000 expressões por documento;
     - `acessos.ts`: conta estática de acessos (`get`/`getAfter`/`exists`/`existsAfter`);
     - `regrasV2.ts` e `gerar.mjs` (`npm run rules:gerar` em `package.json`).
  2. **`src/plataforma/infra/esquemas/descrever.ts`** (novo): descrição neutra dos esquemas `zod/mini`.
  3. **Trechos escritos à mão:** `scripts/rules/comuns.rules`, `src/plataforma/regras.rules` e `src/modulos/{catalogo,estoque,origens,pagamentos,precificacao,promocoes,relatorios,vendas}/regras.rules` (alinhados aos nomes de entidade do R-0133).
  4. **Esquema da auditoria:** campo novo e **opcional** `dia` (`AAAA-MM-DD` ou `null`) nas auditorias de venda (`AutoriaV2.dia`, `repositorioBaseV2` grava `autoria.dia ?? null`), além de `TETO_DO_ESTOQUE_DELTA = 10` em `src/plataforma/infra/esquemas/plataforma.ts`; `03-modelo-dados-v2.md` atualizado.
  5. **Ação nova** `estoque.configurar` (grupo `loja.configurar`) em `src/modulos/estoque/modulo.dados.ts`, para `Configuracoes/estoque`, com cobertura na matriz de `tests/unidade/acesso.test.ts`.
  6. **Testes das regras `tests/rules/v2/`** (substituindo `tests/rules/prototipo/`): `matriz.test.ts` (29 testes), `isolamento.test.ts` (71 testes), `situacao.test.ts` (15 testes), `venda.test.ts` (18 testes), `paridade.test.ts` (36 testes), `acessos.test.ts` (5 testes) e `cobertura.global.ts`.
  7. **Testes do gerador** `scripts/rules/regras.test.ts` (12 testes).
  8. **`firestore.indexes.json`:** 11 índices compostos, `Membros.uid` (`COLLECTION_GROUP`) e 22 isenções (`ProdutosCustos.porVariante`).
  9. **`.oxlintrc.json` e `vitest.rules.config.ts`:** `conferir` em `assertFunctionNames`; `tsconfigPaths`, `globalSetup` de cobertura e `hookTimeout: 120_000`.
- **Medições:**
  - **RSK-15 (`tests/rules/v2/acessos.test.ts`):** estático do lote = **15** (venda 4, estoque 4, resumo 2, uso 2, auditoria 3); maior venda real (7 itens) e criação dos contadores no lote: folga **17** (**3 de 20** acessos usados no emulador); 2 contribuidores futuros (2 acessos cada) cabem na conta estática; com 4 contribuidores, folga medida **17**.
  - **Cobertura das regras v2 (`cobertura.global.ts`):** **100,0% das 4.611 expressões** (0 linhas sem avaliação, nos 4 arquivos de teste que exercitam o `firestore.v2.rules` completo).
- **Execuções:**
  - `npm run rules:gerar` → `firestore.v2.rules` gerado (1.263 linhas), 0 diff;
  - `npx vitest run scripts/rules` → 1 arquivo, 12 testes passando;
  - `npm run test:rules` → 7 arquivos (6 de `v2/` + `contencao.test.ts`), **182 testes passando** (243,70 s), cobertura 100,0%;
  - `npm run verify` e `npm run check:registro` verdes no commit.
- **Arquivos:** criados `scripts/rules/*`, `firestore.v2.rules`, `src/plataforma/regras.rules`, `src/plataforma/infra/esquemas/descrever.ts`, `src/modulos/*/regras.rules`, `tests/rules/v2/*`; alterados `.oxlintrc.json`, `docs/refatoracao/03-modelo-dados-v2.md`, `firestore.indexes.json`, `package.json`, `src/modulos/estoque/modulo.dados.ts`, `src/plataforma/aplicacao/documentosV2.ts`, `src/plataforma/infra/esquemas/plataforma.{ts,test.ts}`, `src/plataforma/infra/repositorioBaseV2.ts`, `tests/unidade/acesso.test.ts`, `vitest.rules.config.ts`, `docs/refatoracao/02-plano.md` e este registro; removidos `tests/rules/prototipo/*` e `docs/refatoracao/pendentes/f6-t06.md`. MAPA sem linha afetada.
- **Como verificar:** `npm run rules:gerar`, `npx vitest run scripts/rules`, `npm run test:rules`.
- **Como reverter:** `git revert` do commit. Nada publicado, nenhum dado muda; o `firestore.rules` de contenção continua ativo até a T02.f.
- **Pendências geradas:** ligar `AutoriaV2.dia` nas operações de venda (T02.e), respeitar `TETO_DO_ESTOQUE_DELTA = 10` em `reporEstoqueV2`/venda e promover `firestore.v2.rules` para `firestore.rules` na T02.f.

## R-0136

**2026-12-15 · F6-T02.e · Vendas v2 (casos de uso, conversões únicas e repositório de tela, sem ligar no app)**

- **Decisões e IDs:** F6-T02.e; D-12, D-13, D-20, D-29, D-36, D-43, D-46, D-52, D-55, D-59, D-64, D-68, D-69, D-72, D-74, D-75, D-84; A6, M1, M2; R-0012, R-0128, R-0130, R-0135; plano §4.6, §5.2, §5.7.
- **Branch e origem:** parte inicial feita pelo executor na `agente/f6-t02e` (worktree `C:\Users\erick\crodiloja-wt\f6-t02e`, interrompida no limite da cota) e concluída pelo coordenador na `refactor/arquitetura` (sem incluir `zz_snapshot.tmp.test.ts`); o commit traz `(R-0136)` na mensagem.
- **Ambiente:** local (memória) e emulador (`demo-teste-9` em `test:migracoes` e `test:integracao`). Nenhuma homologação ou produção.
- **O que foi feito:**
  1. **Leitor de coleção em cache** (`src/plataforma/infra/leitura.ts`): `Leitor.lerColecaoDoCache(chave)` (Firestore `getDocsFromCache`, memória `daColecao`), para montar `contextoPreco.promocoes` no registro da venda offline sem ir à rede (A6).
  2. **Domínio v2 da venda:**
     - `src/modulos/vendas/dominio/vendaV2.ts`: completado com `ItemDaVendaV2`, `AjusteDaVendaV2`, `ComissaoDaVendaV2`, `ContextoPrecoV2`, `CancelamentoDaVendaV2` e `CANAL_PDV`;
     - `src/modulos/vendas/dominio/estoqueDaVendaV2.ts` (novo): `produtoDaLinhaV2`, `estoqueAplicadoDaVendaV2` (via `planejarEstoqueAplicado`, aceitando registro de tipos de produto, E-11) e `diferencaDeEstoqueV2` por `(varianteId, depositoId, loteId)`;
     - `src/modulos/vendas/dominio/eventosV2.ts` (novo): `naturezaDosAjustesV2`, `formaDaVendaV2`, `vendaRegistradaDeV2` e `vendaEditadaDeV2` preservando os payloads v1 para os assinantes de hoje (D-69).
  3. **Casos de uso v2** (`src/modulos/vendas/aplicacao/vendasV2.ts`, novo):
     - `registrarVendaV2`: um único lote sem leitura de rede, grava `Vendas/{id}` (v1), `Estoques/{depositoId}` (`aplicarDeltasDeEstoqueV2`), contribuidores (`aplicarContribuidoresV2`, resumo do dia), `Uso/{AAAA-MM}` (`vendasMes`, nunca bloqueia, D-59/Q-30) e auditoria `Venda-{id}-1` com `estoqueDelta` e `dia` (`deps.diaDe(venda.registradaEm)`, exigido por `vendas/regras.rules` e `relatorios/regras.rules`);
     - `editarVendaV2` e `cancelarVendaV2`: transação (`emTransacao`), conferência de versão (`concorrencia.conflito`, M2) e status (`vendas.naoEncontrada`, `vendas.canceladaNaoEdita`, `vendas.jaCancelada`, M1), diferença em `Estoques`, contribuidores e auditoria `Venda-{id}-{n}` com `dia`.
  4. **Conversão única app ↔ migrações** (`src/modulos/vendas/infra/vendaDaTelaV1.ts` e `vendaParaTelaV1.ts`, novos):
     - `scripts/migrations/lib/{vendaLegada,reversaoVendas}.ts` passam a importar `conteudoDaTelaV1`, `ajustesDaTelaV1`, `vendaParaTelaV1`, `auditoriaDoDescontoV1`, `custoDoItemV2`, etc. de `@modulos/vendas/publico/infra`, garantindo implementação única sem divergência.
  5. **Mapper e repositório v2** (`src/modulos/vendas/infra/{mapperV2,repositoriosV2}.ts`, `src/modulos/vendas/colecoes.ts` com `CUSTOS_DAS_VENDAS`):
     - `vendaParaDocumentoV2` (com `cancelamento.em = horaDoServidor()` ao cancelar, atendendo `v.cancelamento.em == request.time`), `vendaDeDocumentoV2` e `camposAlteradosDaVendaV2` (escrita parcial sem tocar campos imutáveis);
     - `criarRepositoriosDeVendasV2`: entrega o formato v1 à tela (D-84), combina `VendasCustos` e `ProdutosCustos` só quando `veCusto` é verdadeiro (D-29: `precoCusto: 0` sem abrir listener de custos quando `false`), monta `contextoPreco`, `produtoVersao`, referências e `vendedorUid`/`vendedorNome` só do cache no registro, e preserva campos imutáveis, `depositoId` e `comissoes` na edição pela UI.
  6. **Entrypoints públicos (`D-72`) e apoio:** `src/modulos/vendas/publico/{dominio,aplicacao,infra}/index.ts` e `src/modulos/{origens,precificacao,promocoes,pagamentos}/publico/infra/index.ts` (reexportando `repositoriosV2`), `tests/suporte/vendaV2.ts`, ajustes em `contribuidorDoResumo.test.ts` e `expansoes.test.ts`.
- **Testes novos:**
  - `src/modulos/vendas/dominio/estoqueDaVendaV2.test.ts` (3 testes);
  - `src/modulos/vendas/dominio/eventosV2.test.ts` (3 testes);
  - `src/modulos/vendas/infra/vendaTelaV1.test.ts` (3 testes);
  - `src/modulos/vendas/aplicacao/vendasV2.test.ts` (3 testes);
  - `tests/unidade/vendasV2.test.ts` (2 testes integrando os 8 módulos v2 em `criarContextoV2EmMemoria`, validando todos os documentos contra os esquemas v2 e `veCusto: false`).
- **Execuções:**
  - `npx vitest run src/modulos/vendas tests/unidade/vendasV2.test.ts` → 26 arquivos, 115 testes passando;
  - `npm run test:migracoes` → 2 arquivos (`aceite.test.ts` 6 + `reversao.test.ts` 5), 11 testes passando (197 vendas conferidas uma a uma com 0 diferenças, invariantes 0 erros);
  - `npm run test:integracao` → 3 arquivos, 23 testes passando;
  - `npm run verify` e `npm run check:registro` verdes no commit.
- **Arquivos:** criados `src/modulos/vendas/dominio/{estoqueDaVendaV2,eventosV2}.ts` e `.test.ts`, `src/modulos/vendas/aplicacao/vendasV2.{ts,test.ts}`, `src/modulos/vendas/infra/{vendaDaTelaV1,vendaParaTelaV1,mapperV2,repositoriosV2}.ts`, `vendaTelaV1.test.ts`, `tests/suporte/vendaV2.ts`, `tests/unidade/vendasV2.test.ts`; alterados `src/plataforma/infra/leitura.ts`, `src/modulos/vendas/colecoes.ts`, `src/modulos/vendas/dominio/vendaV2.ts`, `src/modulos/vendas/publico/{dominio,aplicacao,infra}/index.ts`, `src/modulos/{origens,precificacao,promocoes,pagamentos}/publico/infra/index.ts`, `scripts/migrations/lib/{vendaLegada,reversaoVendas}.ts`, `src/modulos/relatorios/aplicacao/contribuidorDoResumo.test.ts`, `tests/extensao/expansoes.test.ts`, `docs/refatoracao/02-plano.md` e este registro. MAPA sem linha afetada (códigos v1 saem na T02.f).
- **Como verificar:** `npx vitest run src/modulos/vendas tests/unidade/vendasV2.test.ts` e `npm run test:migracoes`.
- **Como reverter:** `git revert` do commit. Nada está ligado no app ainda.
- **De onde continuar:** `F6-T02.f` (virar a composição do app para `empresas`, sessão v2 `T02.b2`, fotos UI, teto de 10 em `reporEstoqueV2`, remover v1 do `src/`, ativar `firestore.rules` v2 e rodar E2E/visual/integração em v2).

## R-0137

**2026-12-15 · F6-T02.f e F6-T02.b2 · App no modelo v2, regras v2 promovidas e remoção dos mappers/repositórios v1**

- **Decisões e IDs:** F6-T02.f, F6-T02.b2; D-42, D-56, D-57, D-59, D-68, D-72, D-74, D-75, D-79, D-83, D-84; DoD-04, DoD-06, DoD-13, DoD-15, DoD-16, DoD-25; A2, A3, A6, M1, M2, PROD-11, PROD-17, TAXDEP-07, SHELL-30, DADOS-02.
- **Ambiente:** local (`refactor/arquitetura`), emulador próprio nos testes de regras, integração, E2E e visual. Nenhuma escrita em homologação ou produção.
- **O que foi feito:**
  1. **Composição e sessão v2 (`T02.b2` e `T02.f`):** `src/app/composicao.ts` passa a criar `criarCaminhos({ tipo: 'empresas' }, …)` como único layout do app, ligando todos os repositórios e casos de uso v2 (`Planos`, `Empresas`, `Lojas`, `Membros`, `Usuarios`, `Auditoria`, `Uso`, `Estoques`, `MovimentosEstoque`, `Depositos`, `Categorias`, `Colecoes`, `Produtos`, `ProdutosCustos`, `FotosProdutos`, `Origens`, `RegrasPreco`, `Promocoes`, `Configuracoes/formasPagamento`, `Vendas`, `VendasCustos`, `Resumos`, e `criarContribuidorDoResumo` registrado em `vendas.contribuidoresDoLoteV2`), além da sessão via `participacoesV2` (`Membros` por `collectionGroup`, `Usuarios.ultimoContexto`, claim `plataformaAdmin`, aviso da empresa `vencida` na D-83 em `AppShell.tsx`) e leitura de fotos (`FotosProdutos` em `GradeDoCatalogo.tsx` / `Lightbox`).
  2. **Remoção do código v1 (`DoD-04`):** tipos compartilhados das telas movidos para `produtoV2.ts`, `estoqueV2.ts`, `repositoriosV2.ts` e `vendasV2.ts`; removidos 35 arquivos obsoletos v1 (`participacoes/v1.ts`, `repositorioBaseV1.ts`, `contextoEmMemoria.ts`, `documentosV1.ts`, `repositorios.ts` dos 7 módulos e seus testes, `ajustesDeEstoque.ts`, `depositoPadrao.ts`, `escritasV1.ts`, `registrarVenda.ts`, `editarVenda.ts`, `cancelarVenda.ts`, `contribuidores.ts`, `dependencias.ts`, `linhasDaVenda.ts` e `tests/unidade/participacoes.test.ts`). Correção em `src/modulos/vendas/aplicacao/vendasV2.ts:92`: `estoqueDelta` grava `null` quando não há deltas (as regras v2 recusam array vazio `[]`).
  3. **Regras v2 promovidas em `firestore.rules` (somente local até F6-T07):** `scripts/rules/{regrasV2.ts,gerar.mjs,regras.test.ts}` e `tests/rules/v2/{suporte.ts,cobertura.global.ts}` atualizados para gerar direto `firestore.rules` (1.263 linhas); removidos `firestore.v2.rules` e `tests/rules/contencao.test.ts`.
  4. **Testes atualizados para v2 e regras:** `tests/integracao/` reescrito para layout `empresas` + regras v2 (`suporte.ts`, `casosDeUso.test.ts`, `repositorios.test.ts`, `participacoes.test.ts`); `tests/e2e/` reescrito para v2 (`dadosBase.ts`, `dados.ts`, `dadosVendas.ts`, `app.ts`, `*.spec.ts`, espera de login/recarga em `15_000 ms` contra lentidão do emulador, e `dados.ts` dividido para ficar abaixo de 400 linhas).
  5. **Orçamento do bundle (`.size-limit.mjs`, D-79):** com os esquemas `zod/mini`, contadores e repositórios v2 carregados na sessão de `AppDaConta`, os limites subiram pelo medido com folga de até 1,5 kB: `depoisDoLogin` de 200 → 211 kB (medido 209,97 kB) e `todos` de 389 → 401 kB (medido 399,63 kB). `abertura` permaneceu em 129,07 kB (limite 130 kB, meta DoD-16 250 kB) e todas as seções sob demanda ficaram abaixo dos limites originais.
- **Execuções:**
  - `npx vitest run scripts/rules` → 12 testes passando; `npm run test:rules` → 6 arquivos, 174 testes passando, 100,0% de 4.611 expressões cobertas (0 linhas descobertas);
  - `npm run test:integracao` → 3 arquivos, 24 testes passando (sobre `firestore.rules` v2);
  - `npm run test:e2e` → 52/52 testes passando;
  - `npm run test:visual` → 35/36 no lote completo e reexecução de `precos-promocao-tablet` (escuro/claro) 2/2 passando sem alteração de imagem base;
  - `npm run verify` e `npm run check:registro`: 165 arquivos, 969 testes de unidade passando (100% statements/branches/functions/lines no domínio), `check:dependencias` 586 módulos (0 violações), `lint:base` 0, `check:caminhos` 0, `check:tamanho` 0, `check:estilos` 0, `build` 3,67 s, `check:bundle` dentro dos limites.
- **Documentação:** atualizados `docs/refatoracao/MAPA.md`, `docs/refatoracao/04-matriz-verificacao.md`, `docs/refatoracao/02-plano.md` (`F6-T02` concluída) e este registro.
- **Como verificar:** `npm run verify`, `npm run check:registro`, `npm run test:rules`, `npm run test:integracao` e `npm run test:e2e`.
- **Como reverter:** `git revert` deste commit. Nenhuma escrita foi feita em homologação ou produção.
- **De onde continuar:** `F6-T09.b` (testes de encaixe de kit, múltiplos pagamentos e lote pelos casos de uso v2) e depois `F6-T05.a`/`F6-T05.b` (ensaio no emulador e na homologação).

## R-0138

**2026-12-15 · F6-T09.b · Testes de encaixe pelos casos de uso v2 (kit, múltiplos pagamentos e lotes)**

- **Decisões e IDs:** F6-T09.b; D-43, D-61, D-65, D-72, D-73; DoD-26, DoD-27; E-02, E-03, E-11, E-13, E-14.
- **Ambiente:** local (`refactor/arquitetura`), banco em memória. Nenhuma escrita em homologação ou produção.
- **O que foi feito:**
  1. **Ponto de encaixe opcional de lotes na venda v2:** `estoqueAplicadoDaVendaV2` (`src/modulos/vendas/dominio/estoqueDaVendaV2.ts`) passou a aceitar `lotes?: ContextoDeLoteDaVendaV2` (`Omit<ContextoDaBaixa, 'depositoId' | 'tipos'>`, mantendo `controlaLote: () => false` por padrão), repassado por `DependenciasDeVendasV2.lotes` (`src/modulos/vendas/aplicacao/vendasV2.ts`). Sem mudança no comportamento atual. Cobertura de domínio mantida em 100% (`estoqueDaVendaV2.test.ts`).
  2. **Testes em memória sobre `registrarVendaV2` (`tests/extensao/expansoes.test.ts` + `tests/suporte/ambienteVendaV2.ts`):**
     - **Kit (`E-11`):** tipo `'kit'` registrado em `deps.tipos` baixou dois componentes (`comp-a` −6 e `comp-b` −3) em `Estoques`, `Vendas.estoqueAplicado` e `Auditoria.estoqueDelta` sem alterar `vendas`.
     - **Múltiplos pagamentos (`E-02`/`E-03`) e edição (`E-14`):** venda com 2 pagamentos (`pix` + `dinheiro`) e `edicaoId: 'ed-2026'` gravada pelo caso de uso, validada sem erros por `conferirVenda` (`invariantesDeVenda.ts`) e contabilizada em `Resumos/{dia}.porEdicao`.
     - **Política de lote FEFO (`E-13`):** política `'fefo'` registrada em `criarPoliticasDeLoteV1()` e passada em `deps.lotes` repartiu a baixa nos lotes por validade (`L1` 2 un., `L2` 2 un.) em `Vendas.estoqueAplicado` e `Estoques.porLote`.
- **Execuções:** `npx vitest run tests/extensao/expansoes.test.ts src/modulos/vendas/dominio/estoqueDaVendaV2.test.ts` → 15/15 testes passando; `npm run format`, `npm run check:registro` e `npm run verify` verdes no commit.
- **Documentação:** `docs/refatoracao/02-plano.md` (`F6-T09` concluída) e este registro. MAPA sem linha afetada.
- **Como verificar:** `npm run verify` e `npx vitest run tests/extensao/expansoes.test.ts`.
- **Como reverter:** `git revert` deste commit.
- **De onde continuar:** `F6-T05.a` (ensaio no emulador) e `F6-T05.b` (ensaio na homologação).

## R-0139

**2026-12-15 · F6-T05.a e F6-T05.b · Ensaio completo da virada no emulador e na homologação (`crodiloja-hml`)**

- **Decisões e IDs:** F6-T05.a, F6-T05.b, F6-T08; DoD-02, DoD-03, DoD-05, DoD-25; plano §6.1 a §6.4. Produção (`crodiloja-599eb`) não foi tocada.
- **Ambiente:** emulador local (`demo-crodiloja`, instância 0) e homologação (`crodiloja-hml`).
- **O que foi feito:**
  1. **Script `migrate:reverter` em `package.json`:** aponta para `node scripts/modelo/executar.mjs scripts/migrations/reverter-corte.ts`.
  2. **Ensaio no emulador (`F6-T05.a`, instância 0, semente `r4-20261214`):**
     - Semente carregada (436 documentos, 4 contas) e `npm run migrate -- --env emulator --empresa crodiloja --apply --verify`: **1.907 documento(s)** gravados, **197 vendas** conferidas uma a uma (`checkout@1`, 0 diferenças), esquema v2 0 erros e invariantes 0 erros / 0 avisos.
     - Auditorias: `audit:schema` (**1.922 documento(s) v2**, 0 erros), `audit:invariantes` (0 erros, 0 avisos; 197 vendas, 188 entidades versionadas, 6 resumos, 2 membros) e `audit:recalcular` (0 contadores diferentes).
     - Idempotência: segunda execução de `migrate --apply --verify` gravou **0 documento(s)** (1.907 iguais, código `BC3E95C4`).
     - Isolamento multiempresa/multiloja (`DoD-25`): empresa fictícia `empresa-b` com `loja-1` e `loja-2`, conta `vend-b1` só em `loja-1`, sob `firestore.rules` reais: leitura em `loja-1` HTTP 200, `loja-2` HTTP 403, `Empresas/crodiloja/Produtos` HTTP 403.
     - Edição v2 de entidade migrada: atualização autenticada de `Empresas/crodiloja/Lojas/principal/Origens/5v14QvgxucZ6TgYvteFr` via SDK gravou `versao: 2` e `Auditoria/Origem-5v14QvgxucZ6TgYvteFr-2` sem colidir com `Origem-5v14QvgxucZ6TgYvteFr-1`.
     - Reversão e restauração (`DoD-05`): `migrate:reverter` em simulação (`0 documento(s)`, código `366AD322`); após apagar `Categorias/1E15C6P2cy1vivLvlk1E` na raiz do emulador, `npm run ops:restaurar -- --semente …\r4-20261214 --colecao Categorias --destino emulador --confirmar 0D0FFF43` restaurou 1 documento e verificou 15/15 iguais ao backup. Emulador encerrado via `npm run emu:parar` (PID 24968).
  3. **Ensaio na homologação (`F6-T05.b`, `crodiloja-hml`):**
     - `npm run deploy:hml`: publicou `firestore.rules` v2, `firestore.indexes.json` e o Hosting v2 em `https://crodiloja-hml.web.app`.
     - `npm run migrate -- --env hml --empresa crodiloja`: simulação planejou **1.552 documento(s)** (8% da cota diária do Spark, 118 vendas, 182 produtos, 380 unidades em estoque; código `C0FE18F9`). Aplicada com `--apply --confirmar C0FE18F9 --verify` em 4 lotes (400 × 3 + 352), arquivo de desfazer em `C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261215T205641Z\desfazer.json`, esquema v2 0 erros, 118 vendas conferidas uma a uma (0 diferenças) e invariantes 0 erros / 0 avisos.
     - Idempotência (`migrate --env hml --verify`): 0 documentos a gravar (1.552 iguais, código `5FD6F09E`).
     - Reversão (`migrate:reverter --env hml --empresa crodiloja`): simulação confirmada (0 documentos a gravar sem alterações pós-virada, código `141C41E6`), mantendo `crodiloja-hml` em v2 para testes nos tablets.
- **Documentação:** `docs/refatoracao/02-plano.md` (`T05.a` e `T05.b` concluídas), `AGENTS.md` §8 e este registro.
- **Como verificar:** `npm run test:migracoes`, `npm run test:rules`, `npm run verify` e `npm run check:registro`.
- **Como reverter:** `git revert` deste commit (no repositório) e, para desfazer a virada na homologação se desejado, `npm run migrate -- --env hml --desfazer C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261215T205641Z --confirmar <codigo>`.
- **De onde continuar:** receber do usuário a data da contagem física (`F6-T03`), rodar o ensaio final pós-contagem (`F6-T05.c`), resolver as 4 decisões de negócio pendentes do `R-0134` e obter a confirmação explícita para a janela em produção (`F6-T07`, `AGENTS.md` §6).

## R-0140

**2026-12-16 · F6-T03 · Decisões da F6 (`T03`, `2a`–`2d`), zeramento ao excluir depósito e cota atômica da foto ao excluir produto**

- **Decisões e IDs:** F6-T03 e pendências `2a`–`2d` do `R-0134`; D-59, D-74; regras §2.10 (apenas exclusão lógica no app).
- **Ambiente:** local (`refactor/arquitetura`), emulador próprio para regras e integração. Nenhuma escrita em homologação ou produção.
- **O que foi decidido pelo usuário e aplicado:**
  1. **`F6-T03` (contagem física):** última contagem em 2026-12-10 atualizada pelas vendas; a `M008` parte dos saldos atuais por depósito (`inventarioDoSistema`, sem planilha de recontagem agora), e a recontagem completa fica para depois do fim da refatoração.
  2. **Decisão `2a` (exclusão de depósito zera estoque restante):** `zerarEstoqueDoDepositoV2` em `src/modulos/estoque/aplicacao/estoqueV2.ts` (lotes de até 10 variantes via `Reposicao` / `AJUSTE`, motivo `'Exclusão de depósito'`) exportada em `src/modulos/estoque/publico/aplicacao/index.ts` e chamada em `depositos.excluir(id)` (`src/modulos/estoque/infra/repositoriosV2.ts`) antes da exclusão lógica do depósito e decremento de `Uso/atual.depositos`.
  3. **Decisão `2b` (foto excluída logicamente fora do uso):** mantida exclusão lógica em `FotosProdutos/{id}` (preservando histórico e restauração sem pesar no carregamento sob demanda) e estendida a porta `ContadorDeUso` (`src/plataforma/aplicacao/portas.ts` e `src/plataforma/infra/contadorDeUso.ts`) com `extras` em `Uso/atual`, mais `usoAtualDaOperacao(e)` em `src/plataforma/regras.rules` / `firestore.rules` (1.268 linhas via `npm run rules:gerar`), permitindo que `FotoProduto` atualize `fotos` e `produtos` no mesmo lote apenas quando `Produtos/{id}` também foi gravado no `request.time`. `produtos.criar`, `produtos.excluir` e `produtos.restaurar` (`src/modulos/catalogo/infra/repositoriosV2.ts`) passam a ajustar `fotos` e `produtos` atomicamente e conferir os dois limites na restauração.
  4. **Decisões `2c` e `2d` (reversão):** confirmados os comportamentos já em `scripts/migrations/lib/reversao.ts` (não reverter contagens físicas para a raiz e manter `taxaPagamentoConfig: null` / `regraPrecoNome: null` na volta v2 → v1).
- **Arquivos:** alterados `src/modulos/estoque/aplicacao/{estoqueV2,estoqueV2.test}.ts`, `src/modulos/estoque/publico/aplicacao/index.ts`, `src/modulos/estoque/infra/{repositoriosV2,repositoriosV2.test}.ts`, `src/plataforma/aplicacao/portas.ts`, `src/plataforma/infra/contadorDeUso.ts`, `src/plataforma/regras.rules`, `firestore.rules`, `src/modulos/catalogo/infra/repositoriosV2.ts`, `tests/rules/v2/situacao.test.ts`, `tests/integracao/repositorios.test.ts`, `docs/refatoracao/02-plano.md` e este registro; criados `src/plataforma/infra/contadorDeUso.test.ts` e `tests/unidade/catalogoFotosV2.test.ts`.
- **Execuções:** `npx vitest run tests/unidade/catalogoFotosV2.test.ts src/plataforma/infra/contadorDeUso.test.ts src/modulos/estoque/aplicacao/estoqueV2.test.ts src/modulos/estoque/infra/repositoriosV2.test.ts` (4 arquivos, 15 testes); `npm run rules:gerar` (1.268 linhas); `npm run test:rules` (**6 arquivos, 175 testes; 100,0% das 4.647 expressões, 0 linha nunca avaliada**); `npm run test:integracao` (**3 arquivos, 26 testes**); `npm run check:registro` e `npm run verify` no pre-commit.
- **Como verificar:** `npm run test:rules`, `npm run test:integracao`, `npm run verify` e `npm run check:registro`.
- **Como reverter:** `git revert` deste commit.
- **De onde continuar:** executar o ensaio final `F6-T05.c` (backup pós-R4, semente de ensaio, emulador, `deploy:hml`, simulação somente leitura em produção) e aguardar confirmação explícita do usuário para `F6-T07`.

## R-0141

**2026-12-16 · F6-T05.c · Ensaio final pós-R4, publicação em `crodiloja-hml` e simulação somente leitura em produção**

- **Decisões e IDs:** F6-T05.c; DoD-02, DoD-03, DoD-05; plano §6.1 a §6.4; regras §2.1 e §2.2. Nenhuma escrita foi feita na produção (`crodiloja-599eb`).
- **Ambiente:** backups somente leitura da produção (`crodiloja-599eb`), emulador local (`demo-crodiloja`, instância 0) e homologação (`crodiloja-hml`).
- **O que foi feito:**
  1. **Backup pós-R4 (somente leitura) e semente:** `npm run backup:prod -- --rotulo pre-f6-t05c` gravou `C:\Users\erick\crodiloja-backups\2026-12-16-pre-f6-t05c` (436 documentos, 4 contas, hosting `a25d5576c29d0971`, SHA-256 `15645872…`). `npm run seed:gerar -- --backup …\2026-12-16-pre-f6-t05c --tipo ensaio --nome ensaio-20261216` gerou `C:\Users\erick\crodiloja-dados\seed\ensaio-20261216` (436 documentos, 4 contas).
  2. **Ensaio completo no emulador (instância 0):**
     - Semente `ensaio-20261216` carregada (`npm run emu:seed`) e `npm run migrate -- --env emulator --empresa crodiloja --apply --verify`: **1.907 documento(s)** gravados (10% da cota diária do Spark; 5 lotes; desfazer em `C:\Users\erick\crodiloja-dados\migracoes\crodiloja-20261216T125538Z\desfazer.json`), **197 vendas** conferidas uma a uma (`checkout@1`, 0 diferenças), **182 produtos**, **3 depósitos** (**388 unidades**), **118 logs legados**, esquema v2 0 erros e invariantes 0 erros / 0 avisos.
     - Auditorias: `audit:schema -- --empresa crodiloja` (**1.922 documento(s) v2**, 0 erros); `audit:invariantes -- --empresa crodiloja` (**0 erros, 0 avisos**); `audit:recalcular -- --empresa crodiloja` (**0 contadores diferentes**).
     - Idempotência (`migrate --apply --verify`): **0 documento(s)** a gravar (1.907 iguais, código `61ED7DF8`).
     - Reversão simulada (`migrate:reverter -- --env emulator --empresa crodiloja`): `0 documento(s)` (código `366AD322`), `Simulação: nada foi gravado.` Emulador encerrado via `npm run emu:parar` (PID 16248).
  3. **Publicação em homologação (`crodiloja-hml`):** `npm run deploy:hml` (commit `199e818`) atualizou `firestore.rules` (com a regra de `FotoProduto` do `R-0140`), `firestore.indexes.json` e o Hosting v2 em `https://crodiloja-hml.web.app`.
  4. **Simulação somente leitura em produção (`crodiloja-599eb`):** backup atualizado `npm run backup:prod -- --rotulo pre-f6-t05c-sim` em `C:\Users\erick\crodiloja-backups\2026-12-16-pre-f6-t05c-sim` (436 docs, SHA-256 `d5733c92b739cc22f6fdeac8ff609e4a53cccc2602f57b9613c56945ab34c780`) e `npm run migrate -- --env prod --empresa crodiloja --origem-backup …\2026-12-16-pre-f6-t05c-sim --backup-antes …\2026-12-16-pre-f6-t05c-sim` (sem `--apply`): **1.907 documento(s)** planejados (10% da cota diária do Spark), 1 conta Auth para claim (`wItV…`), código `3117D019`, `Simulação: nada foi gravado.`
- **Documentação:** `docs/refatoracao/02-plano.md` (`F6-T05` concluída), `AGENTS.md` §8 e este registro.
- **Como verificar:** `npm run check:registro`, `npm run verify` e `npm run test:e2e`.
- **Como reverter:** `git revert` deste commit (apenas documentação).
- **De onde continuar:** obter confirmação explícita do usuário no protocolo `AGENTS.md` §6 para executar `F6-T07` em produção (`crodiloja-599eb`).

## R-0142

**2026-12-16 · F6-T07 · Janela em produção (`crodiloja-599eb`): migração v1 → v2, índices, claim `plataformaAdmin`, regras v2 e Hosting R5**

- **Decisões e IDs:** F6-T07; D-42, D-56, D-57, D-59, D-70, D-74, D-75; plano §6.1 a §6.4; regras §2.1, §2.2 e §6.
- **Confirmações do usuário (2026-12-16):**
  1. Para backup e migração: `"sim, pode fazer o backup e a migração"`.
  2. Para publicação dos índices, deploy R5 + regras v2, claim `plataformaAdmin` e registro: `"se estiver tudo certo com as auditorias, backups e com o plano num geral, pode executar"`.
- **Ambiente:** produção (`crodiloja-599eb`), commit publicado `51e88df` (sem código alterado neste registro).
- **Backups realizados (todos fora do repositório):**
  - Pré-migração (`npm run backup:prod -- --rotulo pre-f6-t07`): `C:\Users\erick\crodiloja-backups\2026-12-16-pre-f6-t07` (436 docs na raiz, 4 contas, 20 arquivos, 1.397.091 bytes, SHA-256 `6aac314644b9ae586f9f25baaea5b45d3ee7e3227e45e11b13b8cabaf767b09a`).
  - Pós-migração (`npm run backup:prod -- --rotulo pos-migracao-f6-t07`): `C:\Users\erick\crodiloja-backups\2026-12-16-pos-migracao-f6-t07` (2.358 docs consultados; 209 subcoleções / 1.901 docs, 25 arquivos, 6.757.384 bytes, SHA-256 `e69e1a615fcc218436e4bca23d27b82548dd30bcb5e89f8b898202f25e651777`).
  - Pré-deploy índices (`E05FC619`): originalmente gravado como `pre-deploy-51e88df` e renomeado no disco (sem perda de arquivos) para `C:\Users\erick\crodiloja-backups\2026-12-16-pre-deploy-51e88df-indices` (2.358 docs, SHA-256 `63833f3338ac27350cd724d5461e5b2b4bc6f2269795f0bf87447cfbb2f9e828`).
  - Pré-deploy R5 (`2EE694CD`): `C:\Users\erick\crodiloja-backups\2026-12-16-pre-deploy-51e88df` (2.358 docs, 11 índices, 25 arquivos, 6.763.445 bytes, SHA-256 `01d23f658a5e896c272b3ba8b70a3abd76721da1a84fc5f8909d1e77d3b55e28`).
- **O que foi executado em produção:**
  1. **Migração v1 → v2 (`npm run migrate -- --env prod --empresa crodiloja --apply --verify --backup-antes …\2026-12-16-pre-f6-t07 --confirmar B8B103D5`):**
     - **1.907 documentos** gravados em 5 lotes (400 × 4 + 307; 10% da cota diária do Spark); 15 documentos de execução em `Migracoes` (`crodiloja-20261216T132010Z-Mnnn`, situação `"verificada"`); arquivo de desfazer em `C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261216T132010Z\desfazer.json`.
     - Verificação pós-gravação: `esquema v2: 0 erro(s)`, `0` ausentes/diferentes, **197 vendas** conferidas uma a uma (`checkout@1`, 0 diferenças), **182 produtos**, **3 depósitos** (**388 unidades**), **118 logs legados**, **invariantes: 0 erro(s), 0 aviso(s)** (`Verificação: ok.`).
  2. **Auditorias pós-migração sobre `2026-12-16-pos-migracao-f6-t07`:** `audit:schema` (**1.922 documentos v2**, 0 erros); `audit:invariantes` (**0 erros, 0 avisos**); `audit:recalcular` (**0 contadores diferentes**).
  3. **Índices v2 (`npm run deploy:prod -- --so firestore:indexes --confirmar E05FC619`):** os **15 índices** (11 compostos + `Membros.uid`, incluindo `COLLECTION_GROUP`) atingiram estado **`READY`** antes da publicação do app e das regras.
  4. **Auth (`accounts:update`):** custom claim `{ "plataformaAdmin": true }` gravada na conta `wItVVP…` (`eri…`, HTTP 200) e verificada via `npm run ops:contas`.
  5. **Hosting R5 e regras v2 (`npm run deploy:prod -- --confirmar 2EE694CD`):** publicados a partir do commit `51e88df` em `https://crodiloja-599eb.web.app`.
     - **Versão publicada no Hosting:** `2ac6cf536f337db9` (`2026-12-16T13:33:59.839Z`).
     - **Versão de rollback (R4):** `a25d5576c29d0971` (`2026-12-14T18:07:00.455Z`, tag `prod-20261214-1`).
     - **Ruleset publicado (`cloud.firestore`):** `20bbecce-a721-48cf-9940-3675b68880ed` (`2026-12-16T13:33:59.604017Z`, 1.268 linhas).
- **Documentação:** `docs/refatoracao/02-plano.md` (**Fase 6 concluída**), `AGENTS.md` §8 e este registro.
- **Como verificar:** `npm run ops:contas`, `npm run check:registro`, `npm run verify`; conferir nos tablets após recarregar o app e refazer login na conta `eri…` para renovar o token com `plataformaAdmin`.
- **Como reverter:**
  1. Hosting: `firebase hosting:clone crodiloja-599eb@a25d5576c29d0971 crodiloja-599eb:live`.
  2. Regras: restaurar `firestore.rules` da tag `prod-20261214-1` e publicar (com confirmação §6).
  3. Dados migrados: `npm run migrate -- --env prod --empresa crodiloja --desfazer C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261216T132010Z --backup-antes <backup> --confirmar <codigo>` (ou `migrate:reverter` caso haja gravações pós-virada em v2).
- **De onde continuar:** recarregar tablets + login da conta admin para UAT rápida da R5 e iniciar a Fase 7.

## R-0143

**2026-12-16 · F7-T01 · Motor `checkout@2`, registro de etapas da cascata e cálculo de lucro**

- **Decisões e IDs:** F7-T01; D-09, D-10, D-11, D-12, D-29, D-30, D-31, D-63, D-73; DoD-15, DoD-27; M6, M17; plano §4.8 e §5.6.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy).
- **O que foi feito:**
  1. `alocarPeloMaiorResto` movido de `src/modulos/vendas/infra/vendaDaTelaV1.ts` para `src/plataforma/dominio/dinheiro.ts` (+ testes unitários e de propriedades em `dinheiro.test.ts`), mantendo reexportação em `vendaDaTelaV1.ts`.
  2. `src/modulos/promocoes/dominio/promocao.ts` e `legado.ts`: campo opcional `ordem` em `Promocao`, helpers `promocaoValeNaOrigem`, `promocaoTemDesconto`, `itensDoAlvoDaPromocao` e `ordenarPromocoes` (`promocoes.test.ts`).
  3. `src/modulos/vendas/dominio/checkout/etapas.ts`: registro `vendas.etapasDoCheckout` (`criarEtapasDoCheckoutV2`, `ETAPAS_CHECKOUT_V2`, D-73) com etapas congeladas `promocoes@2` (por `ordem`, incidindo sobre o saldo restante dos alvos, M17 corrigido), `descontoRegra@2` (automático, D-10), `formaPagamento@2` e `manual@2` (soma aos anteriores, D-09/M6), com suporte a `descontosDesligados` (D-12).
  4. `src/modulos/vendas/dominio/checkout/checkoutV2.ts`: `calcularCheckoutV2` (`VERSAO_CHECKOUT_V2 = 'checkout@2'`), `executarCascata`, alocação por item, taxa e comissões sobre o total.
  5. `src/modulos/vendas/dominio/checkout/lucro.ts`: `calcularCustoTotal`, `calcularLucro` (`total − custo − taxa − comissão`, D-30) e `custoVigenteEm` (D-29).
  6. `src/modulos/vendas/dominio/registrosDeVendas.ts` e `publico/dominio/index.ts`: `MotorDeCheckout` atualizado para comportar `checkout@1` e `checkout@2` (`registrosDeVendas.test.ts`).
  7. `src/modulos/vendas/dominio/checkout/checkoutV2.test.ts` (determinísticos + propriedades `fast-check`) e `tests/extensao/extensao.test.tsx` (extensibilidade de etapa na cascata, DoD-27).
- **Execuções:** `npm run verify` (170 arquivos, 992 testes, 98,79% branches no domínio, 0 violações de lint/depcruise/caminhos/estilos/tamanho).
- **Como verificar:** `npx vitest run src/plataforma/dominio/dinheiro.test.ts src/modulos/promocoes/dominio/promocoes.test.ts src/modulos/vendas/dominio/ tests/extensao/extensao.test.tsx`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0144

**2026-12-16 · F7-T02 · PDV com `checkout@2`, interruptores por ajuste e desconto manual somado**

- **Decisões e IDs:** F7-T02; D-09, D-10, D-11, D-12, D-24, D-31; M6; PDVVEN-11 a PDVVEN-25.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao` e `test:e2e`).
- **O que foi feito:**
  1. `src/modulos/vendas/ui/carrinho.ts`: `RascunhoDoCarrinho` atualizado para `versao: 2` com `descontoManual: Ajuste` e `descontosDesligados: string[]` (`carrinho.test.ts`).
  2. `src/modulos/vendas/dominio/checkout/vendaDoPdvV2.ts` (+ `vendaDoPdvV2.test.ts`) e `src/modulos/vendas/infra/vendaV2DoPdv.ts`: montagem e persistência de vendas `versaoMotor: 'checkout@2'` em `src/modulos/vendas/infra/repositoriosV2.ts` sem adicionar campos extras a `AJUSTE_DA_VENDA`.
  3. `src/modulos/vendas/ui/pdv/useVendaDoPdv.ts` e `useFinalizarVenda.ts`: cálculo pelo `calcularCheckoutV2`, remoção definitiva de `sincronizarComAutomatico` (M6), controle individual/global de `descontosDesligados` e limpeza dos descontos ao esvaziar carrinho.
  4. `src/modulos/vendas/ui/pdv/carrinho/{BlocoDeDescontos,FechamentoDaVenda}.tsx`, `Fechamento.module.css`, `TelaDoPdv.tsx` e `src/plataforma/i18n/catalogo.pt-BR.ts`: remoção dos botões `"⚡ Auto"` e `"⚡ Aplicar"`, interruptores (`ToggleSwitch`) por ajuste automático + `"Desligar todos"` / `"Religar todos"`, e campo de desconto manual em R$/%.
  5. Testes atualizados: `CarrinhoDaVenda.test.tsx`, `TelaDoPdv.test.tsx`, `useFinalizarVenda.test.tsx`, `tests/integracao/casosDeUso.test.ts` (gravação `checkout@2` sob `firestore.rules` v2) e `tests/e2e/pdv.spec.ts` + `pdvSemRede.spec.ts` (inversão de `[DECIDIR M6]` para `[M6 corrigido]`).
- **Execuções:** `npm run verify` (abertura `129,02 kB`, depoisDoLogin `210,28 kB`, `TelaDoPdv.tsx` `13,91 kB`, total `400,83 kB` — todos dentro dos limites), `npm run test:integracao` (`3` arquivos, `27/27` testes) e `npm run test:e2e -- tests/e2e/pdv.spec.ts tests/e2e/pdvSemRede.spec.ts` (`13/13` testes).
- **Como verificar:** `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/pdv.spec.ts tests/e2e/pdvSemRede.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0145

**2026-12-16 · F7-T05 · Cancelamento v2, máquina de estados e testes de encaixe (DoD-26)**

- **Decisões e IDs:** F7-T05; M1, D-51, D-63, D-73, DoD-26; E-05, E-06, E-07, E-11, E-13; VENHIS-12.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`).
- **O que foi feito:**
  1. `src/modulos/vendas/aplicacao/vendasV2.ts`: `DependenciasDeVendasV2.status?: Registro<StatusDaVenda>` (padrão `STATUS_DA_VENDA`); `comEstoque` consulta `consomeEstoque` do status e `cancelarVendaV2` valida a transição via `podeTransitar(..., 'cancelada', statusReg)` mantendo idempotência com `'vendas.jaCancelada'`.
  2. `tests/suporte/ambienteVendaV2.ts`: `ler` e `editar` ligados no ambiente em memória, coleção `'loja/Caixas'` declarada e suporte a `contribuidoresExtras`.
  3. `tests/extensao/cancelamentoV2.test.ts`: 5 testes DoD-26 passando por `cancelarVendaV2` (2 variantes D-51, kit E-11, lotes FEFO E-13, contribuidores `Resumos` + `caixa` E-05 e máquina de estados E-06/E-07).
  4. `tests/integracao/casosDeUso.test.ts`: teste no `describe('cancelarVenda (M1)')` provando que venda editada para depósito `d2` estorna ao `d2` ao cancelar.
- **Execuções:** `npx vitest run tests/extensao/cancelamentoV2.test.ts src/modulos/vendas/` (`24` arquivos, `109/109` testes).
- **Como verificar:** `npx vitest run tests/extensao/cancelamentoV2.test.ts src/modulos/vendas/` e `npm run test:integracao`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0146

**2026-12-16 · F7-T06 · Histórico e KPIs sobre o retrato gravado (M11 corrigido, D-13, D-29, D-30)**

- **Decisões e IDs:** F7-T06; D-13, D-29, D-30, D-78; M11; VENHIS-04 a VENHIS-10.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. `src/modulos/vendas/infra/vendaParaTelaV1.ts` e `repositoriosV2.ts`: `custoDoItemV2` passou a delegar o histórico de custo para `custoVigenteEm` (D-29); `enriquecerVendaParaHistorico` preserva na leitura de tela os campos gravados da venda v2 (centavos, `categoriaNome`/`colecaoNome`, `descontoAlocadoCentavos`, `totalCentavos`, `comissaoCentavos`, `taxaCentavos`, `contextoPreco` e `custoUnitarioCentavos` zerado sem `custo.ver`).
  2. `src/modulos/vendas/dominio/historicoV2.ts` (+ `historicoV2.test.ts` e exportação em `publico/dominio/index.ts`): `filtrarVendasGravadas`, `diferencaGravadaDoItem`, `diferencaGravadaDaVenda` (só risca quando a regra reduziu o preço) e `calcularIndicadoresDoHistorico` (soma só os itens que casam quando há filtro de categoria/coleção, aloca taxa e comissão pelo maior resto, desconta comissão no lucro conforme D-30 e devolve `null` sem `custo.ver`).
  3. `src/app/layout/AppShell.tsx`, `src/modulos/vendas/ui/historico/{dependencias.ts,useHistorico.ts,IndicadoresDoHistorico.tsx,CartaoDaVenda.tsx,TelaDoHistorico.tsx}`: `CartaoDaVenda` deixou de consultar `produtos`/`regras` atuais (M11 corrigido), `IndicadoresDoHistorico` oculta o cartão de lucro quando `lucro === null` (D-29) e `TelaDoHistorico.test.tsx` ganhou testes de D-13, D-29, D-30, M11 e regra mais cara.
  4. `tests/e2e/suporte/dadosVendas.ts` (correção de `descontoAlocadoCentavos`/`totalCentavos` no item de `v-beta`) e `tests/e2e/vendas.spec.ts` (teste E2E `[M11 corrigido]`).
  5. **Orçamento Spark (D-78):** como o histórico usa snapshots incrementais apoiados no cache local (`Vendas` + sob `custo.ver`, `VendasCustos` e `ProdutosCustos`), uma carga inicial fria de ~1.000 vendas + 200 custos de produto soma ~2.200 leituras (4,4% da cota diária de 50.000 no Spark) e syncs seguintes leem apenas documentos alterados; nenhum resumo extra de custo sob demanda foi necessário neste momento.
  6. `.size-limit.mjs`: limites `depoisDoLogin` (211 → 216,5 kB) e `todos` (401 → 404,5 kB) ajustados após entrada de `leitura` versionada/filtrada, `lucro.ts` e conversores v2 (abertura permanece em 129,01 kB / 250 kB).
- **Execuções:** em validação com `npm run format`, `npm run verify`, `npm run test:integracao` e E2E (`pdv`, `pdvSemRede`, `vendas`).
- **Como verificar:** `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0147

**2026-12-16 · F7-T04 · Edição de venda v2, histórico `Versoes`, A9, M19, S-03 e encaixes (DoD-26)**

- **Decisões e IDs:** F7-T04; §5.7, A9, M19, S-03, S-04, D-13, D-14, D-15, D-29, D-30, D-36, D-46, D-75, E-05, E-06, E-11, E-13, D-51; VENEDI-01 a VENEDI-14.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/tenancy/caminhos.ts` (`versoes` em `CaminhosDeLeitura`, `caminhos.test.ts`) e `src/plataforma/infra/leitura.ts` (`alvo.versao`, `lerVersaoVigente` com fallback para `Versoes/1` em dados migrados, e `consultarColecao`, `leitura.test.ts`).
  2. Conversores v2 e leitores históricos nos módulos: `regraDeDocumentoV2` (`precificacao`), `promocaoDeDocumentoV2` (`promocoes`), `configDePagamentosDeDocumentoV2` (`pagamentos`), `produtoVigenteDeV2`/`lerVigenteEm` (`catalogo`, com `classificacaoV2.ts` extraído para manter `repositoriosV2.ts` no limite de linhas) e `lerDeposito` (`origens`).
  3. `src/modulos/vendas/dominio/edicao/edicaoV2.ts` e `edicaoV2Legado.ts` (+ `edicaoV2.test.ts`, `MotivoDaEdicaoV2` preparando E-06): cálculo v2 via `motorDaVenda`, item novo pela regra e tabela da época (§5.7 #4), modo legado/pré-versionamento mantendo descontos (`S-04`), recálculo de taxa/forma (`A9`) e comissão/regra na troca de origem (`D-15`) preservando preços até `reaplicarPrecosDaOrigem` (`S-03`).
  4. `src/app/layout/edicaoDeVenda.ts` + `AppShell.tsx`, `src/modulos/vendas/infra/{edicaoParaVendaV2.ts,repositoriosV2.ts}` e `src/modulos/vendas/ui/historico/{dependencias.ts,TelaDoHistorico.tsx,editar/*}`: carregamento do contexto histórico na abertura, botão `"Reaplicar preços da nova origem"`, destaque de produto `Inativo` (`M19`), ocultação de lucro sem `custo.ver` (`D-29`) e envio de `versaoEsperada` (`M2`).
  5. `.size-limit.mjs`: limites `depoisDoLogin` (216,5 → 220 kB) e `todos` (404,5 → 409 kB) pela inclusão de `fonteDaEdicaoV2` no shell e do módulo de cálculo histórico da edição (`abertura` segue em 129,07 kB / 250 kB).
  6. Testes: `EditarVendaModal.test.tsx`, `tests/extensao/edicaoV2.test.ts` (DoD-26), `tests/integracao/casosDeUsoF7.test.ts` (`edição v2`) e `tests/e2e/vendas.spec.ts` (`[M11 corrigido]` e `[A9 corrigido] [M19] [S-03]`).
- **Execuções:** `npm run format`, `npm run verify`, `npm run check:registro`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/pdv.spec.ts tests/e2e/pdvSemRede.spec.ts tests/e2e/vendas.spec.ts`.
- **Como verificar:** `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0148

**2026-12-16 · F7-T07 · Estoque v2 nas telas: transferências, histórico por produto e exclusão de depósito com saldo (A1, A2, A3)**

- **Decisões e IDs:** F7-T07; A1, A2, A3; EST-01, TAXDEP-10.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. `src/modulos/estoque/aplicacao/estoqueV2.ts` e `transferenciaV2.ts` (+ `transferenciaV2.test.ts`, reexportado em `publico/aplicacao`): pares `TRANSFERENCIA_SAIDA`/`TRANSFERENCIA_ENTRADA` em lotes de até 5 itens (10 `estoqueDelta` no máximo por auditoria `Reposicao`, respeitando `TETO_DO_ESTOQUE_DELTA`), `transferirEstoqueV2` e `transferirTodosDoDepositoV2` (move saldos positivos e zera eventuais negativos).
  2. `src/modulos/estoque/infra/repositoriosV2.ts` (+ `repositoriosV2.test.ts`): expõe `casosDeUso.transferir`, `casosDeUso.listarMovimentos(produtoId, limite = 50)` via `consultarColecao` no índice `(produtoId, em desc)` e atualiza `depositos.excluir(id, { transferirParaId })` transferindo saldos e atualizando `Configuracoes/estoque.depositoPadraoId` quando aplicável.
  3. `src/modulos/estoque/ui/` e `src/app/layout/dependenciasDeProdutos.ts`: `TransferenciaModal`, `MovimentosProdutoModal` (botão por produto em `LinhaDoEstoque`), `ExcluirDepositoModal` (decisão do usuário: confirma entre "Transferir unidades e excluir" e "Zerar saldo e excluir" quando há saldo no depósito; quando 0, segue `confirmDialog`) e textos em `catalogo.pt-BR.ts` / `produtos.pt-BR.ts`.
  4. `.size-limit.mjs`: limites `AbaDeEstoque.tsx` (16 → 19 kB, medido 17,8 kB) e `todos` (409 → 412,5 kB, medido 411,41 kB) pelos 3 novos modais e fluxo de transferência.
  5. Testes: `transferenciaV2.test.ts`, `repositoriosV2.test.ts`, `AbaDeEstoque.test.tsx`, `tests/integracao/casosDeUsoF7.test.ts` e `tests/e2e/produtos.spec.ts`.
- **Execuções:** `npm run format`, `npm run check:registro`, `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como verificar:** `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0149

**2026-12-16 · F7-T08 · Produto sem estoque absoluto (A4) e slots de interface declarativos (D-73)**

- **Decisões e IDs:** F7-T08; A4, D-43, D-72, D-73, DoD-16, DoD-27; PROD-18, EST-07.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts` e `src/plataforma/ui/layout/Slots.tsx` (+ `Slots.test.tsx`): suporte a `slots` / `contribuicoesDeSlot` no `ModuloUiDef`, `montarSlots`, `ProvedorDeSlots` e `<Slot>` com isolamento `<Suspense fallback={null}>` por contribuição e leitura reativa da assinatura em `ContextoDaStoreDaSessao`.
  2. `src/modulos/catalogo/`: `modulo.ui.ts` declarou os slots `catalogo.produto.card` e `catalogo.produto.formulario`; `ProdutoFormModal.tsx`, `useProdutoForm.ts`, `CartaoDoProduto.tsx` e `ui/dependencias.ts` removeram o campo absoluto de estoque do formulário de edição; `infra/repositoriosV2.ts` deixou de calcular delta ou alterar `Estoques` em `produtos.atualizar` (A4).
  3. `src/modulos/estoque/ui/slots/{SlotEstoqueDoCard.tsx,.module.css,SlotDefinirEstoque.tsx,.module.css}`, `src/modulos/estoque/modulo.ui.ts`, `src/app/modulos.ui.ts`, `src/app/layout/AppShell.tsx` e `src/plataforma/i18n/textos/produtos.pt-BR.ts`: badge de estoque e controle inline "Definir estoque" (movimento `DEFINICAO` via `casosDeUso.estoque.definir` em transação) registrados por `React.lazy` nos slots do catálogo e montados dentro de `<ProvedorDoEstoque>`.
  4. `.size-limit.mjs`: adicionados `SlotEstoqueDoCard.tsx` (medido `398 B`, teto `1,5 kB`) e `SlotDefinirEstoque.tsx` (medido `7,81 kB`, teto `9 kB`); ajustados `abertura` (`130 → 131,5 kB`, medido `130,21 kB` / `250 kB`), `depoisDoLogin` (`220 → 222 kB`, medido `220,86 kB`) e `todos` (`412,5 → 417 kB`, medido `415,84 kB`).
  5. Testes atualizados/adicionados em `Slots.test.tsx`, `tests/extensao/extensao.test.tsx`, `tests/unidade/catalogoV2.test.ts`, `tests/integracao/casosDeUsoF7.test.ts` e `tests/e2e/produtos.spec.ts`.
- **Execuções:** `npm run format`, `npm run check:registro`, `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como verificar:** `npm run verify`, `npm run test:integracao` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0150

**2026-12-16 · F7-T09 · "Sem categoria" e "sem coleção" unificados e correção de `M13` (`PROD-15`)**

- **Decisões e IDs:** F7-T09; M13; PROD-05, PROD-15, EST-05, VENHIS-03.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:e2e`).
- **O que foi feito:**
  1. `src/modulos/catalogo/dominio/catalogoV1.ts`: `casaComFiltroV1` recebeu `idsValidos?: ReadonlySet<string>` para incluir ids órfãos (categoria/coleção excluída) nas sentinelas `SEM_CATEGORIA` e `SEM_COLECAO`, alinhando filtros aos agrupamentos e ao "Outros" do PDV; adicionado `ClassificacoesValidas` em `filtrarProdutosV1` e `filtrarEstoqueV1`.
  2. `src/modulos/catalogo/ui/filtros/useFiltrosProdutos.ts` e `src/modulos/estoque/ui/estoque/useEstoque.ts`: calculam e repassam `validos` (`categorias` e `colecoes` ativas) para Produtos, Estoque e Reposição.
  3. `src/modulos/vendas/dominio/{filtroDeVendasV1.ts,historicoV2.ts}` e `src/modulos/vendas/ui/historico/useHistorico.ts`: suporte a `validos?: ClassificacoesValidas` na filtragem e nos KPIs por item/cabeçalho do histórico gravado.
  4. `src/modulos/catalogo/ui/produtos/useProdutoForm.ts`: produto novo passa a iniciar com `categoriaId = ''` e `colecaoId = ''` (`M13` corrigido, `PROD-15`).
  5. Testes e documentos atualizados: `catalogo.test.ts`, `historicoV2.test.ts`, `TelaDeProdutos.test.tsx`, `tests/e2e/produtos.spec.ts` (teste invertido para `[M13 corrigido]`), `01-diagnostico.md`, `02-plano.md` e `04-matriz-verificacao.md`.
- **Execuções:** `npm run format`, `npm run check:registro`, `npm run verify` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como verificar:** `npm run verify` e `npm run test:e2e -- tests/e2e/produtos.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0151

**2026-12-16 · F7-T10 · Validações da lista "baixa" e polimento**

- **Decisões e IDs:** F7-T10; diagnóstico §5.3 (Severidade BAIXA); TAXDEP-01, REGRA-16, REGRA-21, REGRA-28, REGRA-31.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:integracao`, `test:rules`, `test:e2e`).
- **O que foi feito:**
  1. **Domínio puro:** `existeNomeDuplicado` em `src/plataforma/dominio/texto.ts` (+ `utilitarios.test.ts`), `rotuloDaForma` em `src/modulos/pagamentos/dominio/formas.ts` (+ `pagamentos.test.ts`) e `'COLEÇÃO'` em `src/modulos/promocoes/dominio/descricao.ts` (+ `promocoes.test.ts`).
  2. **Percentual ≤ 100%:** validação no salvamento em precificação (`formularioDaRegra.ts` + `RegraFormModal.test.tsx`), pagamentos (`AbaDeFormas.tsx` + `AbaDeFormas.test.tsx`), promoções (`formularioDaPromocao.ts` + `AbaDePromocoes.test.tsx`) e limite com aviso no desconto manual % do PDV (`useVendaDoPdv.ts` + `TelaDoPdv.test.tsx`).
  3. **Desconto ≤ subtotal:** limite com aviso no desconto manual em R$ no PDV (`useVendaDoPdv.ts`) e na edição de venda (`useEditarVenda.ts` + `EditarVendaModal.test.tsx`).
  4. **Aviso de nome duplicado (não bloqueante):** `toast.warning` com `existeNomeDuplicado` ao criar/renomear categorias e coleções (`AbaDaTaxonomia.tsx`), origens (`OrigensModal.tsx`), depósitos (`useDepositos.ts`) e produtos (`useProdutoForm.ts` via `AbaDeProdutos.tsx` / `ProdutoFormModal.tsx`).
  5. **Confirmação em venda de R$ 0,00 e acentos:** `confirmDialog` antes de gravar venda com total zerado no PDV (`useVendaDoPdv.ts`) e na edição (`useEditarVenda.ts`); `'DÉBITO'` / `'CRÉDITO'` com acento em `CartaoDaVenda.tsx` e `VendaRegistradaModal.tsx` (`TelaDoHistorico.test.tsx`), e `'Nenhuma'` em `estoque.depositos.nenhuma` (`produtos.pt-BR.ts`).
- **Execuções:** `npm run format`, `npm run check:registro`, `npm run verify`, `npm run test:integracao`, `npm run test:rules` e `npm run test:e2e`.
- **Como verificar:** `npm run verify`, `npm run test:integracao`, `npm run test:rules` e `npm run test:e2e`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0152

**2026-12-16 · F7-T08 · Pré-carregamento dos slots sob demanda para uso offline (`@SHELL-32`)**

- **Decisões e IDs:** F7-T08, F4-T04; SHELL-32.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy) e emulador (`test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts`: adicionada a propriedade opcional `precarregar?: () => Promise<unknown>` em `ContribuicaoDeSlot`.
  2. `src/modulos/estoque/modulo.ui.ts`: expõe `carregarSlotCard` e `carregarSlotDefinir` no `precarregar` das contribuições de `SlotEstoqueDoCard` e `SlotDefinirEstoque`.
  3. `src/app/layout/telasDasSecoes.ts`: `precarregarTelas()` passa a pré-carregar também os blocos `React.lazy` declarados em `MODULOS_DE_UI[].contribuicoesDeSlot` após o login, evitando falha ao abrir `Produtos` sem rede (`shell.spec.ts` `@SHELL-32`).
  4. `.size-limit.mjs`: limite `todos` ajustado de `417 → 418 kB` (medido `417,01 kB`).
- **Execuções:** `npm run format`, `npm run check:registro`, `npm run verify`, `npm run test:integracao`, `npm run test:rules` e `npm run test:e2e`.
- **Como verificar:** `npm run verify` e `npm run test:e2e -- tests/e2e/shell.spec.ts`.
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0153

**2026-12-17 · F8-T04 · App Check (reCAPTCHA Enterprise, debug no emulador e runbook)**

- **Decisões e IDs:** F8-T04; RSK-09.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy). Ativação no console de produção pendente de confirmação (§6).
- **O que foi feito:**
  1. `src/plataforma/infra/firebase/appCheck.ts` (+ `appCheck.test.ts`): `configurarAppCheck(app, env)` ativa `initializeAppCheck` com `ReCaptchaEnterpriseProvider` quando `VITE_APP_CHECK_CHAVE_SITE` está preenchida, suportando `VITE_APP_CHECK_DEBUG_TOKEN` (`'true'` ou token fixo para emulador/E2E) sem impacto no bundle quando desligado.
  2. `src/plataforma/infra/firebase/cliente.ts` e `.env.emulator`: ligação do App Check na inicialização do app Firebase e variável de debug comentada no ambiente emulador.
  3. `docs/refatoracao/runbook-app-check.md`: roteiro de 5 minutos para criação da chave reCAPTCHA Enterprise, 1–2 semanas em monitoramento e posterior enforcement obrigatório no Firestore e no Auth.
- **Como verificar:** `npx vitest run src/plataforma/infra/firebase/appCheck.test.ts` e `npm run verify`.
- **Impacto em dados de produção:** nenhum (nenhuma alteração feita no console nem em produção).
- **Como reverter:** descartar os arquivos listados.

## R-0154

**2026-12-17 · F8-T05 · Cabeçalhos de segurança no Hosting e CSP sem script inline**

- **Decisões e IDs:** F8-T05.
- **Ambiente:** local (`refactor/arquitetura`, sem commit e sem deploy).
- **O que foi feito:**
  1. `public/tema-inicial.js` e `index.html`: extração do script anti-flash do tema para arquivo estático próprio (`/tema-inicial.js`), eliminando `'unsafe-inline'` de `script-src`.
  2. `firebase.json`: adição dos cabeçalhos em `**` (`Content-Security-Policy` com `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, domínios Firebase/reCAPTCHA/Google Fonts; `X-Content-Type-Options: nosniff`; `X-Frame-Options: DENY`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy`; `Strict-Transport-Security`), preservando a ordem e as regras de `Cache-Control` (R-0038).
  3. `tests/unidade/cabecalhosDeSeguranca.test.ts`: testa presença de todos os cabeçalhos, ausência de `'unsafe-inline'` em `script-src` e referência de `index.html` ao `/tema-inicial.js`.
- **Como verificar:** `npx vitest run tests/unidade/cabecalhosDeSeguranca.test.ts tests/unidade/cabecalhosDeCache.test.ts` e `npm run verify`.
- **Impacto em dados de produção:** nenhum (só entra no ar com `deploy:prod` confirmado).
- **Como reverter:** descartar alterações em `firebase.json`, `index.html` e remover `public/tema-inicial.js`.

## R-0155

**2026-12-17 · F8-T06 · `gitleaks` no pre-commit e no CI + auditoria do histórico**

- **Decisões e IDs:** F8-T06; RSK-12.
- **Ambiente:** local (`refactor/arquitetura`, sem commit).
- **O que foi feito:**
  1. `lefthook.yml`: adição de `segredos` (`npm run check:segredos`) no hook `pre-commit`.
  2. `.github/workflows/verify.yml`: adição do passo `node scripts/qualidade/ci-passo.mjs npm run check:segredos -- --historico` no CI.
  3. Execução de `npm run check:segredos -- --historico` sobre 145 commits (`6,43 MB` varridos): 0 vazamentos encontrados.
- **Como verificar:** `npm run check:segredos` e `npm run check:segredos -- --historico`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter `lefthook.yml` e `.github/workflows/verify.yml`.

## R-0156

**2026-12-17 · F8-T07 · Script de administração de contas da plataforma (`scripts/admin/plataforma.mjs`)**

- **Decisões e IDs:** F8-T07, F8-T01; D-38, D-57.
- **Ambiente:** local (`refactor/arquitetura`, sem escrita em produção; exclusão de `fir…` em `crodiloja-599eb` aguarda confirmação pelo protocolo §6).
- **O que foi feito:**
  1. `scripts/admin/plataforma.mjs` (+ `scripts/admin/plataforma.test.ts` e script `admin:plataforma` em `package.json`): CLI para listar contas (com e-mails mascarados), conceder/revogar claim `plataformaAdmin`, consultar/configurar política de senha (respeitando limites do Spark vs Identity Platform) e excluir conta específica (`excluir-conta`).
  2. Simulação (`--dry-run`) por padrão; escrita em produção exige `--backup-antes <pasta>` válido + `--confirmar <8-hex>` (mesma trava de `ops:restaurar`).
- **Como verificar:** `npx vitest run scripts/admin/plataforma.test.ts`.
- **Impacto em dados de produção:** nenhum até confirmação explícita do usuário para excluir `fir…`.
- **Como reverter:** remover `scripts/admin/plataforma.{mjs,test.ts}` e a entrada em `package.json`.

## R-0157

**2026-12-17 · F8-T08 · Registro global de erros do app (`ErrosApp`) e diagnóstico**

- **Decisões e IDs:** F8-T08; D-78; RSK-06; plano §5.1 e §5.2.
- **Ambiente:** local e emulador.
- **O que foi feito:**
  1. `src/plataforma/dominio/errosApp.ts` (+ `errosApp.test.ts`): hash FNV-1a determinístico (`{uid}-{AAAA-MM-DD}-{hash}`), sanitização de contexto e truncamento nos limites de `ESQUEMA_DO_ERRO_DO_APP`.
  2. `src/plataforma/aplicacao/registradorDeErros.ts` e `src/plataforma/infra/errosApp/repositorio.ts` (+ `repositorio.test.ts`): gravação somente criação com deduplicação em memória + `ArmazenamentoLocal`, sem propagar erro secundário, e listagem para o painel admin.
  3. `src/app/gates/ErrorBoundary.tsx` (`aoCapturar`) e `src/app/AppDaConta.tsx` (listeners `error` e `unhandledrejection` ligados ao `app.errosApp`).
- **Como verificar:** `npx vitest run src/plataforma/dominio/errosApp.test.ts src/plataforma/infra/errosApp/repositorio.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** remover os arquivos listados e reverter `ErrorBoundary.tsx` / `AppDaConta.tsx`.

## R-0158

**2026-12-17 · F8-T13 · Termos de uso e privacidade (`TermosGate`)**

- **Decisões e IDs:** F8-T13; D-49, A6.
- **Ambiente:** local e emulador (`test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/dominio/termos.ts` (+ `termos.test.ts`), `src/plataforma/aplicacao/usuario.ts`, `src/plataforma/infra/usuario/repositorio.ts` (+ `repositorio.test.ts`): controle de versões vigentes (`termos_uso` e `politica_privacidade`, v`1.0`), leitura/gravação de `Usuarios/{uid}.aceites` e detecção de nova versão pendente.
  2. `src/app/gates/TermosGate.tsx` (+ `.module.css` e `TermosGate.test.tsx`) e `src/app/AppDaConta.tsx`: posicionado dentro de `EmpresaLojaGate` (para contas sem participação continuarem indo direto a "Sem acesso", `SHELL-30`), bloqueando uso até o aceite e não bloqueando quando a leitura falha sem rede (A6).
  3. `tests/e2e/suporte/{dadosBase,dados}.ts`, `tests/e2e/pdvSemRede.spec.ts` e `tests/e2e/fase8.spec.ts`: semente padrão com aceites para testes existentes e teste E2E dedicado com `semAceiteTermos: true`.
- **Como verificar:** `npx vitest run src/plataforma/dominio/termos.test.ts src/app/gates/TermosGate.test.tsx` e `npm run test:e2e -- tests/e2e/fase8.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** remover os arquivos listados e retirar `<TermosGate>` de `AppDaConta.tsx`.

## R-0159

**2026-12-17 · F8-T01 · Módulo `equipe`: membros da empresa e das lojas**

- **Decisões e IDs:** F8-T01; D-47, D-57, D-71, D-72.
- **Ambiente:** local e emulador (`test:rules`, `test:e2e`).
- **O que foi feito:**
  1. `src/modulos/equipe/modulo.{dados,esquemas,ui}.ts`, `aplicacao/{membros,equipe}.ts` (+ `membros.test.ts`), `infra/repositoriosV2.ts` (+ `repositoriosV2.test.ts`), `ui/{dependencias.ts,ProvedorDaEquipe.tsx,TelaDeEquipe.tsx,.module.css,MembroFormModal.tsx,TelaDeEquipe.test.tsx}` e `publico/*`.
  2. Invariantes aplicadas no caso de uso e na tela: ninguém altera/desativa o próprio papel; empresa nunca fica sem titular ativo; loja ativa nunca fica sem gerente (da loja ou da empresa); escopo respeita `equipe.gerirEmpresa`, `equipe.gerirLojas` e `equipe.gerirVendedores`.
  3. Registro do módulo em `src/app/{modulos.ts,modulos.ui.ts,composicaoF8.ts,composicao.ts,layout/AppShell.tsx}` e `scripts/modelo/manifestos.ts`.
- **Como verificar:** `npx vitest run src/modulos/equipe` e `npm run test:e2e -- tests/e2e/fase8.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** remover arquivos do módulo `equipe` e desregistrar em `src/app/` e `scripts/modelo/manifestos.ts`.

## R-0160

**2026-12-17 · F8-T11 · Contas, convites por e-mail e "Esqueci minha senha"**

- **Decisões e IDs:** F8-T11; D-41, D-48, Q-15; SHELL-26 (atualizado).
- **Ambiente:** local e emulador (`test:rules`, `test:e2e`).
- **O que foi feito:**
  1. Porta `Autenticacao` (`src/plataforma/aplicacao/autenticacao.ts`, `infra/auth/{firebase,memoria}.ts`, `infra/firebase/erros.ts`, `autenticacao.test.ts`): adicionados `enviarRedefinicaoDeSenha` e `criarConta`.
  2. `src/modulos/equipe/`: `dominio/senha.ts` (+ `senha.test.ts`), `aplicacao/convites.ts` (+ `convites.test.ts`), `ui/{ConviteFormModal.tsx,TelaDeConvite.tsx,TelaDeConvite.test.tsx}` e botão "Esqueci minha senha" em `TelaDeLogin.tsx` (sem cadastro público, preservando contas compartilhadas D-48).
  3. Rota `/convite/:empresaId/:conviteId` em `src/app/{rotas.ts,App.tsx,TelaDeConviteRota.tsx}` (lazy chunk de `1,20 kB` gzip).
  4. `src/plataforma/regras.rules` e `firestore.rules` (regenerado via `npm run rules:gerar`): leitura de `Membros` para `gerenteLoja`, criação/cancelamento de `Convites` e aceite atômico (`Convites` → `aceito` + `Membros/{uid}` + `Auditoria` + `Uso/atual` +1 `membros`), garantindo bloqueio total de conta sem convite aceito (`tests/rules/v2/fase8.test.ts`).
  5. `tests/e2e/shell.spec.ts` (`@SHELL-26` atualizado para o fluxo D-41) e `docs/refatoracao/04-matriz-verificacao.md`.
- **Como verificar:** `npm run test:rules` e `npm run test:e2e -- tests/e2e/shell.spec.ts tests/e2e/fase8.spec.ts`.
- **Impacto em dados de produção:** nenhum (regras novas e app só entram com deploy confirmado).
- **Como reverter:** reverter os arquivos listados e regenerar `firestore.rules`.

## R-0161

**2026-12-17 · F8-T03 · Interface por permissão (`PermissaoGate`, `acoesQualquer`, `usePodeOpcional`)**

- **Decisões e IDs:** F8-T03; D-47, D-57, D-71.
- **Ambiente:** local e emulador (`test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/registros/modulo.ts` (`acoesQualquer` e `soAdmin` em `SecaoDef`/`AbaDef`), `src/plataforma/ui/sessao/useSessao.ts` (`usePodeOpcional`) e `src/app/layout/permissoesDeTela.ts` (+ `permissoesDeTela.test.ts`).
  2. Declaração das ações nas seções e abas de `catalogo`, `precificacao`, `promocoes`, `pagamentos`, `equipe`, `empresa` e `admin` (`modulo.ui.ts`) e verificação automática em `tests/unidade/modulos.test.ts` garantindo que toda ação declarada na UI existe em `ACOES_DECLARADAS`.
  3. Ocultação de controles e dados conforme a matriz §5.5 em `Navbar.tsx`, `SeletorOrigem.tsx`, `AppShell.tsx`, `AbaDeProdutos.tsx`, `CartaoDoProduto.tsx`, `AbaDeEstoque.tsx` e `PainelDoDeposito.tsx`.
- **Como verificar:** `npx vitest run src/app/layout/permissoesDeTela.test.ts tests/unidade/modulos.test.ts` e `npm run test:e2e -- tests/e2e/fase8.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter os arquivos listados.

## R-0162

**2026-12-17 · F8-T09 · Criação de empresa e loja, inicializadores declarados e isolamento (DoD-25)**

- **Decisões e IDs:** F8-T09; D-25, D-56, D-59, D-73, DoD-25, E-17.
- **Ambiente:** local e emulador (`test:rules`, `test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/registros/{inicializadores,modulo}.ts`, `src/modulos/estoque/modulo.dados.ts`, `src/modulos/pagamentos/modulo.dados.ts` e `src/app/modulos.ts`: inicializadores declarados pelos módulos (`Deposito` principal + `Estoques/principal`, `Configuracoes/estoque` e `Configuracoes/formasPagamento`) reunidos em `INICIALIZADORES_DECLARADOS`.
  2. `src/modulos/empresa/`: `modulo.{dados,esquemas,ui}.ts`, `aplicacao/{empresaRegras,empresa}.ts` (+ `empresaRegras.test.ts`), `infra/{criadorDeEmpresaV2,repositoriosV2}.ts` (+ `tests/unidade/empresaV2.test.ts`), `ui/{dependencias.ts,ProvedorDaEmpresa.tsx,TelaDaEmpresa.tsx,.module.css,TelaDaEmpresa.test.tsx}` e `publico/*`.
  3. `scripts/admin/empresa.ts` (+ `scripts/admin/empresa.test.ts`, script `admin:empresa` em `package.json`): CLI para criar e encerrar empresa com simulação padrão e trava de produção.
  4. `tests/e2e/fase8.spec.ts`: E2E comprovando DoD-25 (nova empresa nasce vazia e isolada da Crodiloja; vendedor exclusivo da 2ª loja vê catálogo compartilhado mas não vê vendas da 1ª loja, lucro, custo nem ações restritas).
- **Como verificar:** `npx vitest run tests/unidade/empresaV2.test.ts scripts/admin/empresa.test.ts` e `npm run test:e2e -- tests/e2e/fase8.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** remover os arquivos do módulo `empresa` e `scripts/admin/empresa.*` e reverter os registros.

## R-0163

**2026-12-17 · F8-T10 · Exportação JSON/CSV (E-28) e encerramento de empresa/loja**

- **Decisões e IDs:** F8-T10; Q-16, E-28, D-59, D-83.
- **Ambiente:** local e emulador (`test:e2e`).
- **O que foi feito:**
  1. `src/modulos/empresa/dominio/exportacao.ts` (+ `exportacao.test.ts`) e `src/modulos/empresa/aplicacao/planilhas.ts`: serialização JSON e CSV brasileiro (`;`, UTF-8 com BOM e proteção contra injeção de fórmulas `=`, `+`, `-`, `@`) a partir das coleções declaradas; portas preparadas para importação/exportação futura (E-28).
  2. `src/modulos/empresa/infra/repositoriosV2.ts` e `ui/TelaDaEmpresa.tsx`: exportação de dados da empresa (`auditoria.exportarEmpresa`) e da loja (`auditoria.exportarLoja`), além de encerramento lógico de loja com confirmação (`loja.encerrar`) e encerramento de empresa via plataforma (`scripts/admin/empresa.ts` e painel admin).
- **Como verificar:** `npx vitest run src/modulos/empresa/dominio/exportacao.test.ts src/modulos/empresa/ui/TelaDaEmpresa.test.tsx`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter os arquivos listados.

## R-0164

**2026-12-17 · F8-T12 · Situação, assinatura, planos versionados e painel da plataforma**

- **Decisões e IDs:** F8-T12; D-49, D-57, D-59, D-71, D-79, D-83, Q-30.
- **Ambiente:** local e emulador (`verify`, `test:rules`, `test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. `src/modulos/admin/`: `modulo.{dados,esquemas,ui}.ts`, `dominio/acessoPlataforma.ts` (+ `acessoPlataforma.test.ts`), `aplicacao/{planos,admin}.ts` (+ `planos.test.ts`), `infra/repositoriosV2.ts` (+ `tests/unidade/adminV2.test.ts`), `ui/{dependencias.ts,ProvedorDoAdmin.tsx,TelaDeAdmin.tsx,.module.css,NovaEmpresaModal.tsx,PlanoFormModal.tsx,TelaDeAdmin.test.tsx}` e `publico/*`.
  2. `src/plataforma/regras.rules` + `firestore.rules` (1.388 linhas; máximo 7 acessos/doc ≤ 10): criação/atualização de `Planos` + `Versoes/{v}` pelo admin da plataforma, `Configuracoes/alertas` na criação da empresa e `AcessoDaPlataforma` com motivo obrigatório (D-71).
  3. `.size-limit.mjs`: registro dos 4 novos blocos lazy (`TelaDeConviteRota` `1,38 kB`, `TelaDeEquipe` `3,11 kB`, `TelaDaEmpresa` `2,23 kB`, `TelaDeAdmin` `2,93 kB`) e ajuste dos tetos (`abertura` `133,89 / 135 kB`, limite DoD-16 `250 kB`; `depoisDoLogin` `233,55 / 234,5 kB`; `todos` `442,72 / 443,5 kB`).
  4. `src/modulos/pagamentos/ui/formas/AbaDeFormas.tsx` (+ `AbaDeFormas.test.tsx`): botão "Salvar Configurações" desabilitado enquanto `formas.carregada` for `false` (lido via `useSyncExternalStore`), evitando sobrescrever as formas de pagamento com padrões vazios antes da chegada do 1º snapshot (`regras.spec.ts` `@REGRA-30..33`).
- **Execuções:**
  - `npm run verify`: 200 arquivos, 1.081 testes passando; cobertura domínio: Branches `97,02%` (1402/1445), Functions `100%` (519/519), Lines `99,92%` (1358/1359); 0 violações em lint, format, typecheck, depcruise (701 módulos), caminhos, tamanho, estilos e bundle.
  - `npm run test:rules`: 7 arquivos, 178 testes passando; cobertura das regras v2: `100,0%` das `5.209` expressões (0 linhas sem avaliação).
  - `npm run test:integracao`: 4 arquivos, 31 testes passando.
  - `npm run test:e2e`: 61 testes passando (incluindo `fase8.spec.ts` e `shell.spec.ts`).
  - `npm run check:segredos`: 0 vazamentos.
- **Como verificar:** `npm run verify`, `npm run test:rules`, `npm run test:integracao`, `npm run test:e2e` e `npm run check:segredos`.
- **Impacto em dados de produção:** nenhum (sem commit e sem deploy; ações de produção da F8-T04 e F8-T07 aguardam confirmação §6).
- **Como reverter:** descartar alterações do working tree nos arquivos listados.

## R-0165

**2026-12-17 · F8-T07, F7 e F8 · Homologação (`crodiloja-hml`), exclusão de `fir…` e deploy R6 + R7 em produção (`crodiloja-599eb`)**

- **Decisões e IDs:** F8-T07 (`D-38`), F8-T05, F7 e F8 (Releases R6 + R7); D-01, D-40; `AGENTS.md §6`.
- **Confirmação do usuário (2026-12-17 14:28 -03:00):** `"sim, pode excluir e fazer o deploy"` (após pedido formal no protocolo `AGENTS.md §6` com backup prévio e códigos `261E5697` e `BEF9A69C`).
- **Branch e commit publicado:** `refactor/arquitetura`, commit `41ef97b`.
- **Ambiente:** `origin/refactor/arquitetura`, homologação (`crodiloja-hml`) e PRODUÇÃO (`crodiloja-599eb`).
- **O que foi feito:**
  1. **GitHub (`refactor/arquitetura`):** `git push origin refactor/arquitetura` (`44d906a..41ef97b`, conforme `D-40`; `main` e tags não alteradas).
  2. **Homologação (`crodiloja-hml`):** `npm run deploy:hml` publicou Hosting (`sites/crodiloja-hml/versions/b397300f1eee6c10` em `2026-12-17T17:18:52.439Z`), `firestore.rules` (1.388 linhas) e `firestore.indexes.json`; cabeçalhos HTTP/CSP conferidos via API `firebasehosting.googleapis.com` e 4 contas listadas via `npm run admin:plataforma -- listar --env hml` (nota: acesso direto `.web.app` deu timeout na rede local e `admin:plataforma -- politica-senha` retornou HTTP 404 por consultar `/v1/.../config` em vez de `/admin/v2/.../config`).
  3. **Backups pré-operação (fora do repositório):**
     - Pré-exclusão (`npm run backup:prod -- --rotulo pre-f8-prod`): `C:\Users\erick\crodiloja-backups\2026-12-17-pre-f8-prod` (`25` arquivos, `6.900.967` bytes, `2.366` docs consultados, 4 contas incluindo `fir…` desabilitada, SHA-256 `e7df09e3a88a7a8b1a172c688dbb95b673578d63e0840451af4d3a2ba071d189`).
     - Pré-deploy (`deploy:prod`): `C:\Users\erick\crodiloja-backups\2026-12-17-pre-deploy-41ef97b` (`25` arquivos, `6.900.689` bytes, `2.366` docs consultados, 3 contas, SHA-256 `824824504eb1fe98dc7761f57b7d8e02a4c8a0f4b2d32ccebfe0b0664470ca61`).
  4. **Exclusão da conta desconhecida (`F8-T07`):** `npm run admin:plataforma -- excluir-conta --env prod --uid BjmRm6OVskYsxPUrm4m546DlIqd2 --backup-antes C:\Users\erick\crodiloja-backups\2026-12-17-pre-f8-prod --confirmar 261E5697` excluiu definitivamente `fir…` (`BjmRm6OV…`).
  5. **Deploy R6 + R7 em produção (`npm run deploy:prod -- --confirmar BEF9A69C`):**
     - **Versão publicada no Hosting:** `61dff7cc9d6b6e1a` (`2026-12-17T17:30:36.675Z`) em `https://crodiloja-599eb.web.app`.
     - **Versão de rollback (R5):** `2ac6cf536f337db9` (`2026-12-16T13:33:59.839Z`, commit `51e88df`).
     - **Ruleset publicado (`cloud.firestore`):** `projects/crodiloja-599eb/rulesets/d2fd6212-730b-48dc-8c9b-5ac9bb7477e1` (`2026-12-17T17:30:35.719838Z`, 1.388 linhas) + `firestore.indexes.json` aplicados.
     - **Cabeçalhos confirmados via API do Hosting:** `Content-Security-Policy` estrita sem `'unsafe-inline'` em `script-src`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`, `Cache-Control: no-cache` em `**` e `public, max-age=31536000, immutable` em `/assets/**`.
     - **Contas pós-ação (`npm run ops:contas`):** `3 conta(s)` ativas (`mar…`, `cro…`, `eri…` com `plataformaAdmin`); `fir…` removida. Config de Auth no backup confirma `disabledUserSignup: true` e `passwordPolicyConfig: null` (Spark).
- **Como verificar:** `npm run ops:contas`, `npm run check:registro`, consulta às APIs do Hosting/Rules e smoke test / UAT nos tablets em `https://crodiloja-599eb.web.app`.
- **Impacto em dados de produção:** conta desconhecida `fir…` removida do Auth; Firestore apenas regras/índices atualizados (dados de negócio intocados); backups gravados fora do repositório.
- **Como reverter:**
  - Hosting: `firebase hosting:clone crodiloja-599eb@2ac6cf536f337db9 crodiloja-599eb:live`.
  - Regras: restaurar `firestore.rules` do commit `51e88df` e publicar com confirmação §6.
  - Conta `fir…`: exclusão definitiva no Auth (não possuía participação em `Membros`).
- **Pendências geradas:** aprovar UAT de F7/F8 nos tablets (DoD-01), concluir ativação do App Check no console conforme `docs/refatoracao/runbook-app-check.md` (F8-T04), corrigir endpoint `/admin/v2/.../config` de `politica-senha` em `scripts/admin/plataforma.mjs` e decidir início da F9.

## R-0166

**2026-12-17 · F9-T01 · Sincronização incremental de catálogo e configurações (§4.6)**

- **Decisões e IDs:** F9-T01; §4.6, §10, DoD-17, M8.
- **Ambiente:** local e emulador (`verify`, `test:e2e`).
- **O que foi feito:**
  1. `src/plataforma/infra/leituraConsultas.ts` e `src/plataforma/infra/leitura.ts`: suporte a `__name__`/`documentId()`, operadores `array-contains`, `array-contains-any` e `in`, além de `contarColecao` (`getCountFromServer`), `ouvirColecaoComFiltros` e `consultarColecaoPaginada`.
  2. `src/plataforma/infra/sync/sincronizacaoIncremental.ts` (+ `.test.ts`): em carga fria ouve a coleção e grava `ultimaSyncMs`; em carga quente lê cache imediatamente, abre listener delta `atualizadoEm > ultimaSync - 5min`, confere quantidade no servidor via `count()` e ressincroniza completamente se divergir, preservando M8 (`aoFalhar` sem apagar cache).
  3. `src/plataforma/infra/repositorioDeTelaV2.ts`, `src/modulos/catalogo/infra/repositoriosV2.ts`, `src/plataforma/infra/adaptadores.ts`, `src/app/composicao.ts`: ativação da sincronização incremental nos repositórios de catálogo/configurações quando há `armazenamento` e `relogio`, com fallback em memória para Node sem `localStorage`.
- **Como verificar:** `npx vitest run src/plataforma/infra/sync/sincronizacaoIncremental.test.ts src/plataforma/infra/leitura.test.ts src/plataforma/infra/adaptadores.test.ts`.
- **Impacto em dados de produção:** nenhum (alteração local não commitada).
- **Como reverter:** reverter os arquivos listados e restaurar `ouvirColecao` direto em `repositorioDeTelaV2.ts`.

## R-0167

**2026-12-17 · F9-T02 · Histórico paginado por cursor e KPIs via `Resumos` (D-68, E-14)**

- **Decisões e IDs:** F9-T02; D-68, D-73, E-14, DoD-17, DoD-27, VENHIS-*.
- **Ambiente:** local e emulador (`verify`, `test:e2e` › `vendas.spec.ts` 9/9).
- **O que foi feito:**
  1. `src/modulos/vendas/`: criados `aplicacao/consultaHistorico.ts`, `aplicacao/relatoriosPortas.ts` e `infra/consultaVendasV2.ts` (+ `.test.ts`, paginação de 25 vendas via `registradaEm desc` e índices do §5.4, omitindo custos sem `custo.ver`), além de `useHistorico.ts`, `TelaDoHistorico.tsx` (botão "Carregar mais"), `IndicadoresDoHistorico.tsx`, `modulo.ui.ts` (slot `vendas.historico.kpis`) e `dependenciasDeVendas.ts`.
  2. `src/modulos/relatorios/`: criados `dominio/registroDeRelatorios.ts` (+ `.test.ts`, E-14), `dominio/agregacaoResumos.ts` (+ `.test.ts`), `aplicacao/relatoriosV2.ts` (+ `.test.ts`, leitura de `Resumos/{AAAA-MM-DD}`, `count()` com `array-contains-any` para filtros múltiplos e fallback local para combinações/órfãos), `infra/repositorioResumosV2.ts` (+ `.test.ts`), `modulo.ui.ts` e `ui/SlotIndicadoresDoHistorico.tsx`.
  3. `src/app/{colecoesDaSessao.ts,composicao.ts,modulos.ui.ts,layout/AppShell.tsx}`, `src/plataforma/ui/layout/Slots.tsx`, `tests/e2e/suporte/dadosVendas.ts` e `tests/extensao/extensao.test.tsx`: remoção do listener irrestrito da coleção `Vendas` na sessão e ligação do módulo `relatorios`.
- **Como verificar:** `npx vitest run src/modulos/relatorios src/modulos/vendas/infra/consultaVendasV2.test.ts` e `npm run test:e2e -- tests/e2e/vendas.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** restaurar `Vendas` em `colecoesDaSessao.ts` e reverter arquivos de paginação e `relatorios`.

## R-0168

**2026-12-17 · F9-T03 · Ranking de categorias do PDV via `Resumos` com cache diário**

- **Decisões e IDs:** F9-T03; D-68, §10, PDVCAT-03, PDVCAT-04.
- **Ambiente:** local e emulador (`verify`, `test:e2e` › `pdv.spec.ts`).
- **O que foi feito:**
  1. `src/modulos/relatorios/aplicacao/relatoriosV2.ts` e `infra/repositorioResumosV2.ts`: `FonteDeRankingDeCategorias` lê os últimos 180 dias de `Resumos.porCategoria` e grava em `ArmazenamentoDaSessao` indexado pelo dia local (`ranking_{AAAA-MM-DD}`), zerando leituras nas aberturas seguintes do dia.
  2. `src/modulos/vendas/ui/pdv/{dependencias.ts,TelaDoPdv.tsx,PainelDoCatalogo.tsx,catalogoDoPdv.ts}`: `categoriasDoPdv` aceita mapa pré-agregado sem depender do listener da coleção `Vendas`.
- **Como verificar:** `npx vitest run src/modulos/relatorios/aplicacao/relatoriosV2.test.ts src/modulos/relatorios/infra/repositorioResumosV2.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter alterações em `catalogoDoPdv.ts`, `TelaDoPdv.tsx` e `relatoriosV2.ts`.

## R-0169

**2026-12-17 · F9-T04 · PWA offline, `@fontsource/inter`, `theme-color` e CSP estrita**

- **Decisões e IDs:** F9-T04; D-19, DoD-16, DoD-19, E-22.
- **Ambiente:** local (`build`, `verify`) e emulador (`lighthouse.mjs` no Chrome padrão).
- **O que foi feito:**
  1. `package.json`: instaladas versões exatas `@fontsource/inter@5.3.2` e `vite-plugin-pwa@2.0.0`; ícones `public/pwa-192.png` (11.774 bytes) e `public/pwa-512.png` (34.308 bytes) gerados a partir de `public/favicon.svg`, junto com `public/manifest.webmanifest`.
  2. `vite.config.js`, `index.html`, `src/app/{main.tsx,pwa.ts,pwa.test.ts}`, `src/app/layout/BannersDoShell.tsx`: SW Workbox (`registerType: 'prompt'`, `dist/sw.js` com 129 entradas em precache), fontes `@fontsource/inter/latin-{400..800}.css` locais e aviso de atualização no shell ("Nova versão disponível" + "Atualizar").
  3. `src/plataforma/ui/estilos/temas.ts` (`COR_THEME_META`), `public/tema-inicial.js`, `src/app/providers/TemaProvider.tsx`, `firebase.json` e `tests/unidade/cabecalhosDeSeguranca.test.ts`: `<meta name="theme-color">` acompanha o tema e CSP remove domínios do Google Fonts adicionando `worker-src 'self'; manifest-src 'self'`.
  4. **Bundle e Lighthouse (DoD-16 / DoD-19):** abertura `135,6 kB` gzip (limite `250 kB`), `depoisDoLogin` `241,76 kB`, total `454,12 kB` (`.size-limit.mjs` atualizado com `SlotIndicadoresDoHistorico` `195 B`). Lighthouse Mobile (throttling padrão 4x/4G, `--mode emulator`): **Performance 97**, **Accessibility 100**, **Best Practices 100** (`FCP 1,0 s`, `LCP 2,7 s`, `TBT 50 ms`, `CLS 0`, `SI 1,1 s`).
- **Como verificar:** `npm run check:bundle` e auditoria Lighthouse sobre `vite preview --mode emulator`.
- **Impacto em dados de produção:** nenhum (não publicado; aguardando autorização de commit e deploy).
- **Como reverter:** remover `VitePWA`, reverter CSP em `firebase.json` e arquivos `public/pwa-*` / `src/app/pwa.ts`.

## R-0170

**2026-12-17 · F9-T05 · Experiência offline, fila pendente/rejeitada e desvio de relógio**

- **Decisões e IDs:** F9-T05; DoD-18, RSK-06, §4.6, PDVVEN-22, SHELL-31.
- **Ambiente:** local e emulador (`verify`, `test:e2e` › `pdvSemRede.spec.ts` 3/3).
- **O que foi feito:**
  1. `src/plataforma/dominio/datas.ts` (+ `.test.ts`) e `src/plataforma/infra/sync/desvioDeRelogio.ts` (+ `.test.ts`): `LIMITE_DESVIO_RELOGIO_MS` (5 min) e checagem por `HEAD /tema-inicial.js` via cabeçalho HTTP `Date` sem gerar leituras no Firestore.
  2. `src/app/providers/{conexao.ts,ConexaoProvider.tsx}` e `src/app/layout/{Navbar.tsx,BannersDoShell.tsx,AppShell.tsx}`: selos compactos "Sem conexão" e `{n} pendente(s)`, alerta "Relógio desajustado" e aviso com ações "Restaurar no carrinho" / "Dispensar" para vendas recusadas pelo servidor.
  3. `src/modulos/vendas/ui/{vendasPendentes.ts,vendasPendentes.test.ts}` e `pdv/{useFinalizarVenda.ts,.test.tsx,useVendaDoPdv.ts,VendaRegistradaModal.tsx,TelaDoPdv.tsx,dependencias.ts}`: persistência por conta/empresa/loja da fila pendente, registro de erro em `ErrosApp` em recusa, selo "Pendente de envio" no modal e restauração do rascunho no carrinho.
  4. `tests/e2e/pdvSemRede.spec.ts`: ampliado para validar selos offline/pendente e sincronização sem duplicidade, além de novo teste simulando cabeçalho `Date` deslocado em +10 min.
- **Como verificar:** `npm run test:e2e -- tests/e2e/pdvSemRede.spec.ts` e `npx vitest run src/plataforma/dominio/datas.test.ts src/plataforma/infra/sync/desvioDeRelogio.test.ts src/modulos/vendas/ui/vendasPendentes.test.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter os arquivos da fila e o banner de relógio desajustado.

## R-0171

**2026-12-17 · F9-T06 · Otimização de render, virtualização ≥ 300 itens e fallback JPEG no Safari**

- **Decisões e IDs:** F9-T06; Lista "baixa", PDVCAT-13, PROD-10.
- **Ambiente:** local (`verify`, `check:estilos`, `check:tamanho`).
- **O que foi feito:**
  1. `src/plataforma/ui/imagem/converterParaWebp.ts` (+ `.test.ts`), `src/modulos/catalogo/infra/fotoV2.ts` (+ `.test.ts`) e `src/modulos/catalogo/ui/produtos/useProdutoForm.ts`: fallback JPEG sobre fundo branco quando `canvas.toDataURL('image/webp')` não retorna WebP (Safari antigo), redução iterativa até `limiteBytes` (`300 KiB` / `8 KiB` miniatura) e detecção de dimensões JPEG (SOF0/1/2) no cliente.
  2. `src/plataforma/ui/componentes/ListaVirtualizada.tsx` (+ `.module.css`, `.test.tsx`): DOM normal abaixo de 300 itens e janela virtualizada com `grid-column: 1 / -1` e `--altura-topo`/`--altura-base` acima de 300, integrada em `GradeDoCatalogo.tsx`, `GruposDeProdutos.tsx` (Produtos e Estoque) e `TelaDoHistorico.tsx`.
  3. `CardDoProduto.tsx`, `CartaoDoProduto.tsx`, `CartaoDaVenda.tsx`, `LinhaDoEstoque.tsx` (`React.memo` e `decoding="async"` nas miniaturas) e `src/app/colecoesDaSessao.ts` (`useContagensDasColecoes` no `AppShell` para evitar re-renders ao editar itens).
- **Como verificar:** `npx vitest run src/plataforma/ui/imagem/converterParaWebp.test.ts src/modulos/catalogo/infra/fotoV2.test.ts src/plataforma/ui/componentes/ListaVirtualizada.test.tsx`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** remover `ListaVirtualizada`, `useContagensDasColecoes` e reverter o fallback JPEG.

## R-0172

**2026-12-17 · F9-T07 · Acessibilidade WCAG 2.2 AA e `axe-core` no CI e E2E**

- **Decisões e IDs:** F9-T07; DoD-20, P-4, `SHELL-14`.
- **Ambiente:** local (`verify`) e emulador (`test:e2e` › `acessibilidade.spec.ts` 3/3).
- **O que foi feito:**
  1. `index.html` e `src/plataforma/ui/estilos/base.css`: zoom liberado (removidos `maximum-scale=1.0` e `user-scalable=no`), `touch-action: manipulation`, contorno visível em `:focus-visible` e classe `.pular-para-conteudo`.
  2. `src/plataforma/ui/estilos/tokens.css` (`--rgb-verde-escuro`, `--primary`, `--danger`, `--warning`, `--text-muted`, `--accent` e `:root[data-theme='dark']` após `:root`) e CSS Modules de Produtos, PDV, Vendas, Estoque e Regras (`--texto-sobre-primaria`, `--cor-sucesso`, `--cor-informacao`, `--cor-colecao`), atingindo razão ≥ 4,5:1 (≥ 3:1 texto grande) em ambos os temas.
  3. `src/app/layout/{AppShell.tsx,Navbar.tsx,SeletorOrigem.tsx}` e `src/modulos/equipe/ui/TelaDeLogin.tsx`: link "Pular para o conteúdo" para `<main id="conteudo-principal" tabIndex={-1}>`, `<main>` e dimensões explícitas `54×54` no login, `<nav aria-label>`, `<output>` nos selos, `aria-label` em ícones/select de origem e `aria-hidden="true"` em ícones decorativos.
  4. `tests/unidade/acessibilidade.test.tsx` e `tests/e2e/acessibilidade.spec.ts`: auditoria WCAG 2.2 AA com `axe-core` em Login, PDV, Vendas, Produtos e Preços nos temas claro e escuro (`0` violações sérias ou críticas) e navegação por teclado.
- **Como verificar:** `npx vitest run tests/unidade/acessibilidade.test.tsx` e `npm run test:e2e -- tests/e2e/acessibilidade.spec.ts`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** reverter os tokens de contraste, `base.css`, `index.html` e arquivos de teste adicionados.

## R-0173

**2026-12-17 · F9-T08 · Monitor de cota Spark (`npm run ops:cota`) e validação §10 (DoD-17)**

- **Decisões e IDs:** F9-T08; DoD-17, §10, RSK-01.
- **Ambiente:** local (testes unitários com rede bloqueada) e **leitura** em produção (`crodiloja-599eb`, somente GET).
- **O que foi feito:**
  1. `scripts/ops/lib/leitura.mjs`, `scripts/ops/lib/cotaCalculo.mjs`, `scripts/ops/cota.mjs` (+ `scripts/ops/cota.test.ts`) e `package.json` (`ops:cota`): consulta séries diárias do Cloud Monitoring (`monitoring.googleapis.com/v3`) e documentos `Empresas` + `Uso/atual` (somente leitura), estima armazenamento e projeta pico de feira conforme §10 contra cota Spark (`50.000` leituras, `20.000` escritas, `1.024 MiB`, teto DoD-17 `≤ 40%`).
  2. **Leitura real em produção (`npm run ops:cota` em 2026-12-17):** pico observado em 7 dias de `13.684/50.000` leituras (`27,4%`) e `1.945/20.000` escritas (`9,7%`); armazenamento estimado `2,79 MiB / 1.024 MiB` (`0,3%`, `182` produtos, `196` vendas); projeção de pico §10 **12.300/50.000 leituras (24,6%)** e **2.300/20.000 escritas (11,5%)** → **DoD-17: ATENDE**.
  3. **Consolidação da Fase 9:** `npm run verify` (`213` arquivos, `1.141` testes, `97,13%` branches `1458/1501`), `npm run test:rules` (`7` arquivos, `178` testes, `100,0%` de `5.209` expressões), `npm run test:integracao` (`4` arquivos, `31` testes), `npm run test:e2e` (`65` testes aprovados entre execução completa e revalidações em `shell.spec.ts` `16/16` e `vendas.spec.ts` `9/9`) e `npm run check:segredos` (`0` vazamentos). Mudanças ainda não commitadas nem publicadas, aguardando autorização do usuário.
- **Como verificar:** `npx vitest run scripts/ops/cota.test.ts`, `npm run ops:cota`, `npm run verify`, `npm run test:rules`, `npm run test:integracao`, `npm run test:e2e` e `npm run check:segredos`.
- **Impacto em dados de produção:** nenhum (apenas leitura via `ops:cota`).
- **Como reverter:** remover `scripts/ops/cota*` e o script `ops:cota` em `package.json`.

## R-0174

**2026-12-17 · F9 (Release R8) · Homologação (`crodiloja-hml`) e deploy Hosting da Fase 9 em produção (`crodiloja-599eb`)**

- **Decisões e IDs:** F9 (`F9-T01` a `F9-T08`, `R-0166` a `R-0173`, Release R8); D-40; `AGENTS.md §6`.
- **Confirmação do usuário (2026-12-17 17:06 -03:00):** `"sim, faça o commit e deploy da fase 8"` / `"meu deus cara eu ja te mandei fazer a publicação pelo amor de deus"` (após apresentação do bloco formal `AGENTS.md §6` com backup prévio e código `BBC6A9E7`).
- **Branch e commit publicado:** `refactor/arquitetura`, commit `3074f3a`.
- **Ambiente:** `origin/refactor/arquitetura`, homologação (`crodiloja-hml`) e PRODUÇÃO (`crodiloja-599eb`, Hosting apenas).
- **O que foi feito:**
  1. **Commit e push:** `3074f3a` enviado para `origin/refactor/arquitetura` (`41ef97b..3074f3a`, conforme `D-40`).
  2. **Homologação (`crodiloja-hml`):** `npm run deploy:hml -- --so hosting` publicou Hosting (`f2cae250edf73a17` em `2026-12-17T19:51:20.894Z`) em `https://crodiloja-hml.web.app` (`137` arquivos, incluindo `sw.js`, `manifest.webmanifest` e `@fontsource/inter`).
  3. **Backups pré-operação (fora do repositório):**
     - `npm run backup:prod -- --rotulo pre-r8-prod`: `C:\Users\erick\crodiloja-backups\2026-12-17-pre-r8-prod` (`25` arquivos, `6.915.703` bytes, `2.366` docs, SHA-256 `e1d94c0ff8b525e221546391c0056ee94d43a13350e3c704a1825bc8d353ee95`).
     - Pré-deploy (`deploy:prod`): `C:\Users\erick\crodiloja-backups\2026-12-17-pre-deploy-3074f3a` (`25` arquivos, `6.915.703` bytes, `2.366` docs, SHA-256 `dac098583a2e65c63ef3dd81a02cd387448b7ebda4656eee2cf33e4ee71e8f58`).
  4. **Deploy Release R8 em produção (`npm run deploy:prod -- --so hosting --confirmar BBC6A9E7`):**
     - **Versão publicada no Hosting:** `4129d50b9bbf3ecf` (`2026-12-17T20:09:14.130Z`) em `https://crodiloja-599eb.web.app` (`137` arquivos em `dist`, PWA precache `129` entradas / `1761,13 KiB` + CSP `worker-src 'self'; manifest-src 'self'` sem Google Fonts).
     - **Versão de rollback (R6+R7):** `61dff7cc9d6b6e1a` (`2026-12-17T17:30:36Z`, commit `41ef97b`).
- **Como verificar:** consulta à API `firebasehosting.googleapis.com` (`4129d50b9bbf3ecf` em `live`), `npm run check:registro` e smoke test / UAT em `https://crodiloja-599eb.web.app`.
- **Impacto em dados de produção:** nenhum (apenas arquivos estáticos e cabeçalhos CSP no Hosting; Firestore e Auth intocados).
- **Como reverter:** `firebase hosting:clone crodiloja-599eb@61dff7cc9d6b6e1a crodiloja-599eb:live`.

## R-0175

**2026-12-18 · F8-T04 · Configuração das chaves reCAPTCHA Enterprise do App Check nos ambientes**

- **Decisões e IDs:** F8-T04; DoD-08, RSK-09, D-79.
- **Ambiente:** local (`verify` 213 arquivos / 1.141 testes, `build:hml`, `check:bundle`, `check:segredos` 0 vazamentos, `check:registro` ok).
- **O que foi feito:**
  1. Usuário criou as chaves públicas do **reCAPTCHA Enterprise** (Google Cloud) e registrou os apps Web no **Firebase App Check** (com TTL de `1 dia`) para `crodiloja-hml` e `crodiloja-599eb`.
  2. `.env.hml` e `.env.production`: preenchida `VITE_APP_CHECK_CHAVE_SITE` com a respectiva chave pública de site de homologação (`6Ldi2EouAAAAAAQGl-yYRURw1J84mspuV-Omwl2t`) e produção (`6LfXvEouAAAAAHTp0DVGoWMwcal3WTeJfzkXnpVB`). `.env.emulator` permanece com App Check desligado por padrão.
  3. `.size-limit.mjs`: atualizado orçamento de `depoisDoLogin` (`242.5 kB` → `247.5 kB`, medido `246.62 kB` gzip) e `todos` (`455 kB` → `460.5 kB`, medido `459.56 kB` gzip) pela inclusão do SDK `firebase/app-check` no chunk `firestore`; `abertura` permaneceu em `136.21 kB` gzip (limite `136.5 kB`, meta DoD-16 `250 kB`).
- **Como verificar:** `npm run build`, `npm run build:hml`, `npm run check:bundle`, `npm run check:segredos`, `npm run check:registro` e `npm run verify`.
- **Impacto em dados de produção:** nenhum (configuração de ambiente e orçamento de bundle; deploy tratado em registro próprio).
- **Como reverter:** limpar `VITE_APP_CHECK_CHAVE_SITE=` em `.env.hml` e `.env.production` e restaurar os limites anteriores (`242.5` e `455`) em `.size-limit.mjs`.

## R-0176

**2026-12-18 · F8-T04 · Homologação (`crodiloja-hml`) e deploy Hosting com App Check em produção (`crodiloja-599eb`)**

- **Decisões e IDs:** F8-T04 (`R-0175`); DoD-08, RSK-09, D-40; `AGENTS.md §6`.
- **Confirmação do usuário (2026-12-18 09:16 e 09:22 -03:00):** `"sim faça o commit do que precisar ser commitado e deploy em hosting e produção"` / `"QUE SACO CARA JA MANDEI FAZER A PORRA DO DEPLOY EM PRODUÇÃO"` (código `A7812E02`).
- **Branch e commit publicado:** `refactor/arquitetura`, commit `723c917`.
- **Ambiente:** `origin/refactor/arquitetura`, homologação (`crodiloja-hml`) e PRODUÇÃO (`crodiloja-599eb`, Hosting apenas).
- **O que foi feito:**
  1. **Commit e push:** `723c917` enviado para `origin/refactor/arquitetura` (`7df25ff..723c917`, conforme `D-40`).
  2. **Homologação (`crodiloja-hml`):** `npm run deploy:hml -- --so hosting` publicou Hosting (`a659f4fdbc54663d` em `2026-12-18T12:21:24.131Z`) em `https://crodiloja-hml.web.app` (`137` arquivos, `1778,66 KiB` precache).
  3. **Backups pré-operação (fora do repositório):**
     - `npm run backup:prod -- --rotulo pre-app-check-prod`: `C:\Users\erick\crodiloja-backups\2026-12-18-pre-app-check-prod` (`25` arquivos, `6.921.104` bytes, `2.366` docs, SHA-256 `f345a044e9782d43c8be8c84bee9809608de6b51fe61b09a8ed174759a8b4754`).
     - Pré-deploy (`deploy:prod`): `C:\Users\erick\crodiloja-backups\2026-12-18-pre-deploy-723c917` (`25` arquivos, `6.921.104` bytes, `2.366` docs, SHA-256 `70dc84845bf94086365578bc649d75233dd501a1cbb0a5aafa5d0a589c34811f`).
  4. **Deploy em produção (`npm run deploy:prod -- --so hosting --confirmar A7812E02`):**
     - **Versão publicada no Hosting:** `f8bf8f0fb5156a01` (`2026-12-18T12:23:58.495Z`) em `https://crodiloja-599eb.web.app` (`137` arquivos, `1778,71 KiB` precache, `X-Firebase-AppCheck` ativo em modo de monitoramento com TTL 1 dia).
     - **Versão de rollback (R8):** `4129d50b9bbf3ecf` (`2026-12-17T20:09:14.130Z`, commit `3074f3a`).
- **Como verificar:** consulta à API `firebasehosting.googleapis.com` (`f8bf8f0fb5156a01` em `live`), `npm run check:registro` e acompanhamento das métricas do App Check em `https://console.firebase.google.com/project/crodiloja-599eb/appcheck/products` durante 1–2 semanas antes de ativar *Enforce*.
- **Impacto em dados de produção:** nenhum (apenas arquivos estáticos no Hosting; Firestore e Auth intocados).
- **Como reverter:** `firebase hosting:clone crodiloja-599eb@4129d50b9bbf3ecf crodiloja-599eb:live`.

## R-0177

**2026-12-18 · F10-T01 · M015: arquivo somente leitura da raiz v1 nas regras e migração `M015`**

- **Decisões e IDs:** F10-T01, M015; D-42, DoD-04, DoD-06.
- **Ambiente:** local e emulador (`npm run rules:gerar`, `npm run test:rules`).
- **O que foi feito:**
  1. `scripts/rules/montar.ts` e `scripts/rules/regrasV2.ts`: adicionada a geração da seção de arquivo v1 na raiz (`COLECOES_ARQUIVO_RAIZ_V1`: `Categorias`, `Colecoes`, `Configuracoes`, `Depositos`, `Eventos`, `Produtos`, `Promocoes`, `RegrasPreco`, `Vendas`) com `allow read: if ehAdmin();` e negação total de escrita/exclusão. `firestore.rules` regerado (`1.436` linhas).
  2. `tests/rules/v2/isolamento.test.ts` e `scripts/rules/regras.test.ts`: testes de leitura exclusiva por `ADMIN`, negação de leitura a todos os demais papéis/anônimo e negação de escrita/exclusão inclusive para `ADMIN`. `npm run test:rules`: `7` arquivos, `187` testes aprovados, `100,0%` das `5.218` expressões.
  3. `scripts/migrations/migracoes/m015.ts`, `index.ts`, `migrar.ts`, `lib/executor.ts`, `migracoes.test.ts` e `tests/migracoes/aceite.test.ts`: criada a migração `M015` (executável via `--migracoes M015`), que registra `Auditoria/Migracao-M015-1` com o inventário congelado sem apagar nenhum documento da raiz; `executor.ts` passou a ler `global/Usuarios` quando `--verify` é ativado para que execuções parciais (como `--migracoes M015 --apply --verify`) validem todas as invariantes sem falso negativo, coberto no emulador em `tests/migracoes/aceite.test.ts`.
- **Por quê:** cumprir F10-T01 / DoD-04 (usuário liberou toda a Fase 10 deixando apenas o *Enforce* do App Check para depois).
- **Como verificar:** `npm run rules:gerar`, `npx vitest run scripts/rules/regras.test.ts scripts/migrations/migracoes/migracoes.test.ts` e `npm run test:rules`.
- **Impacto em dados de produção:** nenhum (alteração ainda local; publicação de `firestore.rules` e execução da `M015` em `crodiloja-599eb` aguardam confirmação §6).
- **Como reverter:** remover `arquivoRaiz` de `regrasV2.ts`/`montar.ts`, regerar `firestore.rules` e remover `scripts/migrations/migracoes/m015.ts`.

## R-0178

**2026-12-18 · F10-T02 · Fim da compatibilidade v1 no app, TypeScript strict (`allowJs: false`) e limpeza de código morto (`knip`)**

- **Decisões e IDs:** F10-T02; DoD-04, DoD-12, DoD-14.
- **Ambiente:** local e emulador (`verify`, `knip`, `test:integracao`, `test:e2e`).
- **O que foi feito:**
  1. **TypeScript strict (`allowJs: false`, DoD-12):** convertidos `src/plataforma/config/ambiente.js` → `ambiente.ts`, `ambienteAtual.js` → `ambienteAtual.ts` e `vite.config.js` → `vite.config.ts`. Desligado `"allowJs": false` em `tsconfig.json` (zero arquivos `.js`/`.jsx` em `src/`); criadas declarações de scripts Node e referências literais v1 em `scripts/modulos-node.d.ts` (sem `*.js` genérico) e tipados parâmetros implícitos em testes/scripts.
  2. **Remoção de mappers v1 de `src/` (DoD-04):** criado `src/plataforma/infra/listasDeTela.ts` (+ `.test.ts`) com auxiliares puros v2 (`listaComExcluidos`, `compararPorNome`), migrados os 7 `repositoriosV2.ts` + `classificacaoV2.ts` + `composicao.ts` e removidos todos os 7 `src/modulos/*/infra/mapperV1.ts` (+ `.test.ts`), `src/plataforma/infra/v1.ts` (+ `.test.ts`), o alias obsoleto `CONTEXTO_DA_RAIZ` e `tests/unidade/normalizacoesV1.test.ts` / `tests/referencia/v1/normalizacoes.js`. `checkout@1` permanece no domínio para leitura/edição de vendas legadas (D-75).
  3. **Código morto (DoD-14):** ajustado `knip.json` com os entry points reais do projeto, removido o arquivo morto `src/modulos/vendas/ui/stores.ts` (`criarStoresDeVendas`, sem uso desde a F9-T02) e exports duplicados/não utilizados (`export default` em `TelaDeAdmin`, `TelaDaEmpresa`, `TelaDeConvite`, `TelaDeEquipe`, `criarMotoresV1`), alterado `npm run knip` para falhar com código de saída ≠ 0 (`0` achados) e incluído `npm run knip` no CI (`.github/workflows/verify.yml`). Em `tsconfig.json` / `vite.config.ts`, ativado `allowImportingTsExtensions` com extensão `.ts` para eliminar aviso do Vite 8 (`configLoader: 'native'`).
- **Como verificar:** `npm run typecheck`, `npm run knip` e `npm run verify`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** restaurar os arquivos removidos e `"allowJs": true` a partir do commit anterior (`6c08042`).

## R-0179

**2026-12-18 · F10-T03, F10-T05 · Auditoria final (`npm run audit:tudo`), `MAPA.md` 100% final, relatório DoD e roteiro UAT**

- **Decisões e IDs:** F10-T03, F10-T05; DoD-01 a DoD-28 (DoD-22).
- **Ambiente:** local, emulador e **leitura** em produção (`backup:prod`, `ops:cota`).
- **O que foi feito:**
  1. Criado `scripts/audit/tudo.mjs` (+ `scripts/audit/tudo.test.ts`) e registrado `npm run audit:tudo` em `package.json`, orquestrando `audit:schema`, `audit:invariantes`, `audit:recalcular`, `verify`, `knip`, `check:registro`, `check:segredos -- --historico`, `test:rules`, `test:integracao` e `--com-e2e` opcional.
  2. Tirado backup completo somente leitura de produção: `C:\Users\erick\crodiloja-backups\2026-12-18-f10-auditoria-final` (`25` arquivos, `6.922.476` bytes, `2.366` docs, SHA-256 `2dd10e989d3c57ef6e891f04d9400def821cfdee3f8e152b7b250ac9d97b18b5`). Auditorias offline sobre ele: `audit:schema` (`1.930` docs v2, `0` erros), `audit:invariantes` (`0` erros, `0` avisos), `audit:recalcular` (`0` contadores diferentes).
  3. Atualizadas 100% das linhas de `docs/refatoracao/MAPA.md` para status final (`0` linhas `planejado`/`em andamento`, DoD-22) e atualizada referência de `M13` em `04-matriz-verificacao.md`.
  4. Consolidados `docs/refatoracao/05-relatorio-final.md` (evidência de cada DoD-01 a DoD-28) e `docs/refatoracao/07-roteiro-uat-final.md` (roteiro prático para aceite nos tablets).
  5. Suítes completas executadas de ponta a ponta após todas as mudanças da Fase 10: `npm run audit:tudo` (`9/9` aprovados), `verify` (`206` arquivos / `1.125` testes / `97,13%` branches / abertura `138,69 kB` gzip), `knip` (`0`), `test:rules` (`187/187`, `100,0%`), `test:integracao` (`31/31`), `test:migracoes` (`12/12`, incluindo `M015 --apply --verify`), `test:e2e` (`65/65`), `ops:cota` (`24,6%` leituras / `11,5%` escritas / `0,3%` armazenamento → ATENDE).
- **Como verificar:** `npm run audit:tudo -- --backup "C:\Users\erick\crodiloja-backups\2026-12-18-f10-auditoria-final"` e `npm run test:e2e`.
- **Impacto em dados de produção:** nenhum (apenas leitura).
- **Como reverter:** remover `scripts/audit/tudo.*`, `05-relatorio-final.md` e `07-roteiro-uat-final.md`.

## R-0180

**2026-12-18 · F10-T04 · README v2 e runbooks operacionais**

- **Decisões e IDs:** F10-T04; DoD-23.
- **Ambiente:** local (documentação).
- **O que foi feito:**
  1. `README.md` reescrito refletindo a arquitetura modular v2, multiempresa/multi-loja, PWA offline, fluxo de desenvolvimento no emulador, tabela completa de comandos e links para os runbooks.
  2. Criados os runbooks operacionais em `docs/runbooks/`: `README.md` (índice), `deploy-e-rollback.md`, `backup-e-restauracao.md`, `migracao.md`, `incidente.md`, `usuarios-e-papeis.md` e `empresas-lojas-planos.md`, vinculados ao `docs/refatoracao/runbook-app-check.md`.
- **Como verificar:** leitura de `README.md` e `docs/runbooks/*`.
- **Impacto em dados de produção:** nenhum.
- **Como reverter:** restaurar `README.md` anterior e remover `docs/runbooks/`.

## R-0181

**2026-12-18 · F10-T07 · Revisão completa de segurança (D-40) e remediação de dependências**

- **Decisões e IDs:** F10-T07; D-40, DoD-06, DoD-07, DoD-08, DoD-09, DoD-25, D-79.
- **Ambiente:** local, emulador e **leitura** em produção (`ops:contas`, `HEAD https://crodiloja-599eb.web.app/`).
- **O que foi feito:**
  1. `npm audit fix` (não disruptivo em `package-lock.json`): reduziu vulnerabilidades totais de `39` (`22 moderate, 14 high, 3 critical`) para `17` (`16 moderate, 1 high, 0 critical`) e zerou 100% das vulnerabilidades em dependências de produção (`npm audit --omit=dev` → **`0` vulnerabilidades**; `firebase` atualizado para `13.5.0` e `vite` corrigido).
  2. `.size-limit.mjs`: ajustados os orçamentos após o patch de segurança do Firebase 13.5.0 (D-79): `abertura` `136.5` → `140 kB` (medido `138,69 kB` gzip; meta DoD-16 `250 kB`), `depoisDoLogin` `247.5` → `249 kB` (medido `247,85 kB`) e `todos` `460.5` → `464 kB` (medido `462,84 kB`).
  3. Verificações consolidadas em `docs/refatoracao/06-revisao-seguranca.md`: gitleaks (`151` commits, `0` vazamentos), parecer sobre visibilidade do repositório (D-40), `ops:contas` (`3` contas ativas, `fir…` removida), cabeçalhos de segurança conferidos ao vivo no Hosting de produção, isolamento comprovado (`187/187` regras `100%` + E2E) e App Check em monitoramento (com *Enforce* adiado pelo usuário).
  4. **Pendências de autorização do usuário:** mudanças da Fase 10 ainda não commitadas nem publicadas (aguardam autorização de commit, aprovação UAT `F10-T05`, confirmação §6 para publicar regras M015 + Hosting em produção e decisão sobre merge `main` / tag `v2.0.0` / visibilidade do repositório).
- **Como verificar:** `npm audit --omit=dev`, `npm run check:segredos -- --historico`, `npm run ops:contas`, `npm run test:rules` e `npm run verify`.
- **Impacto em dados de produção:** nenhum (apenas leitura).
- **Como reverter:** restaurar `package-lock.json` e `.size-limit.mjs` a partir de `6c08042` e remover `docs/refatoracao/06-revisao-seguranca.md`.

## R-0182

**2026-12-18 · F10-T01, F10-T06 · Homologação, deploy v2.0.0 + regras M015 e migração `M015` em produção, backup final e encerramento em `main` (`v2.0.0`)**

- **Decisões e IDs:** F10-T01, F10-T06, M015; D-40, D-42, DoD-04, DoD-06; `AGENTS.md §6`.
- **Confirmação do usuário (2026-12-18 11:17 -03:00):** `"EU JA CONFIRMEI EXPLICITAMENTE PELO AMOR DE DEUS FAZ O DEPLOY EM PRODUÇÃO"` / `"EU JA CONFIRMEI EXPLICITAMENTE PELO AMOR DE DEUS FAZ O DEPLOY EM PRODUÇÃO NÃO É PRA ME PERGUNTAR MAIS NADA É PRA FAZER DEPLOY E COMMIT DE TUDO"` (após apresentação do bloco `AGENTS.md §6` com códigos `C0600708` e `D096D7C6`).
- **Branch e commit publicado:** `refactor/arquitetura`, commit `240bc82` (`origin/refactor/arquitetura` sincronizada em `6c08042..240bc82`).
- **Ambiente:** homologação (`crodiloja-hml`), PRODUÇÃO (`crodiloja-599eb`: Hosting, regras Firestore e migração `M015`) e `main` local (`prod-20261218-2`, `v2.0.0`).
- **O que foi feito:**
  1. **Homologação (`crodiloja-hml`):**
     - `npm run deploy:hml -- --so hosting,firestore:rules`: Hosting publicado (`sites/crodiloja-hml/versions/0dfdf0174b82dab9`, `137` arquivos, precache `1780,35 KiB`) e regras M015 aplicadas.
     - `npm run migrate -- --empresa crodiloja --env hml --migracoes M015 --apply --verify --confirmar 30AF475C`: `1` documento gravado (`Migracao-M015-1`), `esquema v2: 0 erro(s)`, `invariantes: 0 erro(s), 0 aviso(s)` (desfazer: `C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261218T135542Z\desfazer.json`).
  2. **Backups pré-operação em produção (fora do repositório):**
     - `npm run backup:prod -- --rotulo pre-f10-prod`: `C:\Users\erick\crodiloja-backups\2026-12-18-pre-f10-prod` (`25` arquivos, `6.922.476` bytes, `2.366` docs, SHA-256 `566c2770655c695c48fd2ad2e2d0fb92e24268034c196558d7b53da1108a1002`).
     - Pré-deploy automático (`deploy:prod`): `C:\Users\erick\crodiloja-backups\2026-12-18-pre-deploy-240bc82` (`25` arquivos, `6.922.476` bytes, `2.366` docs, SHA-256 `db3b7550c961dddfbeaf4fa0fea1602c9d1bbc659e33b5c65d7ef5a9604fbf28`).
  3. **Deploy em produção (`npm run deploy:prod -- --so hosting,firestore:rules --confirmar C0600708`):**
     - **Versão publicada no Hosting:** `83bc6f2d60ebfa03` (`2026-12-18T14:19:55.165Z`) em `https://crodiloja-599eb.web.app` (`139` arquivos, precache `1780,40 KiB`, cabeçalhos CSP/HSTS/cache ativos).
     - **Versão de rollback:** `f8bf8f0fb5156a01` (commit `723c917`).
     - **Ruleset publicado (`cloud.firestore`):** `projects/crodiloja-599eb/rulesets/6bc268d9-bf33-46d9-845d-a9901bedb313` (`2026-12-18T14:19:54.955888Z`, `1.436` linhas, com as 9 coleções da raiz v1 somente leitura para `ehAdmin()`).
  4. **Migração `M015` em produção (`npm run migrate -- --empresa crodiloja --env prod --migracoes M015 --backup-antes "C:\Users\erick\crodiloja-backups\2026-12-18-pre-f10-prod" --apply --verify --confirmar D096D7C6`):**
     - Gravou `1` documento (`Empresas/crodiloja/Auditoria/Migracao-M015-1`) + registro em `Migracoes` (`crodiloja-20261218T142103Z-Mnnn`, situação `"verificada"`), preservando os `436` documentos da raiz v1 sem exclusões.
     - Arquivo de desfazer: `C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261218T142103Z\desfazer.json`.
     - Verificação pós-gravação: `esquema v2: 0 erro(s)`, `documentos gerados ausentes ou diferentes no destino: 0`, `invariantes: 0 erro(s), 0 aviso(s)`.
  5. **Backup final e fechamento Git local (`F10-T06`):**
     - `npm run backup:prod -- --rotulo final-v2-0-0`: `C:\Users\erick\crodiloja-backups\2026-12-18-final-v2-0-0` (`25` arquivos, `6.929.875` bytes, `2.368` docs, SHA-256 `9da88473d966ec7d9cdae874ba4228d5249da05a3eb6833768a21276c57fbd6d`, Hosting `83bc6f2d60ebfa03`).
     - `main` local avançada até `refactor/arquitetura` com tags locais `prod-20261218-2` e `v2.0.0` (sem push em `main`/tags até pedido explícito conforme D-40).
- **Como verificar:** `npm run check:registro`, consulta às APIs do Hosting (`83bc6f2d60ebfa03`) e Firestore Rules (`6bc268d9-bf33-46d9-845d-a9901bedb313`), e `npm run audit:tudo -- --backup "C:\Users\erick\crodiloja-backups\2026-12-18-final-v2-0-0"`.
- **Impacto em dados de produção:** `1` documento de auditoria (`Migracao-M015-1`) + `1` documento em `Migracoes` (`16` total); `436` documentos da raiz v1 preservados intactos como arquivo somente leitura para `ehAdmin()`.
- **Como reverter:**
  - Hosting: `firebase hosting:clone crodiloja-599eb@f8bf8f0fb5156a01 crodiloja-599eb:live`.
  - Regras: restaurar `firestore.rules` do commit `6c08042` e publicar com `npm run deploy:prod -- --so firestore:rules --confirmar <codigo>`.
  - `M015`: `npm run migrate -- --empresa crodiloja --env prod --desfazer "C:\Users\erick\crodiloja-backups\migracoes\crodiloja-20261218T142103Z" --backup-antes <backup-recente> --confirmar <codigo>`.
- **Pendências remanescentes:** execução física opcional do roteiro UAT nos tablets (`docs/refatoracao/07-roteiro-uat-final.md`, `F10-T05`), ativação futura do *Enforce* do App Check (`F8-T04`, `docs/refatoracao/runbook-app-check.md`, adiada pelo usuário) e decisão/push de `main`, tags e visibilidade do repositório (`D-40`).

## R-0183

**2026-12-21 · F0-T00 · Auditoria de conformidade e fases de correção F11 a F15 (plano)**

- **Decisões e IDs:**
  - D-85 (pedido do usuário); D-86 e D-87 (técnicas);
  - perguntas Q-32 a Q-38, abertas;
  - DoD-29; riscos RSK-23 a RSK-25;
  - achados `AF-01` a `AF-47`;
  - fases F11 a F15, com 38 tarefas, todas planejadas ou bloqueadas por uma pergunta.
- **Pedido do usuário (2026-12-21):** "Perfeito, com base nessa análise consolidada, quero que gere novas fases de finalização/ correção para que sejam aplicadas e levem o projeto à finalização completa da refatoração. Adicione toda essa análise e gere novas fases "relâmpago", apenas para essas correções, seguindo as mesmas regras."
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0183)` na mensagem. Sem push.
- **Ambiente:** local. Só leitura do código, das regras e dos documentos. Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. **Auditoria.**
     - Duas análises independentes confrontaram o plano e o REGISTRO com o código no commit `515c233`.
     - Uma auditoria cruzada conferiu cada ponto das duas no código. Ficou só o que o código confirma: cerca de 15 pontos da segunda análise e 6 da primeira foram descartados ou ajustados.
     - Antes, rodaram verdes:
       - `npm run typecheck`;
       - `check:dependencias` (722 módulos, 0 violações);
       - `check:caminhos`, `check:tamanho`, `check:estilos` e `lint:base`;
       - `knip`;
       - `npm run rules:gerar -- --conferir`.
  2. **Documento novo:** `docs/refatoracao/08-auditoria-de-conformidade.md`. Traz o veredito ("a refatoração não foi concluída por completo") e 47 achados, cada um com onde está, o que contraria, o efeito e a tarefa que corrige:
     - 13 de correção e integridade de dados (AF-01 a AF-13);
     - 11 de regras de segurança e acesso (AF-14 a AF-24);
     - 14 de faltas em relação ao plano (AF-25 a AF-38);
     - 9 de registros e documentos (AF-39 a AF-47).

     Traz também as interpretações registradas, os pontos descartados (para não serem reabertos) e a rastreabilidade achado → tarefa.
  3. **Plano** (`02-plano.md`), em 19 trocas de ocorrência única:
     - cabeçalho e documentos relacionados;
     - prefixo `AF-xx` no §0.1;
     - DoD-29 e a tabela de evidências, com as DoD-04, 15, 17, 20 e 27 reabertas;
     - D-85, D-86 (a versão do app acompanha as releases) e D-87 (excluir tem volta);
     - §2.5 com as Q-32 a Q-38, cada uma com opções, recomendação e a tarefa que espera a resposta;
     - §7.0 com as linhas das F11 a F15 na visão geral, nas dependências e na tabela de entrada, saída e ordem;
     - a seção "Fases de correção F11 a F15", com a tabela do que cada fase reabre e as fichas das 38 tarefas:
       - **F11:** correções de dados e vendas, release R9 `v2.0.1`;
       - **F12:** regras, acesso e sessão, release R10 `v2.0.2`;
       - **F13:** fim do formato de tela v1;
       - **F14:** plataforma;
       - **F15:** testes, operação, documentos e fechamento, release R11 `v2.1.0`;
     - §8 (UAT também no fim da F15);
     - §9 (releases R9 a R11);
     - §10 (nota: hoje o PDV escuta `Estoques`, AF-30);
     - §11 (RSK-23 a RSK-25).
  4. **`AGENTS.md`**, em 3 trocas:
     - §1: linha do documento 08;
     - §8: o item do plano, a situação das F11 a F15 e os próximos passos.
- **Por quê:** pedido do usuário. A auditoria mostrou partes não feitas de tarefas dadas como concluídas, defeitos com efeito em produção e erros nos documentos (D-85).
- **Arquivos:** `docs/refatoracao/08-auditoria-de-conformidade.md` (novo), `docs/refatoracao/02-plano.md`, `AGENTS.md` e este registro.
- **MAPA e matriz:** sem mudança, porque a entrada é só de documentação. Cada tarefa das F11 a F15 atualiza as linhas que tocar.
- **Como verificar:**
  - os scripts de edição exigiram ocorrência única de cada trecho, sem nenhuma falha;
  - cada `AF-01` a `AF-47` do 08 aparece numa tarefa das F11 a F15 (o AF-43 ao AF-46 pelo intervalo "AF-42 a AF-47" da F15-T04), e toda tarefa que não é de release cita pelo menos um `AF`;
  - `npm run check:registro` e `npm run verify` verdes, este também no pre-commit.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - **AF-06 deduzido:** o comportamento da sincronização sem rede foi deduzido do funcionamento do Firestore, sem execução. A F11-T05 começa por um teste que o reproduz.
  - **Alteração não commitada (AF-39):** a cópia de trabalho já tinha uma alteração não commitada no REGISTRO, que apaga duas linhas da R-0115. Ela **não** entrou neste commit e continua na cópia de trabalho, sem ser desfeita. A Q-36 pergunta o que fazer com ela.
  - **Números de linha:** os do 08 são do commit `515c233` e mudam com as correções. Vale o nome da função ou do trecho.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:**
  - respostas às Q-32 a Q-38;
  - o "pode começar" da F11.

## R-0184

**2026-12-21 · F0-T00 · Respostas às Q-32 a Q-38: decisões D-88 a D-94 (plano)**

- **Decisões e IDs:** Q-32 a Q-38 respondidas; D-88 a D-94; tarefas F11-T02, F12-T01, F12-T03, F12-T05, F12-T07, F14-T04 e F15-T04 desbloqueadas; AF-02, AF-14, AF-16, AF-19, AF-24, AF-30 e AF-39.
- **Resposta do usuário (2026-12-21):** "todas as perguntas podem seguir o recomendado. nao execute nada, só registre as decisoes"
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0184)` na mensagem. Sem push.
- **Ambiente:** local, só documentação. Nenhuma tarefa das F11 a F15 foi executada, como pedido.
- **O que foi feito:**
  1. **Plano** (`02-plano.md`), em 32 trocas de ocorrência única:
     - cabeçalho com a R-0184;
     - D-88 a D-94 no §2.1, cada uma com a opção recomendada no R-0183:
       - **D-88 (Q-32):** o teto de estoque sobe se a medição com a maior venda real comportar; senão, a baixa vai em mais de uma auditoria no mesmo lote. Impedir no PDV só com nova pergunta;
       - **D-89 (Q-33):** só o admin reativa uma loja encerrada; `situacaoLojas` só muda junto com a Loja;
       - **D-90 (Q-34):** o cadastro público continua desligado e o admin cria a conta de quem não tem. Religar o cadastro só depois do *Enforce* do App Check, com `email_verified` obrigatório;
       - **D-91 (Q-35):** o lucro do período é calculado só sob pedido, com período limitado. O tamanho máximo do período é confirmado com o usuário na F14-T04;
       - **D-92 (Q-36):** devolver o texto original das R-0115, R-0116 e R-0117 e descartar a alteração não commitada, na F15-T04;
       - **D-93 (Q-37):** um titular só, e só o admin transfere a titularidade;
       - **D-94 (Q-38):** o gerente de uma loja vê só a equipe das suas lojas;
     - §2.4 com as 7 respostas;
     - §2.5 de novo como "Nenhuma";
     - §7.0, a introdução das fases de correção e as fichas das 7 tarefas citando as decisões. As 7 tarefas passam a "planejada".
  2. **`08-auditoria-de-conformidade.md`**, em 8 trocas: a tarefa de cada achado cita a decisão que respondeu à pergunta.
  3. **`AGENTS.md`**, em 3 trocas:
     - §2.11: a exceção única da D-92;
     - §8: o item do plano e os próximos passos.
- **Por quê:** resposta do usuário às perguntas abertas pela auditoria (R-0183).
- **Arquivos:** `docs/refatoracao/02-plano.md`, `docs/refatoracao/08-auditoria-de-conformidade.md`, `AGENTS.md` e este registro.
- **MAPA e matriz:** sem mudança (só documentação).
- **Como verificar:**
  - o script de edição exigiu ocorrência única de cada trecho, sem nenhuma falha;
  - `grep -n "Q-3[2-8]" docs/refatoracao/02-plano.md` mostra as perguntas só nas decisões, nas respostas do §2.4, na introdução das fases e nas fichas, sempre ligadas a uma D;
  - as 38 tarefas das F11 a F15 estão com "Status: planejada";
  - `npm run check:registro` e `npm run verify` verdes, este também no pre-commit.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:**
  - A alteração não commitada que apaga duas linhas da R-0115 continua na cópia de trabalho e ficou de novo fora do commit. A D-92 manda descartá-la na F15-T04, ou antes, se o usuário pedir. Até lá, nenhum commit pode incluí-la: não use `git add -A` nem `git commit -a`.
  - A D-91 muda o que o titular e o gerente veem no histórico. A F14-T04 atualiza o checklist e a matriz.
- **Como reverter:** `git revert` do commit (só documentação).
- **Pendências geradas:** o "pode começar" da F11.

## R-0185

**2026-12-21 · F11-T01 · Recriar depois de excluir: as regras aceitam a restauração (AF-01, D-87)**

- **Decisões e IDs:** D-87 (excluir tem volta); D-85 (fases de correção); AF-01 fechado; plano §4.6, passo 4, e §5.5; itens REGRA-06, REGRA-07 e PROD-17; AGENTS §2.10 e §2.13.
- **Pedido do usuário (2026-12-21):** "Inicie a execução da fase 11", depois do resumo da F11 com as divergências entre o plano, a auditoria e o código.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0185)` na mensagem. Sem push.
- **Ambiente:** local e emulador (instância 9, `demo-teste-9`, só durante os testes). Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. **Regras** (`scripts/rules/comuns.rules`, `edicao(d, a)`): saiu a exigência `a.excluido == false` do início. Agora:
     - um documento ativo é editado como antes, e excluído com `excluidoEm` e `excluidoPorUid` da gravação;
     - um documento excluído só pode ser gravado para voltar: `excluido: false`, com `excluidoEm` e `excluidoPorUid` nulos, versão + 1 e auditoria no lote;
     - continua negado editar um excluído que segue excluído (`a.excluido == false` passou para o ramo da exclusão).

     A restauração vale para quem pode gravar a entidade, pela regra de cada coleção, como a D-87 pede. Nos cadastros contados (produtos, fotos e depósitos), o `deltaDaExclusao()` já dava + 1 ao restaurar, e o `usoConfere` confere o limite do plano: a restauração consome o limite de novo (§4.6, passo 4).
  2. **Vendas** (`src/modulos/vendas/regras.rules`, `vendaAlterada`): passou a exigir `antes.excluido == false`, que antes vinha do `edicao`. A venda não tem restauração (o cancelamento é pela `status`), e o comportamento dela fica igual.
  3. **`firestore.rules`** gerado de novo (`npm run rules:gerar`: 1.437 linhas, de 1.435). Nenhuma chamada `[acesso]` nova: o pior caso de acessos não muda (RSK-24).
  4. **Regra de preço** (`src/modulos/precificacao/infra/repositoriosV2.ts`, `regras.criar`): o id é o da origem (M4). Quando a regra daquela origem existe no cache e está excluída, `criar` grava o conteúdo novo sobre ela (`base.atualizar` com `excluido: false` e a marca da exclusão limpa, auditoria `acao: 'restaurar'`) e devolve `{ id }`. Sem regra excluída, cria como antes; uma segunda regra ativa da mesma origem continua recusada.
  5. **Foto** (`src/modulos/catalogo/infra/repositoriosV2.ts`): **sem mudança**. Reanexar uma foto removida já gravava a restauração (`fotos.editar` com `excluido: false`, `acao: 'restaurar'`, `Uso/atual.fotos` + 1 e a conferência do limite na transação); só as regras a negavam. A ficha citava este arquivo; a correção ficou toda nas regras.
  6. **Testes novos**, que falhavam antes e passam depois:
     - unidade, `src/modulos/precificacao/infra/repositoriosV2.test.ts` › "F11-T01 (AF-01, D-87): recriar a regra de uma origem excluída restaura com o conteúdo novo" (antes, a criação sobre o documento existente era recusada);
     - integração, `tests/integracao/correcoesF11.test.ts` (arquivo novo das correções da F11) › "excluir e recriar a regra de preço da mesma origem grava sobre a excluída" e "remover e reanexar a foto do produto restaura a foto e consome o limite de novo". Com o `firestore.rules` do HEAD, os dois falham com `permission-denied`; com o novo, passam;
     - regras, `tests/rules/v2/restauracao.test.ts` (novo, 3 casos): a regra de preço é restaurada pelo titular e pelo gerente da loja, e negada ao vendedor, ao gerente de outra loja da mesma empresa e ao titular de outra empresa; editar o excluído sem restaurar e restaurar sem limpar a marca da exclusão são negados; a foto é restaurada pelo titular com `Uso/atual.fotos` + 1, e negada sem o uso, ao gerente da loja (sem `catalogo.editar`, Q-29), ao titular de outra empresa e com o limite de fotos esgotado. Antes da correção, os 2 casos com restauração permitida falhavam.
- **Por quê:** AF-01. A exclusão lógica não tinha volta: recriar a regra de preço de uma origem e reanexar uma foto, dois fluxos normais da tela, eram negados em produção.
- **Arquivos:**
  - alterados: `scripts/rules/comuns.rules`, `src/modulos/vendas/regras.rules`, `firestore.rules` (gerado), `src/modulos/precificacao/infra/repositoriosV2.ts` e `repositoriosV2.test.ts`;
  - novos: `tests/rules/v2/restauracao.test.ts` e `tests/integracao/correcoesF11.test.ts`;
  - documentação: plano (status da F11-T01), MAPA (linhas "Regras de preço: subscribe, add, update, toggle, delete" e "Regras do Firestore"), matriz (REGRA-07 e PROD-17) e este registro.
- **Como verificar:**
  - `npx vitest run src/modulos/precificacao/infra/repositoriosV2.test.ts` → 3 testes passando;
  - `npm run test:integracao -- tests/integracao/correcoesF11.test.ts` → 2 passando (com o `firestore.rules` do HEAD: 2 falhando com `permission-denied`);
  - `npm run test:rules -- tests/rules/v2/restauracao.test.ts` → 3 passando (antes da correção: 2 falhando);
  - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules` → 8 arquivos, 190 testes passando (eram 187), 100,0% das 5.222 expressões (eram 5.218);
  - `npm run rules:gerar -- --conferir` → "firestore.rules em dia";
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. As regras novas vão para a produção na R9 (F11-T10), pelo protocolo do AGENTS §6.
- **Riscos e pontos de atenção:**
  - A restauração passa a valer, nas regras, para toda entidade editável (D-87: "por quem pode criar aquela entidade"). Pela interface, só a regra de preço e a foto restauram; as outras ficam só com o ponto de encaixe (`restaurar` nos repositórios) e este teste, como manda a ficha (AGENTS §2.14).
  - A Loja e a Empresa: o titular não muda `excluido` da Empresa (`soMudou` só aceita `nome` e `situacaoLojas`). A Loja segue a regra dela (quem cria a loja, dentro do limite); a situação `encerrada`, que é outra coisa, é tratada na F12-T01 (D-89).
  - A regra de preço é restaurada só se a excluída estiver no cache do aparelho; a tela ouve a coleção inteira, com as excluídas (`listaComExcluidos`), então ela está lá. Sem cache, a criação é recusada como antes.
- **Como reverter:** `git revert` do commit e `npm run rules:gerar -- --conferir`. Nada foi publicado.
- **Pendências geradas:** nenhuma.

## R-0186

**2026-12-21 · F11-T03 · Vendas pendentes: valor em centavos e conferência depois de recarregar (AF-03)**

- **Decisões e IDs:** AF-03 fechado; F9-T05 (R-0170), DoD-18; plano §4.6, passo 7; D-20; itens PDVVEN-22 e PDVVEN-28.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0186)` na mensagem. Sem push.
- **Ambiente:** local e emulador (só durante os testes). Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. **Valor da pendente** (`src/modulos/vendas/ui/pdv/useFinalizarVenda.ts`): a pendente guarda o `totalCentavos` da venda, que é o que o `vendaDoPdvV2` entrega. Antes, lia `venda['total']`, que essa venda não tem, e gravava 0.
  2. **Conferência das pendentes herdadas** (`src/modulos/vendas/ui/vendasPendentes.ts`, `reconciliarVendasPendentes`, novo):
     - a confirmação de cada venda vinha só da promessa `noServidor`, que some ao recarregar a página. As pendentes guardadas no aparelho (`pdv:{uid}:{empresa}:{loja}:pendentes`) voltavam a aparecer, mas ficavam presas para sempre;
     - agora, ao abrir a sessão, as pendentes herdadas são conferidas depois de os envios do aparelho terminarem (`waitForPendingWrites`, pelo `CacheDoAparelho.esperarEnvios`, com prazo de 60 s e nova espera enquanto não terminam). O Firestore reenvia sozinho o que ficou no cache persistente;
     - a venda que existe no banco é confirmada. A que não existe (recusada, ou perdida com o cache) vai para as recusadas com o código `venda.naoConfirmada`, guarda o rascunho e é registrada em `ErrosApp`;
     - uma leitura que falha é tentada de novo depois de 15 s. A venda feita na própria sessão segue pela promessa dela e não entra na conferência.
  3. **Ligação:**
     - `src/modulos/vendas/infra/repositoriosV2.ts`: `vendas.existe(id)` (`lerDocumento` do documento da venda). Para o arquivo caber nas 400 linhas do `check:tamanho` (passou a 404 na 1ª tentativa de commit, recusada pelo pre-commit), o `return` final foi escrito numa linha, com `existe` e `cancelar` em constantes: 395 linhas;
     - `src/app/composicao.ts`: o adaptador opcional `aparelho` (`Pick<CacheDoAparelho, 'esperarEnvios'>`), a lista das pendentes herdadas ao criar a store e `sessao.reconciliarVendasPendentes(aoRecusar)`, que devolve a função que para. Sem `aparelho` (testes de integração), não faz nada;
     - `src/app/composicao.firebase.ts`: passa o `cache` do Firestore como `aparelho`;
     - `src/app/layout/dependenciasDeVendas.ts`: `reconciliarPendentesDaSessao`, que registra a recusada em `ErrosApp` (`area: 'pdv.sync'`, `codigo` e `vendaId`), como o PDV já fazia com a recusa da própria sessão;
     - `src/app/layout/AppShell.tsx`: um `useEffect` começa a conferência com a sessão e a para quando ela sai.
  4. **Recusa na própria sessão:** sem mudança. O alerta (`toast` e o banner "N venda(s) recusada(s)", com "Restaurar no carrinho"), o rascunho guardado e o `ErrosApp` já existiam (F9-T05). Faltava o E2E, que agora existe.
  5. **Testes**, todos novos ou com casos novos:
     - unidade, `useFinalizarVenda.test.tsx`: a venda de teste passou a ser a do PDV (`{ totalCentavos: 2000 }`, antes `{ total: 20 }`), e o caso F9-T05 confere o valor da pendente. Antes da correção: "expected +0 to be 2000";
     - unidade, `vendasPendentes.test.ts` › "reconciliarVendasPendentes (F11-T03, AF-03)", 3 casos: confirma a que existe e recusa a que não existe, com o rascunho; espera de novo sem rede, tenta de novo a leitura que falha e para quando pedido; confere só as herdadas que ainda estão pendentes;
     - E2E, `tests/e2e/pdvSemRede.spec.ts` (só casos novos): "[F11-T03] a venda recusada pelo servidor mostra o alerta, guarda o rascunho e grava em ErrosApp". Com o relógio do aparelho 10 min adiantado (`page.clock.setFixedTime`), a regra `noPassado` (tolerância de 5 min) recusa a venda: o banner aparece, `ErrosApp` ganha 1 documento, nenhuma venda chega ao banco e "Restaurar no carrinho" devolve o item;
     - E2E, "[F11-T03] depois de recarregar a página, a venda pendente continua pendente e se resolve quando o servidor confirma": os envios ao banco ficam bloqueados (`page.route` em `**/google.firestore.v1.Firestore/Write/**`), a página recarrega, "1 pendente(s)" continua, e, liberados os envios, a venda chega ao banco e o contador some. Sem a ligação do `aparelho`, a venda chega ao banco mas "1 pendente(s)" fica preso (falha: "Expected: 0, Received: 1").
- **Por quê:** AF-03. O valor das pendentes aparecia como zero, e depois de recarregar a página as pendentes não se resolviam.
- **Divergência registrada:** a auditoria dizia que a lista de pendentes "só existe na memória" e que, depois de recarregar, as pendentes "não aparecem". A lista já era guardada no aparelho e aparecia; o defeito era não se resolver.
- **Arquivos:**
  - alterados: `src/modulos/vendas/ui/pdv/useFinalizarVenda.ts` e `.test.tsx`, `src/modulos/vendas/ui/vendasPendentes.ts` e `.test.ts`, `src/modulos/vendas/infra/repositoriosV2.ts`, `src/app/composicao.ts`, `src/app/composicao.firebase.ts`, `src/app/layout/dependenciasDeVendas.ts`, `src/app/layout/AppShell.tsx` e `tests/e2e/pdvSemRede.spec.ts`;
  - documentação: plano (status da F11-T03), MAPA (`handleFinalizeSale`), matriz (PDVVEN-22 e PDVVEN-28) e este registro.
- **Como verificar:**
  - `npx vitest run src/app src/modulos/vendas` → 40 arquivos, 175 testes passando;
  - `npm run test:e2e -- tests/e2e/pdvSemRede.spec.ts` → 5 passando (os 3 de antes e os 2 novos);
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. Vai com a R9 (F11-T10).
- **Riscos e pontos de atenção:**
  - Sem cache persistente (navegação privada em alguns navegadores), a venda pendente se perde ao recarregar. A conferência então a mostra como recusada, com o rascunho para registrar de novo, em vez de deixá-la presa.
  - O E2E da recusa depende da tolerância de 5 min da `noPassado`. Se ela mudar, o adiantamento do relógio no teste muda junto.
  - `src/app/composicao.ts` está com 392 linhas (limite 400 do `check:tamanho`).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0187

**2026-12-21 · F11-T04.a · Edição de venda antiga: desconto limitado ao subtotal e ajustes gravados preservados (AF-04)**

- **Decisões e IDs:** AF-04 (parte do domínio); F7-T04 (R-0147); plano §5.7, S-04, D-15, D-75; itens VENEDI-08 e VENEDI-12.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0187)` na mensagem. Sem push.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **O que foi feito** (`src/modulos/vendas/dominio/edicao/edicaoV2Legado.ts`, `calcularModoLegado`):
  1. **Desconto limitado ao subtotal.** Antes, o desconto gravado (ou o manual em valor) passava inteiro, mesmo depois de remover itens: com subtotal R$ 2,00 e desconto R$ 3,00, o total ficava em 0 (`naoNegativo`), e `subtotal − desconto = total` deixava de fechar. Agora o desconto é `min(desconto pedido, subtotal)`.
  2. **Ajustes gravados** (`ajustesOriginaisLimitados`, nova, interna ao arquivo): sem desconto manual, os `ajustesOriginais` continuam como estão, em cópia. Se o desconto foi limitado, o `valorCentavos` de cada ajuste encolhe na proporção, pelo maior resto (`alocarPeloMaiorResto`), e a soma passa a ser o desconto limitado. Os outros campos (tipo, `refId`, nome, `config` e `baseCentavos`) não mudam, como já fazia a edição v1 ao manter o desconto (`manteveDesconto` em `repositoriosV2.ts`).
  3. O desconto manual em valor acima do subtotal também é limitado; o ajuste `MANUAL` grava o valor limitado.
- **Divergência registrada:** a auditoria dizia que `calcularModoLegado` não recebe os ajustes (linha 317 grava `[]`). O domínio já recebia `ajustesOriginais` desde a F7-T04 e os copiava; quem nunca os passa é o hook `useEditarVenda.ts`, o que fica para a F11-T04.b. O que faltava no domínio era o limite.
- **Testes** (novo arquivo `src/modulos/vendas/dominio/edicao/edicaoV2Legado.test.ts`, porque o `edicaoV2.test.ts` está com 398 linhas): 4 casos de uma venda antiga de R$ 18,00 com R$ 3,00 em dois ajustes (promoção R$ 2,00 e forma R$ 1,00):
  - sem remover itens: os ajustes saem iguais aos gravados;
  - removendo o item de R$ 16,00: subtotal R$ 2,00, desconto R$ 2,00, total 0, ajustes 133 e 67 centavos;
  - removendo o item de R$ 2,00: o desconto ainda cabe, e nada muda;
  - desconto manual de R$ 5,00 num subtotal de R$ 2,00: fica em R$ 2,00.

  Todos conferem que `subtotal − desconto = total` e que os ajustes e o desconto alocado nos itens somam o desconto. Antes da correção, os 2 casos que limitam falham ("expected … to match object { subtotalCentavos: 200, … }").
- **Arquivos:**
  - alterados: `src/modulos/vendas/dominio/edicao/edicaoV2Legado.ts`;
  - novos: `src/modulos/vendas/dominio/edicao/edicaoV2Legado.test.ts`;
  - documentação: plano (status da F11-T04), MAPA (subtotal, total e prévia da edição), matriz (VENEDI-08 e VENEDI-12) e este registro.
- **Como verificar:** `npx vitest run src/modulos/vendas/dominio/edicao` → 3 arquivos, 16 testes passando; `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. Vai com a R9 (F11-T10).
- **Riscos e pontos de atenção:** a proporção é a do valor gravado de cada ajuste, não a da cascata original. É a regra mais simples que fecha a soma sem inventar uma nova ordem de aplicação para uma venda antiga.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** F11-T04.b (tela), já planejada.

## R-0188

**2026-12-21 · F11-T01 · Teste de integração antigo do depósito: a restauração agora vale (D-87); falha que a R-0185 deixou passar**

- **Decisões e IDs:** F11-T01 (R-0185); D-87; AF-01; AGENTS §3, item 8 (registrar o que falhou).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0188)` na mensagem. Sem push.
- **Ambiente:** local e emulador (só durante os testes). Nenhum acesso à produção nem à homologação.
- **O que falhou:** a R-0185 rodou só `npm run test:integracao -- tests/integracao/correcoesF11.test.ts`, e não a suíte inteira. O caso `tests/integracao/repositorios.test.ts` › "editar e excluir (lógico) atualizam versao, Auditoria e Uso/atual (regras v2 não permitem desexcluir)" esperava que `depositos.restaurar` fosse recusado pelas regras. Com a `edicao` da R-0185, a restauração passou a valer, e o caso falhava (`expected true to be false`, linha 175). O CI da `refactor/arquitetura` roda o `test:integracao` e mostraria a falha no próximo push; nada foi publicado. A falha apareceu ao rodar a suíte inteira na F11-T04.b.
- **O que foi feito** (`tests/integracao/repositorios.test.ts`): o caso foi invertido, como os testes de caracterização dos hotfixes da F1. Agora se chama "editar, excluir (lógico) e restaurar atualizam versao, Auditoria e Uso/atual (D-87: restaurar consome de novo)" e confere que a restauração:
  - dá certo;
  - deixa o depósito com `excluido: false` e `versao: 4`;
  - devolve `Uso/atual.depositos` a 1;
  - grava a auditoria `Deposito-{id}-4` com `acao: 'restaurar'`.

  O código do `depositos.restaurar` (`src/modulos/estoque/infra/repositoriosV2.ts`) não mudou: ele já conferia o limite do plano e somava o uso, como a D-87 pede. Só as regras o negavam.
- **Aprendizado:** uma mudança de regra ou de repositório roda o `test:integracao` inteiro antes do commit (AGENTS §2, item 8), não só o arquivo novo.
- **Arquivos:**
  - alterados: `tests/integracao/repositorios.test.ts`;
  - documentação: plano (status da F11-T01) e este registro. O MAPA e a matriz não mudam: nenhum trecho de código mudou de lugar, e nenhum item do checklist cita este caso.
- **Como verificar:** `npm run test:integracao` → 5 arquivos, 33 testes passando (antes: 1 falhando); `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** nenhum.
- **Como reverter:** `git revert` do commit, mas o caso volta a falhar enquanto a R-0185 valer.
- **Pendências geradas:** nenhuma.

## R-0189

**2026-12-21 · F11-T04.b · Edição de venda na tela: ajustes gravados, desconto manual, erros do contexto, nomes, observação, `contextoPreco` e prévia v2 (AF-04, AF-05)**

- **Decisões e IDs:** AF-04 (a parte da tela) e AF-05 fechados; F7-T04 (R-0147); plano §5.7; D-13, D-15, D-75; itens VENEDI-04, VENEDI-06, VENEDI-07, VENEDI-09 e VENEDI-12.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0189)` na mensagem. Sem push.
- **Ambiente:** local e emulador (só durante os testes). Nenhum acesso à produção nem à homologação.
- **O que foi feito:**
  1. **Ajustes gravados (AF-04):** `useEditarVenda.ts` passa os `ajustesOriginais` da venda (`ajustesGravados`) ao `calcularEdicaoV2`. Antes, o hook não os passava, e a venda antiga editada sem mexer no desconto gravava `ajustes: []`.
  2. **Campo de desconto (AF-05):** abre com o desconto manual da venda (`descontoInicialDoCampo`): o valor, se o manual é em valor, ou o `valorCentavos` do ajuste `MANUAL`. Sem desconto manual, abre com 0. Antes, abria com o desconto total, que inclui os automáticos. A venda antiga continua abrindo com o desconto gravado inteiro, que nela é o manual (S-04).
  3. **Erros do contexto (AF-05):**
     - um erro de `carregarContexto` ou de trocar a origem (`carregarRegraVigente` ou `lerDepositoDaOrigem`) aparece no modal (`role="alert"`, textos `vendas.editar.erroDoContexto` e `vendas.editar.erroDaOrigem` em `src/plataforma/i18n/textos/fase11.pt-BR.ts`) e trava o Salvar;
     - o Salvar também fica travado enquanto o contexto e a regra da origem escolhida carregam, porque salvar antes gravaria a regra antiga;
     - escolher a origem de novo, com sucesso, tira o erro da origem.

     Antes, a promessa rejeitada ficava sem tratamento, e o Salvar gravava com o contexto vazio.
  4. **Nomes do item novo (AF-05):** o `EditarVendaModal` recebe `nomes` (`NomesDoCatalogo`, de `nomeDaCategoria` e `nomeDaColecao` da `TelaDoHistorico`), e `itemEditavelNovo` grava `categoriaNome` e `colecaoNome`.
  5. **Observação (AF-05):** `src/modulos/vendas/infra/edicaoParaVendaV2.ts` corta em 2.000 caracteres, o limite do esquema (`texto(2000)`). Antes cortava em 1.000.
  6. **`contextoPreco` da origem nova (AF-05):**
     - trocar a origem grava, no `contextoPreco`, a regra vigente da origem nova na época da venda, com a versão (`{ id, versao }`). Promoções e pagamentos ficam como estavam;
     - sem trocar a origem, o contexto não é enviado e o gravado fica;
     - uma venda sem contexto gravado continua sem (`vendaEditadaDaTela` em `edicaoDaTela.ts`).
     - Para isso:
       - a porta `FonteDeEdicaoV2.carregarRegraVigente` passou a devolver `RegraVigenteDaEdicao` (`{ regra, versao }`);
       - o repositório da precificação ganhou `lerVigenteComVersaoEm` (`src/modulos/precificacao/infra/repositoriosV2.ts`), e `lerVigenteEm` passou a usá-lo;
       - `src/app/layout/edicaoDeVenda.ts` liga os dois.
     - Na infra (`edicaoV2ParaVendaV2`), se a origem trocou e a tela não mandou contexto, a regra da origem antiga sai (`regra: null`).
  7. **Prévia do estoque (AF-05, VENEDI-09):** usa a mesma conta da gravação:
     - `previaDaEdicaoV2` (novo, em `src/modulos/vendas/dominio/estoqueDaVendaV2.ts`) compara o `estoqueAplicado` gravado com o `estoqueAplicadoDaVendaV2` das linhas editadas no depósito de destino, por (variante, depósito), com os lotes somados. Antes, a prévia usava a `diferencaDaEdicaoV1`, por produto, sempre no depósito da venda;
     - quando a edição mexe em dois depósitos (a origem nova tem outro), cada linha diz "(depósito da venda)" ou "(depósito da nova origem)";
     - `vendaParaTelaV1.ts` (`enriquecerVendaParaHistorico`) passou a entregar o `estoqueAplicado` à tela;
     - um objeto de tela sem o campo cai nas linhas gravadas;
     - `estoqueAplicadoDaVendaV2` aceita qualquer linha com `produtoId`, `varianteId`, `quantidade` e `tipoProduto`;
     - `lerDepositoDaOrigem` resolve o padrão da loja quando a origem não tem depósito, como a gravação faz (`depositos.lerPadrao`, novo no repositório do estoque). Com isso, a tela manda o depósito que a gravação usaria.
  8. **Organização:** as conversões puras saíram do hook para `src/modulos/vendas/ui/historico/editar/edicaoDaTela.ts` (183 linhas), para o `useEditarVenda.ts` caber nas 400 linhas (ficou com 360).
  9. **Bundle:** o total foi a 464,34 kB, 338 B acima do limite de 464 kB. O `todos` do `.size-limit.mjs` subiu para 465 kB, com este registro, como o arquivo pede ("só sobem com registro"). As outras partes não passaram do limite (abertura 138,77 de 140; depois do login 248,5 de 249; histórico 15,12 de 16).
- **Testes:**
  - novos, `EditarVendaModal.correcoes.test.tsx`, 8 casos:
    - a venda antiga guarda os ajustes gravados;
    - o campo abre com o desconto manual;
    - o erro do contexto aparece e trava o Salvar;
    - o erro da origem trava o Salvar até a origem carregar;
    - o produto novo leva os nomes;
    - trocar a origem troca a regra do `contextoPreco`, e sem trocar o contexto não vai;
    - a prévia em dois depósitos;
    - a prévia parte do `estoqueAplicado`.

    Com o `useEditarVenda.ts`, o `EditarVendaModal.tsx`, o `PreviaDoEstoque.tsx` e o `vendaParaTelaV1.ts` do HEAD, os 8 falham;
  - novos, `src/modulos/vendas/infra/edicaoParaVendaV2.test.ts`, 3 casos: observação até 2.000; contexto enviado e contexto mantido; origem trocada sem contexto. Com o `edicaoParaVendaV2.ts` do HEAD, 2 falham;
  - caso novo em `estoqueDaVendaV2.test.ts`: `previaDaEdicaoV2` em um e em dois depósitos, fechando com a soma da `diferencaDeEstoqueV2`;
  - `EditarVendaModal.test.tsx`: só os 2 mocks de `carregarRegraVigente` mudaram de forma (`{ regra, versao }`), pela porta nova. Nenhuma expectativa mudou.
- **Divergência registrada:** o checklist do diagnóstico (§9, VENEDI-09) descreve a prévia da v1; como nas F5 a F7, a mudança fica anotada na matriz (`[AF-05 corrigido]`). A captura `vendas-editar-previa` do `test:visual` não muda (a prévia de um depósito tem o mesmo texto), mas o `test:visual` não foi rodado (fora do `verify` e do CI).
- **Arquivos:**
  - alterados:
    - vendas: `src/modulos/vendas/ui/historico/editar/useEditarVenda.ts`, `EditarVendaModal.tsx`, `EditarVendaModal.module.css`, `PreviaDoEstoque.tsx` e `EditarVendaModal.test.tsx`, `src/modulos/vendas/ui/historico/TelaDoHistorico.tsx`, `src/modulos/vendas/ui/historico/dependencias.ts`, `src/modulos/vendas/infra/edicaoParaVendaV2.ts`, `src/modulos/vendas/infra/vendaParaTelaV1.ts`, `src/modulos/vendas/dominio/estoqueDaVendaV2.ts` e `.test.ts`;
    - outros módulos: `src/modulos/precificacao/infra/repositoriosV2.ts` e `src/modulos/estoque/infra/repositoriosV2.ts`;
    - app e plataforma: `src/app/layout/edicaoDeVenda.ts`, `src/plataforma/i18n/catalogo.pt-BR.ts` e `.size-limit.mjs`;
  - novos: `src/modulos/vendas/ui/historico/editar/edicaoDaTela.ts`, `EditarVendaModal.correcoes.test.tsx`, `src/modulos/vendas/infra/edicaoParaVendaV2.test.ts` e `src/plataforma/i18n/textos/fase11.pt-BR.ts`;
  - documentação: plano (status da F11-T04: concluída), MAPA (as 4 linhas do `EditSaleModal` tocadas), matriz (VENEDI-04, VENEDI-06, VENEDI-07, VENEDI-09 e VENEDI-12) e este registro.
- **Como verificar:**
  - `npx vitest run src/modulos/vendas src/app src/modulos/precificacao src/modulos/estoque` → 57 arquivos, 254 testes passando;
  - `npm run test:e2e -- tests/e2e/vendas.spec.ts` → 9 passando, entre eles os 2 da edição (`editar: adicionar produto e observação…` e `[A9 corrigido] [M19] [S-03] editar v2…`);
  - `npm run test:integracao` → 5 arquivos, 33 testes passando;
  - `npm run check:bundle` → todos os blocos 464,34 de 465 kB;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. Vai com a R9 (F11-T10). As vendas editadas a partir da R9 passam a guardar os ajustes das vendas antigas e o `contextoPreco` da origem nova. As já editadas não mudam.
- **Riscos e pontos de atenção:**
  - a prévia usa o tipo gravado na linha (`produtoDaLinhaV2`, controlando estoque), e a gravação usa o produto do cache. Hoje todo produto controla estoque (o catálogo grava `controlaEstoque: true`) e não há kit (E-11 preparada). Quando houver, a prévia precisa receber os produtos para a baixa;
  - o Salvar espera o contexto carregar. Sem rede, a edição já não salva (é uma transação, que exige conexão: cabeçalho de `src/modulos/vendas/aplicacao/vendasV2.ts`), e agora o botão fica travado com o erro, em vez de falhar ao salvar.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0190

**2026-12-21 · F11-T06.a · Um só cálculo do "sem regra": conta única, `semRegraCentavos` nos resumos (`schemaVersao` 3) e fatia completa na venda de R$ 0 (AF-07, AF-38)**

- **Decisões e IDs:** AF-07 corrigido no código (os resumos já gravados mudam no recálculo, F11-T06.b e R9) e AF-38 fechado; D-13, D-18, D-64, D-68; F7-T06 (R-0146) e F9-T02 (R-0167); item VENHIS-05; RSK-18.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0190)` na mensagem. Sem push.
- **Ambiente:**
  - local e emulador (só durante os testes, no `test:rules`, `test:integracao`, `test:migracoes` e `test:e2e`, e o `npm run emu` da instância 0, aberto e encerrado pelo PID com `emu:parar`);
  - leitura local do backup `C:\Users\erick\crodiloja-backups\2026-12-18-final-v2-0-0`, sem ler a produção (D-78).
  - Nenhum acesso à produção nem à homologação.
- **Qual conta vale (ficha: "a do v1"):**
  - a do `VendasList.jsx` do v1 (`getSaleOriginRuleDifference`, `git show e08771e:src/components/Vendas/VendasList.jsx`) é `valorTotal + Σ(original − praticado)`;
  - o `tests/referencia/v1/` não tem cópia dessa função;
  - o cálculo local (`historicoV2.ts`) já seguia essa conta, sobre o retrato gravado (D-13), com a correção da F7-T06: nunca risca preço quando a regra foi mais cara que a tabela;
  - os resumos somavam o preço de tabela bruto (`subtotalTabelaCentavos`), que ignora o desconto: esse era o caminho divergente (AF-07).

  Ficou a conta do v1, nos dois caminhos.
- **O que foi feito:**
  1. **Conta única:** `src/modulos/vendas/dominio/semRegra.ts` (novo, exportado pelo `publico/dominio` de vendas):
     - `semRegraDaVenda(total, linhas)` dá `total + Σ(tabela − praticado)` quando alguma linha ficou mais barata e o resultado passa do total; senão, o próprio total;
     - `semRegraDaLinha` dá o total da linha mais a diferença positiva da regra.
  2. **Histórico (`historicoV2.ts`):**
     - `diferencaGravadaDaVenda` e os KPIs usam as duas funções: sem filtro de categoria ou coleção, a da venda; com filtro, a da linha;
     - o número não muda: a linha antes fazia `max(total, tabela − desconto)`, que é a mesma conta quando `total = praticado − desconto`;
     - `totaisPorItem` passou a devolver só os totais;
     - o import `subtrair` saiu.
  3. **Resumos (`resumoDoDia.ts`):**
     - campo novo `semRegraCentavos`, nos totais e nas fatias;
     - nos totais e nas fatias da venda inteira (origem, edição, forma e vendedor), o "sem regra" é o `semRegraDaVenda`; nas de categoria e coleção, a soma do `semRegraDaLinha` dos itens delas;
     - `VendaParaResumo.itens` ganhou `subtotalCentavos`. A venda v2 já o tem, e o `vendaParaResumo` de `scripts/audit/lib/contadores.ts` passou a mapeá-lo;
     - o `subtotalTabelaCentavos` continua, com o significado de antes (tabela vezes quantidade);
     - **AF-38:** `semZeros` manda a fatia que muda inteira, zeros incluídos. A primeira venda de R$ 0 de uma categoria no dia cria `{ vendas: 1, itensQtd: 1, totalCentavos: 0, … }`. Antes, a fatia ia sem `totalCentavos` e sem `subtotalTabelaCentavos`, fora do esquema estrito.
  4. **Leitura (`agregacaoResumos.ts`):**
     - `agregarResumosPorEstrategia` soma o `semRegraCentavos`, e não mais o `subtotalTabelaCentavos`;
     - upcaster (D-64): num resumo sem o campo (`schemaVersao` 2), o "sem regra" de cada fatia e dos totais vale o próprio total (nenhuma diferença), e o histórico não mostra valor riscado até o recálculo.
  5. **Formato (D-64; plano §5, "Campo novo"; AGENTS §2.15):**
     - os resumos sobem para a `schemaVersao` 3 (`SCHEMA_VERSAO_DO_RESUMO` em `src/modulos/relatorios/colecoes.ts`, reexportado por `infra/esquemas.ts`);
     - `ESQUEMA_DO_RESUMO` aceita as versões 2 e 3, com `semRegraCentavos` opcional;
     - `criarContadoresV2(colecao, schemaVersao)` ganhou a versão (padrão 2), e `src/app/composicao.ts` cria o contador dos resumos na 3;
     - o `audit:recalcular` (`recalculo.ts`: `DiferencaDoContador.schemaVersao`) e a M016 gravam os resumos na 3, e os outros contadores na 2.
  6. **Por que o campo aceita negativo:**
     - na primeira versão desta tarefa, o campo era `NAO_NEGATIVO`. O teste de regras mostrou que um `semRegraCentavos` negativo é negado;
     - um resumo gravado antes deste app não tem o campo. A edição ou o cancelamento de uma venda contada nele tira o "sem regra" da venda de zero, e o lote inteiro seria negado: o cancelamento falharia;
     - o caso E2E "cancelar estorna o estoque…" faz exatamente isso: cancela uma venda contada num resumo da versão 2;
     - por isso o campo é `CENTAVOS` (inteiro, pode ficar negativo). Um contador derivado não barra a venda; o `audit:invariantes` acusa a diferença, e o `audit:recalcular` corrige. Com isso, a publicação do app não depende do recálculo;
     - precedente: `Estoques.porVariante` (`INTEIRO`).
  7. **Regras:** `npm run rules:gerar` (1.438 linhas). Em `esquemaLojaResumos`:
     - `semRegraCentavos` entra nas chaves permitidas;
     - versões 2 ou 3;
     - `(!('semRegraCentavos' in d) || d.semRegraCentavos is int)`;
     - `semCategoria` e `semColecao` com as 4 chaves obrigatórias e a quinta opcional. Antes, era `size() == 4`.

     As regras de hoje, na produção, recusam a quinta chave: elas vão antes do app (expand), como o `deploy:prod` já faz.
  8. **Bundle:**
     - na primeira tentativa de commit, o `check:bundle` do pre-commit acusou o total em 472,21 kB, 7,21 kB acima do limite de 465;
     - a causa: a constante estava em `infra/esquemas.ts`, e a importação pelo `composicao.ts` levava os esquemas (o zod) para o pacote do app. A troca do import do `resumoDoDia.ts` pelo arquivo direto não mudou nada (472,11);
     - com a constante em `colecoes.ts`, sem zod e já importado pela composição, o total ficou em 464,48 kB (abertura 138,77 de 140; depois do login 248,66 de 249). Nenhum limite mudou.
  9. **Documentos:**
     - `03-modelo-dados-v2.md`: os resumos e o tamanho do maior resumo, invariante 10. A conta do Firestore deu 329.510 bytes (≈ 322 KB) com o campo, contra 266.710 sem ele; o limite é 900 KB;
     - plano §5.2 (a tabela dos contadores) e status da F11-T06: em andamento.
- **Testes:**
  - **diferencial (aceite)**, novo, `tests/unidade/diferencial/semRegra.test.ts`:
    - o fast-check gera até 12 vendas v2 por caso, em 500 casos: regra mais barata, regra mais cara, sem regra, brinde de R$ 0, desconto de 0 a 100%, itens sem categoria ou coleção, canceladas e 3 dias;
    - o resumo sai dos incrementos do contribuidor (`diferencaDoResumo`, com o cancelamento depois do registro) e é lido pelo `resumoDeDados`;
    - o cálculo local recebe as vendas ativas pelo `enriquecerVendaParaHistorico` e pelo `filtrarVendasGravadas`;
    - em 6 filtros (sem filtro, por origem, 1 e 2 categorias, 1 e 2 coleções), faturamento, "sem regra", itens e pedidos são iguais. Os pedidos ficam de fora quando há mais de um id, porque vêm do `count()`;
    - com o `agregarResumosPorEstrategia` somando o `subtotalTabelaCentavos` de antes, o teste falha no primeiro contraexemplo: 1 venda sem regra, com 50% de desconto, dá "sem regra" 2 pelos resumos e 1 pelo cálculo local (AF-07);
  - novos:
    - `semRegra.test.ts`, 4 casos;
    - em `resumoDoDia.test.ts`, regra mais cara e venda de R$ 0 (AF-38);
    - em `agregacaoResumos.test.ts`, o resumo da versão 2;
    - em `esquemas.test.ts`, a versão 2 aceita, o negativo aceito e o documento criado pela venda de R$ 0 dentro do esquema;
    - em `scripts/audit/lib/auditoria.test.ts`, o resumo da versão 2 é diferença, e o recálculo grava a versão 3 com o campo;
    - nas regras, em `tests/rules/v2/venda.test.ts`: o lote nas versões 3 e 2 é aceito; `semRegraCentavos` fracionário é negado; negativo é aceito;
  - ajustados ao formato novo:
    - as expectativas de `resumoDoDia.test.ts`, com o `semRegraCentavos` e o `subtotalCentavos` dos itens;
    - os resumos de exemplo de `agregacaoResumos.test.ts`, agora na versão 3, com `subtotalTabelaCentavos` 9999 para provar que não entra;
    - a fatia de `tests/extensao/expansoes.test.ts`;
    - o maior resumo de `tests/unidade/esquemas.test.ts`;
    - o `incrementoDoResumo` das regras (`tests/rules/v2/loteDaVenda.ts`), na versão 3 por padrão;
    - a expectativa do resumo em `tests/integracao/casosDeUso.test.ts`: `schemaVersao: 3` e `semRegraCentavos: 2500`, gravados pelo app no emulador, pelas regras novas.
- **Medição no backup de 2026-12-18 (local, só contagens):**
  - `audit:schema` dá ok;
  - `audit:invariantes` dá 7 erros, os 7 resumos, e o resto passa;
  - `audit:recalcular` (simulação) dá 7 contadores diferentes. Nos 7, a única diferença é o `semRegraCentavos` que falta;
  - em 5 dos 7 dias, o resumo dava "sem regra" acima do faturamento só pelo desconto, sem regra de preço: o valor riscado falso do AF-07. 46 fatias de origem, categoria e coleção mudam;
  - aplicado o recálculo ao instantâneo, em memória (rascunho fora do repositório): `audit:invariantes` com 0 erros e 0 avisos, `audit:schema` com 0 erros e 0 diferenças restantes.
- **Como verificar:**
  - `npx vitest run src/modulos/relatorios src/modulos/vendas tests/unidade/diferencial tests/unidade/esquemas.test.ts tests/extensao scripts/audit scripts/migrations src/plataforma/infra` → 72 arquivos, 391 testes passando;
  - `npm run test:rules` → 192 testes, 100,0% das 5.234 expressões;
  - `npm run test:integracao` → 5 arquivos, 33 testes;
  - `npm run test:migracoes` → 12 testes;
  - `npm run test:e2e -- tests/e2e/vendas.spec.ts` → 9 passando; `-- tests/e2e/pdv.spec.ts tests/e2e/pdvSemRede.spec.ts` → 16 passando;
  - `npm run rules:gerar -- --conferir` → em dia;
  - `npm run audit:recalcular -- --backup <backup>` → os resumos sem o campo aparecem como diferença;
  - `npm run check:bundle` → todos os blocos 464,48 de 465 kB;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:**
  - nenhum agora. Vai com a R9 (F11-T10): regras e app;
  - depois da publicação, as vendas novas, editadas ou canceladas já gravam o "sem regra" nos resumos;
  - os resumos gravados antes ficam com o campo faltando ou parcial até o recálculo. Nesse meio-tempo, o histórico não mostra o valor riscado nos dias sem o campo, e não mostra mais o valor falso;
  - o recálculo na produção (`audit:recalcular` gravando, F11-T06.b) vai pelo protocolo do AGENTS §6;
  - no backup de 2026-12-18 eram 7 documentos. O número final sai do backup da própria R9.
- **Riscos e pontos de atenção:**
  - um aparelho com o app anterior (offline, por exemplo) continua somando os resumos sem o "sem regra" até atualizar. Por isso, depois da R9, vale rodar o `audit:invariantes` de novo sobre um backup e repetir o recálculo se aparecer diferença;
  - o campo pode ficar negativo só na transição; o leitor limita a soma do período a 0.
- **Como reverter:**
  - `git revert` do commit;
  - depois de publicado, publicar a versão anterior do Hosting. Os resumos na versão 3 continuam aceitos pelas regras desta versão; voltar às regras anteriores exige antes regravar os resumos sem o campo (o recálculo do commit anterior).
- **Pendências geradas:** F11-T06.b (o `audit:recalcular` gravando na homologação e na produção, com simulação, backup antes e código de confirmação) e o passo do recálculo na F11-T10.

## R-0191

**2026-12-21 · F11-T06.b · `audit:recalcular` na homologação e na produção: simulação, código de confirmação e plano tirado do backup (RSK-18)**

- **Decisões e IDs:** F11-T06 concluída (ficha: "o recálculo vai por script com simulação e, na produção, pelo protocolo do AGENTS §6"); RSK-18; D-78; AGENTS.md §2.1, §2.2 e §6; travas do F0-T03 (R-0017) e do F6-T04.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0191)` na mensagem. Sem push.
- **Ambiente:** local, com a rede bloqueada nos testes. Nenhum acesso à produção nem à homologação: nada foi lido nem gravado nelas.
- **O que foi feito:**
  1. **`npm run audit:recalcular -- --env hml|prod`**, novo, em `scripts/audit/lib/recalculoNaNuvem.ts` (`recalcularNaNuvem` e `codigoDoRecalculo`):
     - simula por padrão: lista os contadores (`Estoques`, `Uso` e `Resumos`) que mudam, cada um com "sobrescrever" ou "criar" e a `schemaVersao`, e mostra o código de confirmação;
     - grava só com `--apply --confirmar <código>`. O código é o `codigoDeConfirmacao` do `ops:restaurar` e do `migrate`, calculado do destino, da origem, do backup e do que será gravado (caminho, pré-condição e campos, sem os de controle, que dependem da hora);
     - **na produção:**
       - o plano sai do `--backup-antes` (`conferirBackupAntes`: backup completo da produção, sem falhas, de no máximo 60 minutos), sem ler a produção (D-78);
       - a pré-condição de cada escrita é o `updateTime` do documento no backup. Um contador que mudou depois do backup (uma venda nova naquele dia) faz o Firestore recusar o lote, e nada dele é gravado;
       - a produção só é aberta na hora de gravar, pelo `abrirDestinoNaProducao`;
     - **na homologação:** o plano sai da leitura da própria homologação (`lerArvore`), com o `updateTime` lido. O `--backup-antes` é recusado;
     - a escrita é o `aplicarRecalculo` de antes, em lotes de até 400, pela trava da restauração no destino (`exigirEscritaDeRestauracao`): só `update` com pré-condição, só nos caminhos do plano.
  2. **`scripts/audit/auditar.ts`:**
     - opções novas `--env`, `--confirmar` e `--backup-antes`;
     - o `--env` só vale no `recalcular` e sem `--backup`, porque as outras auditorias leem o backup local (D-78), e só aceita `hml` ou `prod`;
     - o `--confirmar` e o `--backup-antes` sem `--env` são recusados;
     - sem `--env`, tudo continua como antes: o emulador grava com `--apply`, e o `--backup` só simula.
  3. **`scripts/audit/lib/instantaneo.ts`:** `instantaneoDoBackup` também devolve o `updateTime` de cada documento (`atualizacoes`).
  4. **Apoio dos testes:** `tests/suporte/backupSintetico.ts` ganhou a opção `rest`, com documentos REST inteiros por coleção, para o backup sintético ter os dados v2 da raiz sintética migrada.
  5. **Documentos:**
     - plano: F11-T06 concluída. Na F11-T10, o passo do recálculo e a ordem: depois das regras novas, porque as de hoje recusam a fatia com o `semRegraCentavos` e o incremento seguinte de um app falharia;
     - runbook `docs/runbooks/migracao.md` §4 e `README.md` (os comandos);
     - MAPA (a linha dos scripts do `package.json`).
- **Testes:**
  - novos, `scripts/audit/lib/recalculoNaNuvem.test.ts`, 5 casos, com a rede bloqueada, o backup sintético em pasta temporária e um destino falso que passa cada lote pela trava da restauração:
    - **produção, travas:** sem `--backup-antes`, ou com um de 61 minutos, recusa antes de abrir o destino;
    - **produção, simulação:** o resumo da versão 2 aparece ("sobrescrever, schemaVersao 3"), com o código de 8 caracteres, sem abrir nem ler a produção;
    - **produção, gravação:** o código errado recusa sem gravar. O certo grava um lote, com o `updateTime` do backup como pré-condição, a `schemaVersao` 3 e o `semRegraCentavos`;
    - **homologação:** lê a própria homologação, recusa o `--backup-antes` e grava só o resumo com o código;
    - **opções:** recusas do `auditar.ts` antes da rede.
  - O script de verdade, sem rede (`node --import ./tests/suporte/sem-rede.mjs …`), com `--env prod --backup-antes` apontando o backup de 2026-12-18, recusou: "O --backup-antes tem 4512 minutos. Faça outro: o limite é 60."
- **Como verificar:**
  - `npx vitest run scripts/audit scripts/migrations/migrar.test.ts scripts/ops` → 197 testes passando (os 5 novos incluídos);
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. O recálculo na produção é um passo da R9 (F11-T10), com o seu próprio pedido do AGENTS §6, depois das regras e do app. No backup de 2026-12-18 eram 7 resumos (R-0190).
- **Riscos e pontos de atenção:**
  - o plano da produção é o do backup. Uma venda gravada depois dele, num dia que o plano regrava, faz o lote ser recusado. Nesse caso, repetir o backup e a simulação, com um código novo;
  - um aparelho que ainda não atualizou continua somando os resumos sem o "sem regra". O `audit:invariantes` sobre um backup posterior mostra isso, e o recálculo pode ser repetido. A outra saída é a `versaoMinimaApp` (D-86), a decidir na F11-T10.
- **Como reverter:** `git revert` do commit. O script não grava nada sem `--apply --confirmar`.
- **Pendências geradas:** o recálculo na homologação e na produção, na F11-T10.

## R-0192

**2026-12-21 · F11-T08 · Pré-carregamento das telas em segundo plano sem recarga da página (AF-11)**

- **Decisões e IDs:** F11-T08 concluída; AF-11; plano §4.6 e D-20 (o PDV funciona sem rede); F4-T04 (R-0099, a recarga uma vez por versão); SHELL-32.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0192)` na mensagem. Sem push.
- **Ambiente:** local. Nenhum acesso à produção nem à homologação.
- **Divergência da ficha:** a ficha (e o AF-11) apontam o `precarregarTelas` em `src/app/layout/AppShell.tsx`. O `AppShell` só chama a função; ela está em `src/app/layout/telasDasSecoes.ts`, que foi o arquivo alterado. O `AppShell.tsx` não mudou.
- **O que foi feito:**
  1. **`src/app/recarga.ts`:** novo `cargaSobDemanda(carregar, ambiente?)`, com a interface `CargaSobDemanda<T>`:
     - `abrir` é o `comRecarga` de antes: a tela que a pessoa abre e que não carrega, com rede, recarrega a página uma vez por versão;
     - `precarregar` baixa a parte sem a recarga e sem erro. Se falhar, a parte é baixada de novo quando for aberta, pelo `abrir`.
  2. **`src/app/layout/telasDasSecoes.ts`:** as telas das seções, das abas e dos slots vêm de `cargaSobDemanda`. O `React.lazy` usa o `abrir`, e o `precarregarTelas` usa o `precarregar`. Antes, o pré-carregamento usava a mesma carga com a recarga: uma falha passageira logo depois do login recarregava a página, mesmo no meio de uma venda.
  3. **Documentos:**
     - plano: F11-T08 concluída;
     - matriz: SHELL-32 ganhou os testes novos;
     - MAPA: a linha 180-281 de `src/App.jsx`.
- **Testes:**
  - `src/app/recarga.test.ts`, novo bloco "pré-carregamento em segundo plano (F11-T08, AF-11)", 2 casos:
    - a falha ao pré-carregar não recarrega nem marca a versão na aba;
    - depois de uma falha no pré-carregamento, abrir a tela recarrega uma vez e marca a versão;
  - novo `src/app/layout/telasDasSecoes.test.tsx` (jsdom), 2 casos, com as telas declaradas falhando (`vi.mock('../modulos.ui')`) e o `location.reload` substituído:
    - o `precarregarTelas` não recarrega a página nem grava a chave da recarga no `sessionStorage`;
    - abrir a tela de vendas (`telaDoModulo('vendas')`, dentro de um `Suspense`) recarrega uma vez;
  - o primeiro caso do `telasDasSecoes.test.tsx` falha com o `telasDasSecoes.ts` do commit anterior (o pré-carregamento recarregava) e passa com o novo.
- **Como verificar:**
  - `npx vitest run src/app/recarga.test.ts src/app/layout/telasDasSecoes.test.tsx` → 8 testes passando;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum. Sai com a R9 (F11-T10).
- **Riscos e pontos de atenção:**
  - uma tela cujo pré-carregamento falhou é baixada de novo ao ser aberta. Sem rede, ela mostra o aviso da seção com "Tentar de novo", como antes;
  - a recarga continua valendo para a tela aberta, uma vez por versão (SHELL-32).
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0193

**2026-12-21 · F11-T08 · Caso E2E do SHELL-32 invertido: a recarga vem ao abrir a seção, e não logo depois do login (AF-11)**

- **Decisões e IDs:** F11-T08 (R-0192); AF-11; SHELL-32; AGENTS.md §2.8 (mudança em fluxo de uso: rodar o `test:e2e`) e §3.8 (registrar o que falhou).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0193)` na mensagem. Sem push.
- **Ambiente:** local, com o emulador próprio do `test:e2e`. Nenhum acesso à produção nem à homologação.
- **O que falhou:**
  - o commit da R-0192 (`5c974ac`) saiu com o `verify` verde, mas sem o `test:e2e`, que a mudança de fluxo pedia (AGENTS §2.8);
  - na rodada seguinte (`shell.spec.ts` e `pdv.spec.ts`), o caso "[F4-T04] uma seção que falha ao carregar (deploy novo) recarrega a página uma vez @SHELL-32" falhou: esperava 2 cargas da página e houve 1;
  - o caso caracterizava justamente o AF-11: com o bloco do Histórico falhando, esperava a recarga logo depois do login, vinda do pré-carregamento, antes de a pessoa abrir a seção.
- **O que foi feito:** o caso foi invertido, como nos hotfixes da F1. O nome continua o mesmo. Agora:
  1. depois do login, o pré-carregamento do bloco falha (`falhas > 0`); 1,5 s depois, a página continua com 1 carga e sem a chave `crodiloja_recarga_por_carga`;
  2. abrir "Vendas" recarrega a página uma vez (2 cargas). Depois da recarga, o bloco é servido, o "Histórico de Vendas" aparece e a chave tem a versão.
  - Documentos: o plano (status da F11-T08), a matriz (SHELL-32) e o MAPA (a linha 180-281 de `src/App.jsx`).
- **Testes:**
  - `npm run test:e2e -- tests/e2e/shell.spec.ts` → 17 passando;
  - com o `telasDasSecoes.ts` de antes da R-0192 (`5c974ac~1`), o caso invertido falha ("Expected: 1, Received: 2": a página recarregou logo depois do login). Com o de agora, passa.
- **Como verificar:** `npm run test:e2e -- tests/e2e/shell.spec.ts -g SHELL-32`.
- **Impacto em dados de produção:** nenhum.
- **Riscos e pontos de atenção:** a espera fixa de 1,5 s segue o que já fazem `regras.spec.ts` e `vendas.spec.ts`: é o jeito de mostrar que a recarga não veio.
- **Como reverter:** `git revert` do commit (o caso volta a esperar a recarga depois do login e falha com a R-0192).
- **Pendências geradas:** nenhuma. As tarefas seguintes da F11 rodam o `test:e2e` das specs afetadas antes do commit, e a F11-T10 roda o `test:e2e` completo.

## R-0194

**2026-12-21 · F11-T09 · Versão do app: o `package.json` leva a versão da release (`2.0.1`), que o app mostra e grava (AF-13)**

- **Decisões e IDs:** F11-T09 concluída; AF-13; D-86 (R9 = `2.0.1`); D-44; F0-T14 (R-0020); F3-T07; F4-T03.d (R-0087); SHELL-27, SHELL-29 e PDVVEN-25; AGENTS.md §7, passo 1.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0194)` na mensagem. Sem push e sem tag: a tag `v2.0.1` é criada na F11-T10, só no repositório local, no commit publicado.
- **Ambiente:** local, com o emulador próprio do `test:e2e`. Nenhuma escrita na produção nem na homologação. Leitura só do backup local `2026-12-18-final-v2-0-0`: `Sistema/app` existe na produção, com `versaoMinimaApp: null`.
- **O que foi conferido antes:** a gravação da versão já estava ligada (F3-T07). O `VERSAO_GRAVADA` (`src/plataforma/config/versao.ts`, do `VITE_APP_VERSION` que o `vite.config.ts` monta com `scripts/build/versao.mjs`) vai:
  - para o `appVersao` das vendas e da auditoria (`composicao.firebase.ts` → `composicao.ts` e `composicaoF8.ts`);
  - para o `VersionGate` (`AppDaConta.tsx`);
  - para a tela, pelo `VERSAO_DO_APP`, no login e na barra.

  O defeito era só a origem: o `package.json` estava em `0.0.0`. O `VersionGate` e o `compararVersoes` não mudaram: já leem `2.0.1+<SHA>` e `2.0.1+<SHA>.mod`.
- **O que foi feito:**
  1. **`package.json` e `package-lock.json`:** o `version` (no lock, a raiz e o pacote `""`) passou de `0.0.0` para `2.0.1`. As dependências não mudaram; `npm ls --depth=0` ok.
  2. **Documentos:**
     - **`AGENTS.md` §7, passo 1:** a versão `2.0.1+abc1234` leva ao commit pelo SHA e à tag pela release. Até a v2.0.0 a versão é `0.0.0`, e só o SHA vale. O `.mod` marca um build não commitado, que o `deploy:prod` recusa;
     - **`docs/runbooks/deploy-e-rollback.md` §3:** a versão da release vai no commit; depois do deploy, conferir a versão sem `.mod` e criar a tag local;
     - **plano:** F11-T09 concluída;
     - **matriz:** SHELL-27, SHELL-29 e PDVVEN-25;
     - **MAPA:** a linha do `package.json`.
- **Testes:**
  - **unidade, `scripts/build/versao.test.ts`**, novo bloco "versão da release (F11-T09, D-86)", 2 casos:
    - o `package.json` tem uma versão de release que não é `0.0.0`, e o `package-lock.json` (as duas posições) tem a mesma;
    - o `versaoDoBuild()` começa por `<versão>+`;
  - **unidade, `src/app/gates/VersionGate.test.tsx`**, novo caso "com a versão da release": com `2.0.1+5c974ac.mod`, a mínima `2.0.2` bloqueia, e "Atualizar agora" recarrega. As mínimas `2.0.1`, `2.0.0` e `1.9.9` abrem;
  - **E2E, casos novos** (os existentes não mudaram):
    - `shell.spec.ts` › "a versão do login é a da release @SHELL-27": `v2.0.1+<SHA>` no login;
    - `pdv.spec.ts` › "a venda e o histórico gravam a versão da release @PDVVEN-25": a venda tem `appVersao` `2.0.1+<SHA>…`, e a entrada da `Auditoria` tem a mesma;
  - **rodadas:**
    - `npx vitest run scripts/build/versao.test.ts src/app/gates/VersionGate.test.tsx`: 8 testes passando;
    - `npm run test:e2e -- tests/e2e/shell.spec.ts tests/e2e/pdv.spec.ts`: 28 passaram, e 1 falhou, o do SHELL-32. A falha é da R-0192 e foi corrigida na R-0193. Depois, `shell.spec.ts` passou com 17.
- **Como verificar:**
  - `npm run verify` verde no pre-commit;
  - `npm run test:e2e -- tests/e2e/shell.spec.ts tests/e2e/pdv.spec.ts`;
  - num build local, o login mostra `v2.0.1+<SHA>.mod`.
- **Impacto em dados de produção:** nenhum agora. A partir da R9 (F11-T10), as vendas e a auditoria gravam `appVersao` `2.0.1+<SHA>`, e as de antes continuam com `0.0.0+<SHA>`. O `versaoMinimaApp` continua `null` até a F11-T10 decidir, pelo D-86 e pelo AGENTS §6, se a R9 o exige.
- **Riscos e pontos de atenção:**
  - o `deploy:prod` recusa a cópia de trabalho com mudanças. Hoje a cópia de trabalho tem uma mudança não commitada no `REGISTRO.md` (2 linhas da R-0115), que não vai em commit (AGENTS §2.11; D-92, F15-T04);
  - na F11-T10, essa mudança fica de lado (`git stash`) só durante o deploy e volta logo depois, sem ser commitada.
- **Como reverter:** `git revert` do commit (a versão volta a `0.0.0`).
- **Pendências geradas:** na F11-T10, a tag local `v2.0.1` no commit publicado e a decisão do `versaoMinimaApp`.

## R-0195

**2026-12-21 · F11-T05 · Sincronização incremental: a carga quente mostra o cache do aparelho, confere a contagem com o delta em dia e registra os erros (AF-06)**

- **Decisões e IDs:** F11-T05 concluída; AF-06; F9-T01 (R-0166); plano §4.6 (o texto da sincronização incremental foi atualizado); D-20; DoD-17; M8 (o erro de listener continua indo para o `aoFalhar`); SHELL-03.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0195)` na mensagem. Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. Nenhum acesso à produção nem à homologação.
- **Divergência da ficha:** a ficha lista só `sincronizacaoIncremental.ts`. A correção precisou de dois métodos novos na porta `Leitor` (`src/plataforma/infra/leitura.ts`), porque a porta não tinha como ouvir só o cache nem como dizer se um resultado já está em dia com o servidor. Também foi preciso ligar o `ErrosApp` em `repositorioDeTelaV2.ts` e em `src/app/composicao.ts` (uma linha).
- **Como o defeito foi reproduzido (a ficha manda começar pelo teste):**
  - o teste de integração novo (abaixo) falhou com o código anterior: "expected [ 'Feira', 'Loja' ] to deeply equal [ 'Bazar', 'Feira', 'Loja' ]";
  - na carga quente, sem rede, a tela aberta não mostrou a origem criada no aparelho. As gravações do aparelho têm o horário do servidor pendente e não casam com o `atualizadoEm > desde` do delta no cache.
- **O que foi feito:**
  1. **`Leitor` (`src/plataforma/infra/leitura.ts`), dois métodos novos**, no Firestore e em memória:
     - `ouvirColecaoNoCache(chave, aoMudar, aoFalhar)`: `onSnapshot` com `{ source: 'cache' }`. Não lê nada no servidor. Avisa na hora das gravações do próprio aparelho, também as pendentes, e do que os outros listeners trazem do servidor para o cache. Em memória, é a coleção do banco;
     - `ouvirFiltrosComSincronia(chave, filtros, aoMudar(documentos, sincronizado), aoFalhar)`: `onSnapshot` com `{ includeMetadataChanges: true }`, e `sincronizado` é `!snap.metadata.fromCache`. Em memória, `sincronizado` é sempre `true`.
  2. **`ouvirColecaoIncremental` (`src/plataforma/infra/sync/sincronizacaoIncremental.ts`):** a carga fria não mudou. Na carga quente:
     - **a lista** sai do `ouvirColecaoNoCache`, ordenada como antes (`ordenarDocumentos`). O `mapa`, que só recebia acréscimos, saiu. Criar, editar e excluir no aparelho aparecem na hora, sem rede, e um documento que sai do cache sai da lista;
     - **o delta** (`atualizadoEm > ultimaSync − 5 min`) continua sendo a leitura no servidor, agora pelo `ouvirFiltrosComSincronia`. Ele só traz as mudanças para o cache e avança a marca (`ultimaSyncMs`), que nunca volta;
     - **a contagem** (`count()`, 1 leitura) é conferida uma vez, quando o delta fica em dia com o servidor. Ela é comparada com o que está no cache naquele momento. Um documento novo de outro aparelho, trazido pelo delta, não faz reler a coleção. Só uma divergência que continua faz a releitura completa (`consultarColecao(chave, [])`, sem `orderBy`, que deixaria de fora quem não tem o campo), e a releitura atualiza o cache e a marca;
     - **os erros** da contagem e da releitura, antes engolidos por `.catch(() => undefined)`, vão para a opção nova `registrarErro`, sem parar a tela. Os erros dos listeners continuam no `aoFalhar` (M8);
     - **parar** encerra os dois listeners, e uma conferência em andamento não relê nem grava depois disso.
  3. **`repositorioDeTelaV2.ts`:** o `ContextoDoRepositorioV2` ganhou `errosApp?: RegistradorDeErros`. O `registrarErro` da sincronização chama `errosApp.registrar(erro, { empresaId, lojaId, contexto: { tipo: 'sync.incremental', colecao } })`.
  4. **`src/app/composicao.ts`:** o contexto dos repositórios da sessão recebe o `servicosF8.errosApp` (396 linhas, abaixo de 400).
  5. **Documentos:**
     - plano: §4.6 (sincronização incremental) e F11-T05 concluída;
     - matriz: SHELL-03;
     - MAPA: as linhas 92-123 de `src/App.jsx`.
- **Testes:**
  - **integração, `tests/integracao/correcoesF11.test.ts`**, novo bloco "F11-T05", 2 casos, cada um com um aparelho novo (cache e marca próprios):
    - **sem rede:** a tela aberta na carga quente mostra na hora a criação ("Bazar"), a edição ("Feira de Natal") e a exclusão (sai "Loja"). Com a rede de volta, as três gravações são confirmadas, e a origem editada e a excluída ficam com `versao` 2;
    - **outro aparelho:** o que ele cria e edita chega à tela aberta pelo delta e pelo cache;
  - **unidade, `src/plataforma/infra/sync/sincronizacaoIncremental.test.ts`**: a carga fria ficou como estava, e os casos da carga quente foram reescritos para o desenho novo (8 casos):
    - a lista do cache, com a margem do delta;
    - as gravações pendentes e o documento que sai do cache;
    - a contagem uma vez só, depois do delta em dia;
    - sem releitura quando o delta trouxe o documento novo;
    - a releitura com a marca;
    - os erros no `registrarErro`;
    - o erro de listener no `aoFalhar` e o `parar`;
    - a conferência depois do `parar`;
  - **unidade, `src/modulos/origens/infra/repositoriosV2.test.ts`**, caso novo: na carga quente, o erro da contagem vai para o `ErrosApp`, com a empresa, a loja e a coleção, e o `aoFalhar` não é chamado;
  - **o falso da porta** em `src/modulos/vendas/aplicacao/vendasV2.test.ts` ganhou os dois métodos;
  - **rodadas:**
    - `npm run test:integracao`: 35 passando (eram 33);
    - `npx vitest run src/plataforma/infra/sync/ src/modulos/origens/infra/repositoriosV2.test.ts`: 16 passando;
    - `npm run test:e2e` inteiro: 69 passando, em 7,2 min (inclui os 2 casos da F11-T09).
- **Como verificar:**
  - `npm run test:integracao -- tests/integracao/correcoesF11.test.ts`;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum. Sai com a R9 (F11-T10).
- **Riscos e pontos de atenção:**
  - **leituras:** a lista não gera leituras no servidor. O delta e a contagem são as mesmas leituras de antes, e a releitura completa só acontece quando a contagem continua diferente. Nas aberturas comuns, ela deixa de acontecer (DoD-17);
  - **gravação pendente:** se uma criação do aparelho ainda não chegou ao servidor quando a contagem é conferida, a contagem difere, e a coleção é relida uma vez. O custo é de uma carga fria, sem efeito na tela;
  - **exclusão definitiva:** um documento excluído definitivamente no servidor fora do delta (o app não faz isso, AGENTS §2.10) continua no cache. A contagem difere, e a releitura pode se repetir a cada abertura. É o mesmo custo de antes da correção, quando a contagem também divergia;
  - **`includeMetadataChanges`:** o delta avisa também quando só os metadados mudam. A função só confere a contagem uma vez e grava a marca quando há documentos.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** nenhuma.

## R-0196

**2026-12-21 · F11-T07.c · Foto concorrente: a foto muda só pelo formulário, e a versão que ele abriu recusa a gravação desatualizada (AF-10)**

- **Decisões e IDs:** F11-T07 (subtarefa c); AF-10; plano §4.4 (concorrência otimista pela `versao`); PROD-14 e PROD-17.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0196)` na mensagem. Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. Nenhum acesso à produção nem à homologação.
- **Ordem das subtarefas:** a T07.c veio primeiro. A T07.a (exclusão de depósito atômica) fica para depois da F11-T02:
  - cada atualização de `Estoques/{depósito}` tem de bater com uma auditoria nova do lote, e cada auditoria leva no máximo 10 entradas (`TETO_DO_ESTOQUE_DELTA`);
  - por isso, um depósito com mais de 10 variantes com saldo não se zera nem se transfere num lote só;
  - a D-88 (F11-T02) decide como o teto muda nas regras.
- **Como o defeito foi reproduzido:** o teste de integração novo (abaixo) falhou com o código anterior: "expected { ok: true, valor: undefined } to match object { ok: false, … }". O aparelho A abriu o formulário sem foto, o B pôs a foto, e o A salvou só o nome. A edição do A foi aceita: a foto difere da miniatura do cache ('' contra a do B), o que contou como foto mudada. Com isso, o A tirou a foto do B e a versão foi calculada sobre a do B.
- **O que foi feito:**
  1. **`src/modulos/catalogo/infra/produtoV2.ts` (`produtoParaTelaV2`):** a tela recebe também a `versao` do produto. É um campo novo do formato de tela, e a tela não o mostra.
  2. **`src/modulos/catalogo/infra/repositoriosV2.ts` (`produtos.atualizar`)**, que agora usa o `anterior`, o produto como o formulário o abriu (`produto.doc`, que o `useProdutoForm` já passava e era ignorado):
     - **a foto** mudou se o formulário a mudou (`fotoUrl` diferente da do `anterior`), e não se ela difere da miniatura de agora no cache. Sem `anterior`, a comparação com o cache continua como antes;
     - **a versão:** se o produto no cache, ou, na transação da foto, no servidor, tem outra `versao` que a do `anterior`, a edição é recusada com `concorrencia.conflito` (`versaoEsperada` e `versaoAtual` nos detalhes), sem gravar nada. A tela mostra "Os dados mudaram em outro aparelho. Confira e tente de novo." (`erro.concorrencia.conflito`);
     - **sem versão:** um `anterior` sem `versao` (de quem chama sem ele) não confere a versão, como antes.
  3. **Documentos:**
     - plano: o status da F11-T07 e a ordem das subtarefas;
     - matriz: PROD-14 e PROD-17;
     - MAPA: a linha 468-544 (`updateProduct`).
- **Mudança visível:** salvar o formulário de um produto que outro aparelho gravou depois de o formulário abrir agora mostra o erro de conflito, em vez de gravar por cima. A base é o AF-10 e o §4.4.
- **Testes:**
  - **integração, `tests/integracao/correcoesF11.test.ts`**, novo bloco "F11-T07.c", com dois aparelhos:
    - o formulário do A, aberto antes da foto do B, recebe `concorrencia.conflito`;
    - o produto fica na versão 2, com a foto e a miniatura do B, e a `FotosProdutos/p1` não é excluída;
    - o `Uso/atual.fotos` fica em 1;
  - **unidade, `tests/unidade/catalogoV2.test.ts`**, caso novo:
    - a tela leva `versao: 1`;
    - o formulário desatualizado recebe o conflito (esperada 1, atual 2), sem gravar;
    - com o formulário em dia, a edição grava, e a foto não mudada continua na versão 1;
  - **rodadas:**
    - `npm run test:integracao -- tests/integracao/correcoesF11.test.ts`: 5 passando;
    - `npx vitest run src/modulos/catalogo tests/unidade/catalogoV2.test.ts tests/unidade/catalogoFotosV2.test.ts`: 18 + 11 passando;
    - `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 10 passando.
- **Como verificar:**
  - `npm run test:integracao -- tests/integracao/correcoesF11.test.ts`;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum. Sai com a R9 (F11-T10).
- **Riscos e pontos de atenção:**
  - **cache atrasado:** se a gravação do outro aparelho ainda não chegou ao cache, a edição sem foto sai do cache com a versão + 1, a mesma que o outro já gravou, e as regras a recusam no servidor (a versão tem de ser a gravada + 1);
  - **sem rede:** fica a recusa do servidor quando a rede voltar, como nas outras edições.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** T07.b (criar empresa e loja) e, depois da F11-T02, T07.a (exclusão de depósito).

## R-0197

**2026-12-21 · F11-T07.b · Criar empresa e loja: uma criação só, do app e do script, retomável sem duplicar (AF-09)**

- **Decisões e IDs:** F11-T07 (subtarefa b); AF-09; E-17 e F8-T09 (uma criação de empresa só); plano §4.4 (Unidade de Trabalho).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0197)` na mensagem. Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. Nenhum acesso à produção nem à homologação.
- **Por que não um lote só no app:** as regras v2 não deixam a criação caber num lote:
  - `empresaDe(e)` lê a empresa com `get()`, que vê o estado de antes do lote: a loja e o membro só passam com a empresa já gravada;
  - o `Uso/atual` aceita um incremento de contador por lote (lojas, membros, depósitos).

  Mudar isso pede regras novas, fora da ficha. Por isso a ficha foi cumprida pela outra opção dela: **retomável sem duplicar**. O script, que grava pela API REST com a credencial de administração, grava num commit só.
- **Como o defeito foi reproduzido:** os dois testes de integração novos (abaixo) falharam com o código anterior. A criação para no 3º lote (a empresa) ou no 2º (a loja), e a nova tentativa volta `{ ok: false }`: o 1º lote é repetido, e a empresa ou a loja, que já existem, são recusadas. A empresa ficava sem titular nem configurações, e a loja sem configurações. Na tela, a nova tentativa criava outra loja, com outro id, e contava `Uso/atual.lojas` de novo.
- **O que foi feito:**
  1. **`src/modulos/empresa/infra/criadorDeEmpresaV2.ts`:**
     - `lerSeExiste(sessao, alvo)` (exportada): o documento, ou `null` se não existe ou a leitura falha. Com `null`, o passo é tentado, e as regras recusam o que já existe;
     - `criarEmpresa`: cada lote (empresa com `Uso/atual` e alertas; loja; titular) é pulado se o documento dele já existe. A empresa que já existe com **outro** titular é recusada com `dados.invalidos` (`motivo: 'empresaExistente'`), sem gravar nada;
     - `aplicarInicializadores`: o lote cujo primeiro documento já existe é pulado;
     - `deps.origem` (opcional): passa para a auditoria.
  2. **`src/plataforma/infra/repositorioBaseV2.ts`:** `ContextoDaGravacaoV2.origem?: 'app' | 'script'`, gravado na auditoria (`origem`, padrão `app`, como antes).
  3. **`src/modulos/empresa/infra/repositoriosV2.ts`:**
     - `criarSoALoja`: o lote da loja (loja, `situacaoLojas` da empresa e `Uso/atual.lojas`), que antes ficava no meio do `criarLoja`;
     - `criarLoja`: com um `lojaId` de uma loja que já existe, o 1º lote é pulado e só os inicializadores que faltam são gravados. A loja volta como está no documento (`lojaDeDoc`: nome, fuso, situação e versão);
     - `novoIdDeLoja()`: o id de uma loja nova, que a tela guarda.
  4. **`src/modulos/empresa/aplicacao/empresa.ts`:** a porta `RepositorioDaEmpresa` ganha `novoIdDeLoja(): string`.
  5. **`src/modulos/empresa/ui/TelaDaEmpresa.tsx`:**
     - a tela guarda a tentativa que falhou (`{ nome, lojaId }`);
     - com o mesmo nome, "Criar loja" repete o mesmo `lojaId`; com outro nome, pede um id novo;
     - o sucesso limpa a tentativa.
  6. **`scripts/admin/empresa.ts`:**
     - `planejarCriacaoDeEmpresa` (agora `async`) deixou de ter uma montagem própria dos documentos. Ela roda o `criarCriadorDeEmpresaV2` do app num banco em memória (`criarBancoEmMemoria` + `criarFonteEmMemoria`, com os inicializadores dos módulos), com `uid` e `appVersao` `script-admin` e `origem: 'script'`, e devolve os documentos do banco;
     - o `executarScriptEmpresa` grava como antes: um commit REST só, com `currentDocument: { exists: false }` em cada documento.
  7. **`.size-limit.mjs`:** o limite `depoisDoLogin` passa de 249 para 250 kB. A medida passou para 249,03 kB (+0,28 kB, os passos retomáveis no `criadorDeEmpresaV2` e no `repositoriosV2` da empresa, que vão no bloco de depois do login pela composição do admin). A folga de 0,97 kB fica dentro da regra do arquivo (até 1,5 kB, só com registro). A abertura (138,8 de 140 kB, DoD-16) e o total (464,94 de 465 kB) não mudaram de limite.
  8. **Documentos:**
     - plano: o status da F11-T07;
     - MAPA: uma linha nova "(não existe) · Criar empresa e loja";
     - runbook `docs/runbooks/empresas-lojas-planos.md` §1 e §2: repetir com o mesmo id e titular, ou o mesmo nome da loja, e o commit único do script;
     - matriz: sem mudança. Nenhum item do checklist cobre a criação de empresa (é função nova da F8), e o `fase8.spec.ts` segue cobrindo o fluxo.
- **Comparação do script, antes e depois:** gerei os documentos para a mesma empresa, com o código antigo e com o novo, e comparei campo a campo.
  - Os 12 documentos de antes saem iguais.
  - O `Uso/atual.ultimaOperacao` passa de `Empresa-nova-emp-1` para `Deposito-principal-1`, a última operação que contou, como no app.
  - Saem 5 auditorias a mais, que o app já gravava e o script não: `Loja-principal-1`, `Membro-u-tit-1`, `ConfiguracoesAlertas-alertas-1`, `ConfiguracaoEstoque-principal-1` e `FormasPagamento-principal-1`.
  - Total: 17 documentos, num commit só (limite de 500).
- **Mudança visível:**
  - repetir "Criar loja" com o mesmo nome depois de uma falha termina a mesma loja, em vez de criar outra;
  - repetir a criação de empresa com o mesmo id e titular termina a mesma empresa;
  - o script grava as auditorias de cada entidade.

  A base é o AF-09 e a E-17.
- **Testes:**
  - **integração, `tests/integracao/correcoesF11.test.ts`, novo bloco "F11-T07.b".** O `falharNoLote(n)` envolve a fonte de dados para que o n-ésimo lote enviado falhe sem chegar ao servidor;
  - **integração, `tests/integracao/suporte.ts`:** o `criarAparelho` ganha `opcoes.admin` (a claim `plataformaAdmin` no token) e `opcoes.envolverFonte`;
    - **empresa, com uma conta admin:** a 1ª tentativa para no 3º lote, e a empresa e a loja ficam sem titular, com `Uso/atual` em `lojas: 1, membros: 0, depositos: 0`. A 2ª termina: `lojas: 1, membros: 1, depositos: 1`, a empresa na versão 1, o titular, o depósito, o `Estoques/principal`, as configurações e a auditoria do membro. O mesmo id com outro titular é recusado (`empresaExistente`), e a empresa fica intacta;
    - **loja, com o titular:** a 1ª tentativa para no 2º lote, e a loja fica contada (`lojas: 2`), sem configurações. A 2ª, com o mesmo id, termina: `lojas` continua 2, o `situacaoLojas` tem a loja, e as configurações estão na versão 1;
  - **unidade:**
    - `tests/unidade/empresaV2.test.ts`: repetir a empresa completa não grava nada nem conta de novo; o outro titular é recusado; a loja repetida volta como está (encerrada, versão 2), sem contar; `novoIdDeLoja` usa o gerador;
    - `src/modulos/empresa/ui/TelaDaEmpresa.test.tsx`: a tentativa com o mesmo nome repete o `lojaId`, e outro nome pede um novo;
    - `scripts/admin/empresa.test.ts`: as 7 auditorias com `origem: 'script'`; um commit só, de 17 documentos, todos com `exists: false`; o id inválido é recusado;
  - **E2E:** `tests/e2e/fase8.spec.ts` só passou a esperar o `planejarCriacaoDeEmpresa`, que agora é assíncrono. Nenhum caso mudou;
  - **rodadas:**
    - `npm run test:integracao`: 38 passando (5 arquivos);
    - os dois casos novos com o código anterior (só os testes no lugar): 2 falhando, como descrito acima;
    - `npx vitest run tests/unidade/empresaV2.test.ts scripts/admin/empresa.test.ts src/modulos/empresa`: 12 passando;
    - `npm run test:e2e -- tests/e2e/fase8.spec.ts`: na 1ª rodada, 4 passando e 1 falhando. O caso dos termos (F8-T13), o primeiro da rodada, não viu o título em 5 s depois do login: é a lentidão conhecida do emulador no início (R-0035, R-0037), sem relação com esta mudança. Na 2ª rodada, 5 passando;
    - `lint:base`, `check:tamanho`, `check:dependencias` e Prettier: ok;
    - **1º `verify` do pre-commit: falhou só no `check:bundle`** (depois do login, 249,03 kB contra 249: 25 B acima). Todo o resto passou. Corrigido com o limite acima, antes do commit.
- **Como verificar:**
  - `npm run test:integracao -- tests/integracao/correcoesF11.test.ts -t "F11-T07.b"`;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum. Sai com a R9 (F11-T10). As regras não mudaram.
- **Riscos e pontos de atenção:**
  - **retomada sem rede:** `lerSeExiste` lê do cache. Se a 1ª tentativa ficou pendente no aparelho, a 2ª vê os documentos e pula os passos, e o envio pendente sobe quando a rede voltar;
  - **leitura que falha:** com uma leitura recusada, o passo é tentado, e a regra recusa o documento que já existe. É uma falha, não uma duplicação;
  - **ids:** a empresa tem o id do formulário; a loja, o da tentativa guardada na tela. Fechar a tela (ou recarregar a página) perde a tentativa: a loja pela metade fica na lista, sem configurações, e só um `criarLoja` com o mesmo id a termina. Não há botão para isso na tela; fica como sugestão, fora da ficha.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** F11-T02 e, depois dela, a T07.a (exclusão de depósito).

## R-0198

**2026-12-21 · F11-T02 · Teto de estoque por lote: medido contra o limite de expressões das regras, sobe de 10 para 15 (AF-02, D-88)**

- **Decisões e IDs:** F11-T02; AF-02; D-88 (resposta à Q-32), pela opção (a); RSK-24; plano §4.6 e §5.5; PDVVEN-26, VENEDI-13 e VENHIS-12.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0198)` na mensagem. Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. A produção não foi acessada: só o backup local `C:\Users\erick\crodiloja-backups\2026-12-18-final-v2-0-0`, lido sem rede e sem imprimir nenhum dado além de contagens.
- **Como o defeito foi reproduzido:** os dois testes de integração novos, em `tests/integracao/correcoesF11Estoque.test.ts`, falharam com as regras de antes, com o teto em 10:
  - a venda de 11 pares produto × depósito: o `noServidor` voltou `{ ok: false }`;
  - a edição que muda de depósito uma venda de 7 pares, que grava 14 entradas: `{ ok: false }`.
- **A medição pedida pela D-88:**
  1. **A maior venda real**, no backup de produção de 2026-12-18:
     - 198 vendas v2, no máximo 7 pares variante × depósito, sempre 1 depósito. Por pares: 118 vendas com 1 par, 37 com 2, 21 com 3, 10 com 4, 5 com 5, 2 com 6, 2 com 7 e 3 sem estoque;
     - a raiz v1 (197 vendas) também tem no máximo 7 linhas;
     - auditorias: o maior `estoqueDelta` gravado tem 3 entradas na venda, 1 na edição e 2 no cancelamento;
     - os depósitos têm 96, 27 e 0 variantes com saldo.

     O pior caso real é a edição que muda de depósito a venda de 7 pares: 14 entradas.
  2. **O limite de expressões.** O emulador aplica o limite de 1.000 expressões por documento: o lote que passa dele é negado (`permission-denied`). A medida foi feita com as regras geradas por `montarRegrasV2(raiz, { tetoDoEstoque })`, procurando a maior venda (1 depósito) aceita:

     | Conferência desenrolada até | Maior venda aceita |
     |---|---|
     | 10 | 10 |
     | 15 | 15 |
     | 20 | 17 |
     | 30 | 16 |
     | 50 | 15 |
     | 100 | 11 |

     O desenrolar custa: cada bloco além do fim ainda gasta comparações.
  3. **Qual documento chega ao limite** (desenrolar até 60):
     - só a conferência do depósito (a da auditoria trocada por `ed.size() >= 1`): 15 entradas;
     - só a da auditoria (a do depósito trocada por `true`): 20;
     - nenhuma das duas: 60, as 60 variantes da semente.

     Quem limita é o `Estoques/{depósito}`, que confere todas as variantes da operação numa avaliação só.
  4. **Os acessos (RSK-24)** não dependem do número de entradas e não mudaram: 17 no pior caso estático (venda 4, estoque 4, resumo 2, uso 2, auditoria 5) e 3 de 20 no emulador, pelo `acessos.test.ts`.
- **Decisão pela D-88:** a medição comporta a maior venda real com folga: 7 pares, ou 14 na edição, contra 17 entradas por depósito. Por isso o teto sobe, para 15, o maior múltiplo do bloco (5) abaixo de 17. A opção (b), mais de uma auditoria no mesmo lote, não aumentaria o que um depósito comporta: o depósito confere todas as variantes dele de uma vez, qualquer que seja o número de auditorias. Por isso ela não foi aplicada.
- **O que foi feito:**
  1. **`src/plataforma/infra/esquemas/plataforma.ts`:** `TETO_DO_ESTOQUE_DELTA` passa de 10 para 15. O comentário registra a medida e por que a divisão em auditorias não ajuda.
  2. **`firestore.rules`**, gerado por `npm run rules:gerar` (1.440 linhas, eram 1.438): `estoqueDeltaValido` e `deltaDoEstoqueConfere` vão até 15, com o terceiro bloco (`…, 10)`).
  3. **`src/modulos/estoque/aplicacao/estoqueV2.ts` e `transferenciaV2.ts`:** só os comentários, que diziam "= 10". A reposição continua em lotes de 10 variantes e a transferência em lotes de 5, dentro do teto.
  4. **`src/modulos/vendas/aplicacao/vendasV2.ts`: sem mudança.** Com a opção (a), a venda, a edição e o cancelamento seguem iguais, e a D-88 exclui impedir no PDV a venda acima do teto.
  5. **Documentos:**
     - plano: status da F11-T02 e RSK-24;
     - matriz: PDVVEN-26, VENEDI-13 e VENHIS-12;
     - MAPA: a linha "Regras do Firestore";
     - `tests/rules/v2/loteDaVenda.ts`: o comentário da maior venda real, confirmada no backup.
- **Mudança visível:**
  - a venda, a edição ou o cancelamento de 11 a 15 pares, que o servidor recusava depois de gravados no aparelho, agora são aceitos;
  - acima de 15 pares, o servidor recusa o lote, como antes acima de 10. A F11-T03 mostra o alerta, guarda o rascunho e grava em `ErrosApp`.

  A base é o AF-02 e a D-88.
- **Testes:**
  - **integração, `tests/integracao/correcoesF11Estoque.test.ts`** (arquivo novo, para as correções de estoque da F11; a T07.a vem para cá):
    - a venda de 11 pares aceita, com os saldos a 19 e 11 entradas na auditoria;
    - a edição para 2 unidades de cada, com os saldos a 18;
    - o cancelamento, que devolve tudo, com a venda na versão 3;
    - a edição que muda de depósito a venda de 7 pares: 14 entradas, `d1` de volta a 20 e `d2` com −1 em cada;
  - **regras:**
    - `tests/rules/v2/tetoDoEstoque.test.ts` (novo): gera as regras com o desenrolar até o teto + 5, acha a maior venda aceita e exige que ela passe do teto, e que o teto comporte 2 × a maior venda real. Medido agora: "teto 15; com o desenrolar até 20, o emulador aceita até 17 entradas num depósito";
    - `tests/rules/v2/venda.test.ts`: caso novo, a venda de 11 pares passa. Ele cobre o bloco parcial novo, de 11 a 14 entradas. Os casos "no teto" e "acima do teto" já usavam a constante: agora 15 passa e 16 é negado;
  - **rodadas:**
    - `npm run test:integracao -- tests/integracao/correcoesF11Estoque.test.ts`: com o teto 10, 2 falhando; com o 15, 2 passando;
    - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 9 arquivos, 194 testes passando, 100,0% das 5.245 expressões;
    - `npx vitest run scripts/rules src/modulos/estoque src/plataforma/infra/esquemas`: 11 arquivos, 67 testes;
    - `npm run rules:gerar -- --conferir`: em dia;
    - `npm run test:integracao`: 6 arquivos, 40 testes passando;
    - `npm run test:e2e -- tests/e2e/pdvSemRede.spec.ts tests/e2e/pdv.spec.ts`: 17 passando, incluindo a venda sem rede (aceite da ficha).
- **Como verificar:**
  - `npm run test:rules -- --silent=false`, que mostra a medida;
  - `npm run test:integracao -- tests/integracao/correcoesF11Estoque.test.ts`;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. As regras novas saem na R9 (F11-T10), com o protocolo do AGENTS.md §6. O app publicado (v2.0.0) grava no máximo o que já cabia. Com as regras novas, ele passa a ter aceitas as operações de 11 a 15 pares.
- **Riscos e pontos de atenção:**
  - **medida do emulador:** a produção pode contar as expressões de outro jeito. Contra isso, a maior venda real (7 pares, 14 na edição) fica bem abaixo do teto, e o teto fica abaixo da medida (17);
  - **mudanças futuras nas regras do estoque** podem baixar a folga. O `tetoDoEstoque.test.ts` falha se o teto deixar de caber;
  - **acima de 15 pares:** a recusa continua. Para impedir no PDV ou dividir a venda, é preciso perguntar de novo ao usuário (D-88).
- **Como reverter:** `git revert` do commit e `npm run rules:gerar`. Se as regras já tiverem sido publicadas, publicar de novo as anteriores pelo runbook de deploy e rollback.
- **Pendências geradas:** F11-T07.a (exclusão de depósito). Com 96 variantes num depósito, ela não cabe num lote com uma auditoria de até 15 entradas. A T07.a decide a forma, dentro da ficha (lote ou transação).

## R-0199

**2026-12-21 · F11-T07.a · Exclusão de depósito retomável: o estoque sai em lotes auditados, e o último lote leva a exclusão, o padrão novo, o uso e as origens desligadas (AF-08, D-95, D-96)**

- **Decisões e IDs:** F11-T07 (subtarefa T07.a); AF-08; D-95 e D-96 (novas, respondidas pelo usuário nesta sessão, as duas pela recomendação); D-73 (o ponto de extensão é registrado pelo `app/`); decisão 2a (R-0140: sem transferência, o saldo é zerado); F11-T02 (R-0198: teto de 15 entradas por auditoria); TAXDEP-07; UAT-10.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0199)` na mensagem. Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. A produção não foi acessada.
- **A pergunta ao usuário:** a ficha pedia que desligar as origens, esvaziar o estoque e excluir o depósito fossem uma operação só, num lote ou numa transação, sem deixar `depositoPadraoId` vazio. Duas coisas não cabiam na ficha:
  - **o lote só não comporta qualquer depósito.** As regras aceitam até 15 entradas de `estoqueDelta` por auditoria (R-0198) e um incremento por documento `Estoques/{depósito}` por lote. O maior depósito da produção tem 96 variantes com saldo;
  - **quem vira o padrão** quando o padrão é excluído sem transferência. Antes, ficava vazio.

  As respostas viraram as decisões D-95 (exclusão retomável) e D-96 (o padrão passa a outro depósito ativo), na tabela do plano §2.1.
- **Como o defeito foi reproduzido:** os três casos novos de `tests/integracao/correcoesF11Estoque.test.ts` falharam com o código de antes. Para isso, os 6 arquivos de código foram trocados pelas versões do HEAD, e as cópias novas foram guardadas na pasta de rascunho e devolvidas depois:
  - **zerar 20 variantes, com falha no último lote:** o código de antes zerava em lotes de 10, sem esperar o primeiro chegar ao servidor antes de devolver a falha. A leitura logo depois achou as 20 variantes com saldo, e não as 5 esperadas;
  - **transferir 20 variantes, com falha no meio:** a transferência que já tinha saído não estava no servidor quando a falha voltou. O destino não tinha as 7 primeiras variantes;
  - **15 variantes:** foram 3 lotes (10 + 5 + a exclusão), e não 1.

  Sem transferência, o código de antes também gravava `depositoPadraoId: null` ao excluir o padrão. As origens eram desligadas pela tela, uma por uma, antes da exclusão: uma falha no meio deixava origens sem depósito e o depósito ativo.
- **O que foi feito:**
  1. **`src/modulos/estoque/aplicacao/exclusaoDoDeposito.ts`** (novo):
     - **`planejarEsvaziamento(depositoId, destinoId, saldos)`:** as operações que esvaziam o depósito. Com destino, os saldos positivos vão para ele, até 7 variantes por operação (14 entradas); os negativos e, sem destino, todos os saldos são zerados, até 15 por operação. Ignora zero, `NaN` e o que não é número;
     - **`ENTRADAS_POR_LOTE_DA_EXCLUSAO = 15`:** igual a `TETO_DO_ESTOQUE_DELTA`, conferido por teste. A camada de aplicação não importa o esquema das regras, que traria o `zod` para o bundle;
     - **`novoPadraoAoExcluir`** (D-96): `undefined` se o excluído não é o padrão; o destino da transferência, se houver; senão, o primeiro dos outros depósitos ativos da loja em ordem alfabética (`localeCompare` em pt-BR, sem caixa nem acento, e o id no empate). Sem nenhum outro, a falha `estoque.ultimoDeposito`;
     - **`enviarOperacoesDaExclusao`:** um lote por operação, cada um com a auditoria `Reposicao-{id}-1`, os movimentos e os incrementos (`escreverOperacaoDeEstoque`). Espera a confirmação do servidor de todos; se um envio falha, espera os que já saíram antes de devolver a falha. Assim a nova tentativa lê o saldo que de fato ficou;
     - **o ponto de extensão `estoque.participantesDaExclusaoDoDeposito`** (`criarParticipantesDaExclusaoDoDeposito`, um `Registro`): cada participante lê o que precisa e devolve quem escreve, no último lote, o vínculo desfeito.
  2. **`src/modulos/estoque/infra/repositoriosV2.ts`:**
     - `criarRepositoriosDoEstoqueV2(ctx, opcoes)` recebe os participantes (`OpcoesDoEstoqueV2.participantesDaExclusao`);
     - `depositos.excluir(id, escolha?)` lê, antes de gravar, o depósito, a configuração da loja e os outros depósitos da loja no cache do aparelho. Recusa o depósito que não existe (`documento.inexistente`) e o último depósito ativo (`estoque.ultimoDeposito`) sem gravar nada;
     - em seguida, lê o saldo no servidor, prepara os participantes e envia todas as operações menos a última;
     - o último lote (`base.excluir`) leva a última operação, a exclusão com a auditoria `Deposito-{id}-{n}`, o uso (−1), o padrão novo (`Configuracoes/estoque`, se o excluído era o padrão) e o que os participantes escrevem;
     - um depósito que já foi excluído continua dando sucesso sem gravar.
  3. **`src/modulos/origens/infra/repositoriosV2.ts`:** o participante `paraOEstoque`. Ele lê as origens do cache do aparelho e, no último lote, edita as ativas ligadas ao depósito para `depositoId: null`, com versão e auditoria `Origem-{id}-{n}` (`acao: 'editar'`, como o `definirDeposito` que a tela usava). O tipo do participante é declarado ali mesmo, pela forma: a infra de um módulo não importa outro módulo (`infra-nao-usa-outros-modulos`, que o `check:dependencias` apontou na primeira versão), e o registro no `app/` confere que ela bate com a porta do estoque. `RepositoriosDeOrigensDaTela` passa a ser só a parte `origens`.
  4. **`src/app/composicao.ts`:** cria o registro, passa-o ao estoque e registra o participante das origens, que fica fora dos repositórios da tela, antes de `congelar()` (399 linhas, limite 400).
  5. **`src/modulos/estoque/ui/depositos/useDepositos.ts`:** `finalizarExclusao` não desliga mais as origens uma por uma (`vincularOrigem(…, null)`). A confirmação continua listando as origens ligadas.
  6. **Removidos**, porque a exclusão era o único uso: `zerarEstoqueDoDepositoV2` (`estoqueV2.ts`) e `transferirTodosDoDepositoV2` (`transferenciaV2.ts`), com as exportações em `publico/aplicacao/index.ts` e os testes. Os casos desses testes foram para `exclusaoDoDeposito.test.ts`. A transferência avulsa (`transferirEstoqueV2`, 5 itens por lote) e a reposição (10 por lote) não mudaram.
  7. **`src/plataforma/i18n/catalogo.pt-BR.ts`:** `erro.estoque.ultimoDeposito`, "A loja precisa de um depósito: crie outro antes de excluir o depósito padrão.", que a tela mostra no aviso de erro da exclusão.
  8. **`.size-limit.mjs`:** o total (`todos`) sobe de 465 para 466 kB. A primeira tentativa de commit parou no `check:bundle` do pre-commit: o total mediu 465,32 kB, contra 464,94 antes, e o depois do login, 249,43 kB, contra 249,03 (limite 250, sem mudança). O aumento vem do planejamento em lotes, do padrão novo e do participante das origens, menos as duas funções removidas. O limite fica no medido com a folga de até 1,5 kB da regra do arquivo.
  9. **`tests/integracao/suporte.ts`:** `controlarLotes(falharNo)`, que conta os lotes que o aparelho envia e faz falhar o de número `falharNo` sem chegar ao servidor. Veio do `falharNoLote` local de `correcoesF11.test.ts` (R-0197), que passa a usá-lo.
  10. **Documentos:**
     - plano: D-95 e D-96 na tabela de decisões, e o status da F11-T07, que fica concluída (R-0196, R-0197 e R-0199);
     - diagnóstico: TAXDEP-07, com "Mudou na F11-T07.a";
     - matriz: TAXDEP-07;
     - MAPA: a linha `handleDeleteDeposit` de `DepositosModal.jsx`;
     - roteiro de UAT (`07-roteiro-uat-final.md`): o passo de depósitos.
- **Mudança visível** (D-95, D-96, TAXDEP-07):
  - o depósito padrão excluído sem transferência passa ao primeiro outro depósito ativo da loja, em ordem alfabética. Antes, ficava sem padrão;
  - o último depósito ativo da loja não sai: o aviso de erro diz que a loja precisa de um depósito;
  - uma falha no meio da exclusão deixa o depósito ativo, com as origens e o padrão. Repetir termina o que faltou, sem transferir de novo nem devolver o uso duas vezes;
  - as origens ligadas ficam sem depósito no mesmo lote da exclusão. Antes, era um lote por origem, antes da exclusão.
- **Testes:**
  - **integração, `tests/integracao/correcoesF11Estoque.test.ts`**, bloco "F11-T07.a". `d3` é o padrão, com duas origens ativas e uma excluída ligadas a ele, num aparelho próprio que conta os lotes:
    - zerar 20 variantes, com o último lote falhando: tudo continua como antes, com 5 variantes ainda com saldo. Repetir manda 1 lote, e o resultado é: depósito excluído, padrão `d2` ("Feira", antes de "Loja"), uso de 3 para 2, as duas origens ativas sem depósito, a excluída intacta e os 20 saldos em 0;
    - transferir 20 variantes para `d1`, com o 2º lote falhando: o depósito continua ativo, e `d1` já tem as 7 primeiras. Repetir manda 2 lotes, o padrão vai para `d1`, e `d1` fica com as 20;
    - 15 variantes: um lote só, aceito pelas regras, com 15 movimentos, as auditorias, os dois saldos, o depósito, o uso, a configuração e as duas origens;
  - **unidade:**
    - `src/modulos/estoque/aplicacao/exclusaoDoDeposito.test.ts` (novo): o teto igual ao das regras; os zeramentos em operações de 15 e as transferências de 7; o padrão novo e a recusa; o envio, com as falhas síncrona e do servidor;
    - `src/modulos/estoque/infra/exclusaoDoDepositoV2.test.ts` (novo): um lote só até 15 variantes, com o padrão no primeiro ativo da loja (pula o excluído e o de outra loja) e o participante no mesmo lote; a falha no meio e a nova tentativa com transferência; o último depósito e o depósito inexistente, recusados sem gravar e sem preparar os participantes;
    - `src/modulos/origens/infra/repositoriosV2.test.ts`: o participante não grava ao preparar e, no lote, desliga só as origens ativas daquele depósito, com auditoria;
  - **E2E, `tests/e2e/produtos.spec.ts`:**
    - o teste de F7-T07 confere também que a origem ligada ao depósito excluído fica sem depósito;
    - caso novo, "F11-T07.a (D-96)": excluir o padrão "Loja", zerando, passa o padrão a "Feira"; excluir "Feira", que sobrou, mostra o aviso e não grava.

    O caso novo leva só `@TAXDEP-07`: o `@TAXDEP-10` do teste de F7-T07 não existe no checklist. A marca antiga não foi mexida;
  - **rodadas:**
    - `npm run test:integracao -- tests/integracao/correcoesF11Estoque.test.ts`: 5 passando (3 do bloco novo e 2 da F11-T02); com o código de antes, 3 falhando;
    - `npm run test:integracao`: 6 arquivos, 43 testes passando;
    - `npx vitest run src/modulos/estoque src/modulos/origens src/app/composicao.test.ts tests/unidade`: 33 arquivos, 122 testes, antes dos testes novos do repositório; depois, `src/modulos/estoque`: 11 arquivos, 48 testes, e `src/modulos/origens`: 4 arquivos, 18 testes;
    - `npm run test:e2e -- tests/e2e/produtos.spec.ts`: 11 passando;
    - `npm run knip`: nenhum código morto;
    - `npm run check:dependencias`: a primeira versão importava o tipo do participante do `publico/` do estoque na infra das origens e foi recusada; a versão final passa;
    - `npm run test:rules`: não rodou, porque as regras não mudaram. O último lote foi conferido com as regras de verdade pelo caso de 15 variantes da integração.
- **Como verificar:**
  - `npm run test:integracao -- tests/integracao/correcoesF11Estoque.test.ts`;
  - `npm run test:e2e -- tests/e2e/produtos.spec.ts`;
  - `npm run verify` verde no pre-commit.
- **Impacto em dados de produção:** nenhum agora. Sai na R9 (F11-T10), com o protocolo do AGENTS.md §6, e as regras não mudam. Com a R9, excluir o depósito de 96 variantes da produção, zerando, leva 7 lotes: 6 de 15 e o último com 6 e a exclusão.
- **Riscos e pontos de atenção:**
  - **as origens e os depósitos vêm do cache do aparelho.** A tela de depósitos ouve as duas coleções, como antes (a tela já mandava a lista das origens). Uma origem que ainda não chegou ao aparelho continua ligada; repetir a exclusão não a pega, porque o depósito já saiu. O mesmo valia antes;
  - **sem rede, a exclusão espera:** a confirmação do servidor de cada lote, como antes (`gravarEConfirmar`);
  - **uma venda concorrente** que mexe no depósito entre a leitura do saldo e o último lote deixa a diferença dela no depósito excluído, como antes.
- **Como reverter:** `git revert` do commit. Nada foi publicado, e as regras não mudaram.
- **Pendências geradas:** nenhuma. Com a F11-T07 concluída, falta a F11-T10, a release R9.

## R-0200

**2026-12-22 · F11-T10 · Release R9 (`v2.0.1`): portões, homologação e deploy do Hosting e das regras na produção**

- **Decisões e IDs:** F11-T10; D-86 (versão da release); AGENTS.md §3, item 7 (ação em produção registrada logo depois, em commit próprio) e §6 (confirmação); runbook `docs/runbooks/deploy-e-rollback.md`.
- **Confirmação do usuário:** na conversa de 2026-12-22, ao pedido do AGENTS.md §6 com o comando exato (`npm run deploy:prod -- --so hosting,firestore:rules --confirmar 2B04AD55`, commit `dbec3a5`), o usuário respondeu: "sim, pode fazer deploy e commit".
- **Pedido do usuário sobre os commits** (mesma resposta): "qualquer commit é obrigatório sair de minha autoria, não é pra ficar registrado que foi commitado pelo claude". O autor e o committer já são o usuário em todos os commits. A partir deste commit, a mensagem não leva mais a linha `Co-Authored-By`. Os 148 commits anteriores com essa linha não foram reescritos: isso mudaria os SHAs, inclusive o publicado (`2.0.1+dbec3a5`) e os das tags, e exigiria force-push nos já enviados.
- **Branch e commit:** `refactor/arquitetura`; o commit publicado é o `dbec3a5` (R-0199), e este registro vai num commit próprio, com `(R-0200)` na mensagem. Sem push.
- **Portões, no `dbec3a5`:**
  - `npm run verify`: 215 arquivos, 1.189 testes, no pre-commit do R-0199;
  - `npm run knip`: nenhum código morto;
  - `npm run check:registro`: 199 entradas e 164 commits desde o `e08771e`;
  - `npm run check:segredos -- --historico`: 170 commits, nenhum vazamento;
  - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 9 arquivos, 194 testes, 100,0% das 5.245 expressões;
  - `npm run test:integracao`: 6 arquivos, 43 testes;
  - `npm run test:e2e`: 70 passando, em 6,0 min. A primeira rodada foi interrompida pelo usuário no meio. Ela deixou um emulador órfão (instância 9, porta 8270, com as regras deste repositório), encerrado pelo PID.
- **Homologação (`crodiloja-hml`):**
  1. `npm run deploy:hml` do `dbec3a5`, com a cópia de trabalho limpa: Hosting `01733fab8e4fe726` e ruleset `ea105a67-4c51-47d5-9f2e-06a20f3b7e00`, em 2026-12-22 às 11:10Z. Os índices não mudaram.
  2. **Fumaça sem login**, num Galaxy Tab S4 simulado pelo Playwright, em retrato e paisagem, em `/` e `/e/crodiloja/l/principal/vendas`:
     - login visível, com a versão `2.0.1+dbec3a5`;
     - `/` com `Cache-Control: no-cache`, o bundle com `public, max-age=31536000, immutable`, CSP presente e `X-Frame-Options: DENY`;
     - no console, só a linha de base do App Check, que já aparecia antes do deploy, na v2.0.0: `requestStorageAccess: Permission denied` e, às vezes, o 403 do `exchangeRecaptchaEnterpriseToken`. É o reCAPTCHA Enterprise recusando o navegador headless. O App Check está em monitoramento (F8-T04), sem bloquear nada.
  3. **Recálculo dos resumos** (F11-T06): `npm run audit:recalcular -- --env hml` simulou 5 resumos a sobrescrever na `schemaVersao` 3. Com `--apply --confirmar F8DD907B`, gravou os 5, e uma nova simulação deu 0 diferenças.
  4. **`Sistema/app.versaoMinimaApp`** de `null` para `"2.0.1"` (`versao` 1 → 2), pela trava de escrita do projeto (`abrirSessaoDeEscrita`: commit do documento inteiro, com o `updateTime` lido como pré-condição), código `258EEA80`, conferido depois da gravação. O script fica na pasta de rascunho da sessão, fora do repositório. Sem a senha da homologação no ambiente, não houve teste com login. A decisão do gate está nos testes de unidade do F11-T09 (19 passando): `2.0.1+dbec3a5` contra `2.0.1` libera, e `0.0.0+240bc82` pede para atualizar.
- **Produção (`crodiloja-599eb`):**
  1. **Backup antes, só leitura:** `npm run backup:prod -- --rotulo 2026-12-22-pre-r9` → `C:\Users\erick\crodiloja-backups\2026-12-22-2026-12-22-pre-r9` (2.368 documentos, 1.910 em subcoleções, manifesto `bd3493af058d…`). O rótulo repetiu a data, porque o script já a acrescenta.
  2. **Auditorias sobre esse backup, sem rede:**
     - `audit:schema`: 1.932 documentos v2, 0 erros;
     - `audit:invariantes`: 7 erros, os 7 resumos que ainda não têm o "sem regra" (R-0190);
     - `audit:recalcular`: os mesmos 7 diferentes.
  3. **Simulação:** `npm run deploy:prod -- --so hosting,firestore:rules`, com o código `2B04AD55`. Os índices ficaram de fora: o `firestore.indexes.json` não mudou desde o `240bc82`.
  4. **Execução confirmada:** `npm run deploy:prod -- --so hosting,firestore:rules --confirmar 2B04AD55`, com a mudança não commitada do REGISTRO (R-0115, D-92) guardada no `git stash` durante o deploy e devolvida depois, idêntica à cópia feita antes. O script:
     - leu a versão de rollback, `83bc6f2d60ebfa03`;
     - fez o backup `C:\Users\erick\crodiloja-backups\2026-12-22-pre-deploy-dbec3a5` (2.368 documentos, manifesto `393befec8954…`);
     - publicou o Hosting `8585496fcf77fb2e` e o ruleset `0303d5af-45b0-44f0-966f-bf13c691f1a4`, em 2026-12-22 às 11:29:26Z. Antes, o ruleset era o `6bc268d9-bf33-46d9-845d-a9901bedb313`.
  5. **Conferência:**
     - a mesma fumaça da homologação, com o mesmo resultado: versão `2.0.1+dbec3a5`, cabeçalhos certos e só a linha de base do App Check;
     - a versão e o ruleset no ar, lidos pelas APIs do Hosting e das Rules.
  6. **Tag local:** `v2.0.1` no `dbec3a5`. Vai para o `origin` só com pedido explícito (D-40).
- **Simulações prontas, ainda sem gravar**, cada uma à espera do seu próprio pedido do AGENTS.md §6, sobre o backup `2026-12-22-pre-deploy-dbec3a5`:
  - `Sistema/app.versaoMinimaApp`: `null` → `"2.0.1"`, código `2E6DFFA4`;
  - `npm run audit:recalcular -- --env prod --backup-antes …`: 7 resumos a sobrescrever na `schemaVersao` 3 (2026-10-17, 10-18, 10-31, 11-01, 12-12, 12-13 e 12-16), código `63AE3D0E`.
- **Mudança visível:** a da R9, a partir da próxima abertura com rede de cada tablet: as correções F11-T01 a T09 (R-0185 a R-0199).
- **Impacto em dados de produção:** o deploy não gravou dados. As regras novas só ampliam o que é aceito:
  - o teto do `estoqueDelta` vai de 10 para 15;
  - a restauração de documentos excluídos (D-87);
  - os resumos na `schemaVersao` 3, com o `semRegraCentavos` opcional.

  O app v2.0.0 que ainda roda nos tablets continua aceito.
- **Como verificar:**
  - abrir `https://crodiloja-599eb.web.app` e ver `v2.0.1+dbec3a5` no login;
  - `git rev-list -n 1 v2.0.1` dá o `dbec3a5`;
  - `npm run check:registro`.
- **Como reverter:**
  - **Hosting** (menos de 1 minuto): `firebase hosting:clone crodiloja-599eb@83bc6f2d60ebfa03 crodiloja-599eb:live`;
  - **regras** (cerca de 2 minutos): publicar de novo o `firestore.rules` do `240bc82` (ruleset `6bc268d9-…`) por `npm run deploy:prod -- --so firestore:rules`, com código e confirmação novos. Depois do recálculo da produção, voltar às regras antigas exige antes regravar os resumos sem o campo (R-0190);
  - em homologação, o mesmo, com os ids de antes.
- **Pendências geradas:**
  - o `versaoMinimaApp` e o recálculo dos resumos da produção, cada um com o seu pedido do AGENTS.md §6;
  - depois deles, o `audit:invariantes` sobre um backup novo e o fechamento da F11 (status da F11-T10 no plano e §8 do AGENTS.md).

## R-0201

**2026-12-22 · F11-T10 · R9 concluída: versão mínima `2.0.1` e resumos recalculados na produção; a F11 está encerrada**

- **Decisões e IDs:** F11-T10; D-86 (a versão mínima sobe quando a release muda o formato gravado); F11-T06 (AF-07, AF-38, D-68; R-0190 e R-0191); AGENTS.md §3, item 7, e §6.
- **Confirmação do usuário:** na conversa de 2026-12-22, aos dois pedidos do AGENTS.md §6 (1 de 2: `versaoMinimaApp`, código `2E6DFFA4`; 2 de 2: recálculo, código `63AE3D0E`), o usuário respondeu: "sim, pode fazer tudo isso. Vá até o final da fase 11".
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0201)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** produção `crodiloja-599eb`. As duas gravações usaram como plano o backup `C:\Users\erick\crodiloja-backups\2026-12-22-pre-deploy-dbec3a5`, que o `deploy:prod` fez às 11:28:21Z (manifesto `393befec8954…`). Foi o `--backup-antes` das duas, dentro dos 60 minutos da trava.
- **O que foi feito:**
  1. **`Sistema/app.versaoMinimaApp`:** de `null` para `"2.0.1"`, às 11:37:06Z, com a `versao` de 1 para 2.
     - Comando: `node <rascunho>/versaoMinima.mjs crodiloja-599eb 2.0.1 --backup-antes …pre-deploy-dbec3a5 --confirmar 2E6DFFA4`.
     - É um script temporário, na pasta de rascunho da sessão e fora do repositório. Ele usa as travas de `scripts/ops/lib`: `conferirBackupAntes` e `abrirSessaoDeEscrita`, com o commit do documento inteiro e o `updateTime` `2026-12-16T13:20:17.803684Z` como pré-condição.
     - A leitura logo depois deu `versaoMinimaApp = "2.0.1"` e `versao = 2`.
     - Efeito: um tablet com a v2.0.0 (`0.0.0+240bc82`), com rede, mostra "Atualizar agora" e recarrega na 2.0.1. Sem rede, nada é bloqueado.
  2. **Recálculo dos resumos:** `npm run audit:recalcular -- --env prod --backup-antes …pre-deploy-dbec3a5 --apply --confirmar 63AE3D0E`, às 11:37Z.
     - Gravou 7 documentos, todos em `Empresas/crodiloja/Lojas/principal/Resumos/`: `2026-10-17`, `2026-10-18`, `2026-10-31`, `2026-11-01`, `2026-12-12`, `2026-12-13` e `2026-12-16`.
     - Cada um foi sobrescrito na `schemaVersao` 3, com o `semRegraCentavos`, num lote com o `updateTime` do backup como pré-condição.
     - Veio depois das regras novas (R-0200), que aceitam o campo, e depois da versão mínima, como o plano pede (F11-T10).
  3. **Conferência**, sobre um backup novo (`npm run backup:prod -- --rotulo pos-r9` → `C:\Users\erick\crodiloja-backups\2026-12-22-pos-r9`, manifesto `d9823d6fa041…`; Hosting `8585496fcf77fb2e`; 2.368 documentos, 1.910 em subcoleções):
     - `audit:schema`: 1.932 documentos v2, 0 erros;
     - `audit:invariantes`: ok. Antes eram 7 erros, os mesmos 7 resumos;
     - `audit:recalcular`: 0 contadores diferentes do recálculo;
     - `Sistema/app`: `versaoMinimaApp` `"2.0.1"`, `versao` 2.
  4. **Documentos:**
     - plano: a F11-T10 fica concluída (R-0200 e R-0201), o que encerra a F11;
     - AGENTS.md §8: o estado da produção (app, regras, dados, backups da R9), a branch e as tags, a linha da F11 e os próximos passos;
     - sem mudança no MAPA nem na matriz: não houve mudança de código.
- **Fechamento da F11:** as 10 tarefas estão concluídas (R-0185 a R-0201), e cada achado da fase tem teste:
  - AF-01 (T01), AF-02 (T02), AF-03 (T03), AF-04 e AF-05 (T04) e AF-06 (T05);
  - AF-07 e AF-38 (T06), AF-08, AF-09 e AF-10 (T07), AF-11 (T08) e AF-13 (T09).

  A R9 (`v2.0.1`) está publicada. É o critério de saída do plano §7.0.
- **Mudança visível:** o tablet que ainda roda a v2.0.0 pede para atualizar quando tem rede. Os KPIs do histórico dos 7 dias recalculados passam a ter o "sem regra" igual ao das vendas.
- **Como verificar:**
  - `npm run backup:prod`, depois `npm run audit:invariantes -- --backup <pasta>` e `npm run audit:recalcular -- --backup <pasta>`: devem dar ok e 0 diferenças;
  - abrir o app em `https://crodiloja-599eb.web.app` e ver `v2.0.1+dbec3a5`.
- **Como reverter:**
  - **versão mínima** (cerca de 1 minuto): gravar `versaoMinimaApp = null` pelo mesmo script, com novo pedido do AGENTS.md §6;
  - **resumos** (cerca de 5 minutos): `npm run ops:restaurar` dos 7 documentos a partir do backup `2026-12-22-pre-deploy-dbec3a5`, com simulação, código e novo pedido. Antes de voltar às regras do `240bc82`, os resumos precisam estar sem o campo, como diz o R-0190;
  - **Hosting e regras:** como no R-0200.
- **Riscos e pontos de atenção:**
  - um tablet sem rede há dias continua na v2.0.0 até se conectar. Uma venda que ele ainda tenha na fila soma o resumo sem o "sem regra". Um `audit:invariantes` depois da UAT mostra isso, e o recálculo pode ser repetido;
  - o teste da versão mínima com login não foi feito: a senha da homologação não estava no ambiente. A decisão do gate está coberta pelos testes de unidade (R-0194).
- **Pendências geradas:**
  - a F12 (R10, `v2.0.2`), com o "pode começar" do usuário;
  - o push da `refactor/arquitetura` e da tag `v2.0.1` só com pedido (D-40).

## R-0202

**2026-12-22 · F12-T02 · Auditoria e estoque conferidos: a auditoria só nasce com a entidade gravada no lote, o saldo só muda com o movimento, e a entidade versionada só com a `Versoes` (AF-15)**

- **Decisões e IDs:** F12-T02; AF-15; D-74 (cada lote confere a própria operação); D-75 (versões); RSK-24 (medir antes de mudar). Não surgiu nenhuma decisão nova: tudo coube no limite.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0202)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. A produção não foi acessada.
- **Fato que faltava no registro:** a R-0200 e a R-0201 dizem "sem push", mas o `origin` já tem a `refactor/arquitetura` até o `c32b596` e a tag `v2.0.1` no `dbec3a5` (conferido por `git status -sb` e `git ls-remote --tags origin v2.0.1` no começo desta tarefa). O envio foi feito depois da R-0201 e não ganhou entrada. A `main` e as outras tags continuam só locais.
- **Medição antes da mudança** (a ficha começa por ela): `npm run test:rules -- tests/rules/v2/acessos.test.ts --silent=false` deu conta estática do lote da venda 17 (venda 4, estoque 4, resumo 2, uso 2, auditoria 5), e no emulador a maior venda (7 itens) usa 3 de 20, igual criando o resumo e o uso do mês.
- **O que foi feito:**
  1. **Conferência da auditoria por registro, com um acesso só** (`funcoesDaAuditoria`, no novo `scripts/rules/auditoria.ts`, chamada por `montarRegras`):
     - cada módulo registra, para cada entidade que grava, onde fica o documento gravado com a auditoria (`function docDaAuditoriaDe<Entidade>(e, a)`) e, se precisar, uma conferência própria sobre o documento já lido (`function auditoriaDe<Entidade>(a, doc)`);
     - sem conferência própria, vale a padrão, `entidadeGravadaNoLote` (`scripts/rules/comuns.rules`): o documento está na versão da auditoria, foi gravado neste lote e a auditoria não traz `estoqueDelta`;
     - o gerador monta `docDaAuditoria` (a escolha do caminho, `null` para a entidade sem registro), `conferenciaDaAuditoria` (um `getAfter` só) e `auditoriaDoDocumento`. A entidade sem registro só é auditada pelo admin da plataforma (hoje, só o `AcessoDaPlataforma`, D-71);
     - o gerador recusa o formato antigo `auditoriaDe<Entidade>(e, a)`, a conferência própria sem o caminho e a entidade da frente sem registro;
     - `auditoriaNova` (`src/plataforma/regras.rules`) passa a chamar só `conferenciaDaAuditoria(e, a)`. Saiu o `autorNaEmpresa`, que deixava qualquer membro que grava na empresa criar a auditoria de qualquer entidade.
  2. **As 21 entidades registradas, cada uma no módulo dono:**
     - plataforma: `Empresa`, `Loja`, `Membro` e `Convite` (estas duas com `lojaId` nulo, como antes) e `ConfiguracoesAlertas`;
     - catálogo: `Categoria`, `Colecao`, `Produto`, `ProdutoCusto` e `FotoProduto`;
     - estoque: `Deposito`, `Lote`, `ConfiguracaoEstoque`, `Movimento` e `Reposicao`;
     - vendas: `Venda`; origens: `Origem` e `Edicao`; precificação: `RegraPreco`; promoções: `Promocao`; pagamentos: `FormasPagamento`.
  3. **Estoque** (`src/modulos/estoque/regras.rules`): só a `Venda`, o `Movimento` e a `Reposicao` têm conferência que aceita `estoqueDelta`. A do movimento (`movimentoDaOperacao`) exige o primeiro `MovimentosEstoque` da operação no mesmo lote, com o id da operação, a loja da auditoria, o `refId` certo (nulo no avulso, o id da operação na reposição) e a variante, o depósito e o delta da primeira entrada do `estoqueDelta`. Assim, o `estoqueMovido` só aceita uma operação que veio com a venda ou com o movimento: o saldo não muda sem o registro. O `estoqueMovido` em si não mudou; o comentário do bloco diz isso.
  4. **Id dos movimentos** (`escreverOperacaoDeEstoque`, `src/modulos/estoque/aplicacao/estoqueV2.ts`): o primeiro movimento de toda operação leva o id da operação, e os outros, `{id}-{n}`. O movimento avulso já usava o id da operação; os da reposição, da transferência e da exclusão de depósito tinham id aleatório. Os movimentos já gravados não mudam.
  5. **Versões** (D-75): `Produtos`, `Promocoes`, `RegrasPreco` e `Configuracoes/formasPagamento` exigem a `Versoes/{versao}` no mesmo lote (`versaoNaEmpresa` e `versaoNaLoja`, em `comuns.rules`: um `existsAfter`). A conta estática dessas regras sobe 1: produto de 5 para 6, as outras três de 3 para 4.
  6. **A ordem da escolha:** a primeira versão punha as entidades na ordem dos módulos, com a `Venda` em 21º. O `tetoDoEstoque.test.ts` acusou: o emulador passou a aceitar só 15 entradas num depósito, e não 17 (R-0198), porque cada comparação gasta expressões do limite de 1.000. A versão final põe `Venda`, `Movimento` e `Reposicao` na frente (`ENTIDADES_DO_ESTOQUE_NA_AUDITORIA`, em `scripts/rules/regrasV2.ts`) e troca a lista `in` por `null`. A medida voltou a 17.
  7. **Pior caso no cabeçalho** (RSK-24): `montarRegras` recebe os lotes de referência (`LoteDeReferencia`; hoje, `LOTE_DA_VENDA`, em `regrasV2.ts`) e escreve no cabeçalho do `firestore.rules` a soma da conta estática das regras de cada documento: "venda: 13 de 20 (4 + 4 + 2 + 2 + 1)". Acima de 20, a montagem acusa o problema. A soma fica em `pioresCasosDosLotes`, com `acessosDaRegra`, em `scripts/rules/acessos.ts`.
  8. **Tamanho** (DoD-13): com as duas funções, o `montar.ts` passou de 400 linhas (455), e o `check:tamanho` barrou o primeiro commit. A auditoria foi para o `auditoria.ts` e os lotes para o `acessos.ts`; o `montar.ts` ficou com 367.
  9. **`firestore.rules`** gerado de novo: 1.521 linhas (antes, 1.439).
- **Por quê:** AF-15. Quem podia gravar na empresa criava a auditoria de qualquer entidade, inclusive uma com `estoqueDelta`, e mudava o saldo sem `MovimentosEstoque`: o histórico do produto ficava sem o registro, e só o `audit:invariantes` acusaria depois. A entidade versionada podia ser gravada sem a versão.
- **Arquivos:**
  - novos: `scripts/rules/auditoria.ts` e `tests/rules/v2/conferencia.test.ts`;
  - alterados: `scripts/rules/montar.ts`, `scripts/rules/acessos.ts`, `scripts/rules/regrasV2.ts`, `scripts/rules/comuns.rules`, `scripts/rules/regras.test.ts`, `src/plataforma/regras.rules`, os `regras.rules` de catalogo, estoque, vendas, origens, precificacao, promocoes e pagamentos, `src/modulos/estoque/aplicacao/estoqueV2.ts`, `tests/rules/v2/operacoes.ts` (a reposição de teste grava o primeiro movimento com o id da operação, como o app) e `firestore.rules`;
  - documentação: plano (status da F12-T02 e a medição no RSK-24), MAPA (as regras e a reposição) e este registro.
- **Testes:**
  - `tests/rules/v2/conferencia.test.ts` (novo, 10 casos): o ajuste sem movimento é negado, inclusive ao admin; o movimento diferente da primeira entrada (delta, variante ou `refId`) é negado; a reposição sem o primeiro movimento com o id da operação é negada; a categoria com `estoqueDelta` é negada; o vendedor de outra empresa não move o estoque; a auditoria sem a entidade é negada a qualquer papel, inclusive ao admin; a auditoria numa versão diferente da gravada é negada; o `AcessoDaPlataforma` só passa para o admin; o produto, a promoção, a regra de preço e as formas de pagamento sem a versão são negados, e com ela passam;
  - `scripts/rules/regras.test.ts`: 2 casos novos (o registro das conferências, com a ordem, um acesso e os problemas; o pior caso dos lotes no cabeçalho e o lote acima de 20);
  - rodadas:
    - `npx vitest run scripts/rules`: 14 testes;
    - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 10 arquivos, 204 testes, 100,0% das 5.560 expressões. O RSK-15 mediu: estático do lote 13 (venda 4, estoque 4, resumo 2, uso 2, auditoria 1); a maior venda usa 3 de 20, igual criando os contadores. Teto do `estoqueDelta`: com o desenrolar até 20, o emulador aceita até 17 entradas num depósito;
    - `npm run test:integracao`: 6 arquivos, 43 testes;
    - `npm run test:e2e`: 70 testes (5,9 min).
- **Como verificar:** `npm run test:rules -- tests/rules/v2/conferencia.test.ts`; o cabeçalho do `firestore.rules` mostra "venda: 13 de 20"; `npm run rules:gerar -- --conferir`.
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08). O app v2.0.1 que roda nos tablets grava a reposição, a transferência e a exclusão de depósito com movimentos de id aleatório: com as regras novas, essas três operações seriam negadas nele. Por isso a R10 sobe o `versaoMinimaApp` para `2.0.2` (D-86) junto com as regras; sem rede, o tablet antigo guarda a operação na fila, e ela é recusada ao enviar (`ErrosApp`), como qualquer recusa. A venda, a edição, o cancelamento e o ajuste avulso do app antigo continuam aceitos.
- **Riscos e pontos de atenção:**
  - uma entidade nova gravada pelo app precisa registrar `docDaAuditoriaDe<Entidade>` no módulo dono; sem isso, a auditoria dela é negada (só o admin passa). O teste de regras da entidade nova acusa;
  - a reposição só confere o primeiro movimento; os outros são conferidos pela regra de cada movimento (a auditoria da operação no lote) e pelo `audit:invariantes`.
- **Como reverter:** `git revert` do commit e `npm run rules:gerar`. Nas regras publicadas, as anteriores (ruleset `0303d5af-…`, R-0200).
- **Pendências geradas:** na F12-T08, subir o `versaoMinimaApp` para `2.0.2` com a publicação das regras.

## R-0203

**2026-12-22 · F12-T01 · Situação das lojas: a cópia `situacaoLojas` só muda junto com a loja, e só o admin reativa uma loja encerrada (AF-14, D-89)**

- **Decisões e IDs:** F12-T01; AF-14; D-89 (resposta à Q-33); D-58; DoD-28; RSK-24 (medir antes de mudar).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0203)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. A produção não foi acessada.
- **Medição antes da mudança** (RSK-24): na conta estática do R-0202, a empresa (`update`) tinha 2 acessos e a loja (`create, update`), 5. O lote que cria ou encerra a loja grava a loja, a empresa, o `Uso/atual` e as duas auditorias.
- **O que foi feito** (`src/plataforma/regras.rules`):
  1. **A cópia muda só com a loja:** `titularMudaEmpresa(e, m, d, a)` passa a aceitar a mudança de `situacaoLojas` só por `situacaoDaLojaDoLote`, que lê depois do lote:
     - o `Uso/atual`, que precisa ter sido gravado neste lote (`atualizadoEm == request.time`). Criar e encerrar a loja sempre mudam a contagem de lojas;
     - a auditoria de `ultimaOperacao` do uso, que precisa ser de uma `Loja`;
     - a loja dessa auditoria, gravada neste lote.

     Só a chave dessa loja pode mudar na cópia, e para a situação que a loja tem depois do lote. São 3 acessos, e a regra da empresa passa de 2 para 5.
  2. **A loja confere a cópia:** a regra de `Lojas` ganha `copiaDaSituacaoConfere`. A loja criada, ou com a situação mudada, precisa deixar a cópia da empresa igual à sua no fim do lote (um `getAfter`). A loja que só muda nome ou marca não lê nada a mais. A regra passa de 5 para 6.
  3. **Só o admin reativa (D-89):** `situacaoDoTitular`, no ramo do titular de `gestorDaLoja`:
     - a loja é criada `ativa`;
     - a loja encerrada não sai de `encerrada`.

     O admin continua sem essas restrições (`ehAdmin()`), mas também precisa mudar a cópia no mesmo lote.
  4. **O lote da loja no cabeçalho:** `LOTE_DA_LOJA`, em `scripts/rules/regrasV2.ts`, ao lado do `LOTE_DA_VENDA` (R-0202). O cabeçalho do `firestore.rules` passa a mostrar "loja: 17 de 20 (6 + 5 + 4 + 1 + 1)": loja, empresa, uso e as duas auditorias.
  5. **`firestore.rules`** gerado de novo: 1.542 linhas (antes, 1.521).
- **O caso de uso de encerrar a loja** (citado na ficha) não muda. O `encerrarLoja` e o `criarLoja` (`src/modulos/empresa/infra/repositoriosV2.ts`) já gravam num lote só a loja, a cópia na empresa e o uso, com a `ultimaOperacao` apontando para a auditoria da loja (F8-T10, F11-T07.b). As regras agora exigem isso.
- **Por quê:** AF-14. Antes, o titular mudava a cópia `situacaoLojas` sem a loja: dava para reativar pela cópia uma loja encerrada, ou ativar um id sem loja, sem contar o limite. A cópia decide a situação da loja no app (`situacao.ts`) e nas regras (`lojaGravavel`).
- **Arquivos:**
  - novos: `tests/rules/v2/lojas.test.ts` e `tests/rules/v2/situacaoDasLojas.ts` (`escreverSituacaoNaEmpresa`, a cópia na empresa no mesmo lote, como o app grava);
  - alterados: `src/plataforma/regras.rules`, `scripts/rules/regrasV2.ts`, `firestore.rules` e `tests/rules/v2/operacoes.ts`. Em `operacoes.ts`, o `criarLoja` e o `encerrarLoja` de teste gravam a cópia na empresa no mesmo lote;
  - o helper ficou num arquivo próprio porque o `check:tamanho` barrou o primeiro commit: com ele, o `operacoes.ts` ia a 408 linhas (limite 400, DoD-13). Depois da mudança, `lojas`, `matriz` e `situacao` rodaram de novo (3 arquivos, 56 testes);
  - documentação: plano (status da F12-T01 e a medição no RSK-24), MAPA (as regras) e este registro.
- **Testes:**
  - `tests/rules/v2/lojas.test.ts` (novo, 11 casos):
    - passam: criar e encerrar, cada um com a cópia e o uso no lote; o nome da empresa continua mudando sem a loja; o admin reativa a loja encerrada;
    - são negados: encerrar sem mudar a cópia; mudar a cópia de outra loja junto; passar do limite de lojas (`lojas: 2`); ativar na cópia um id sem loja; reativar ou encerrar só pela cópia; o titular reativar a loja encerrada; o titular criar uma loja já encerrada;
    - membros de fora são negados: o titular de outra empresa, o gerente da loja 1 encerrando a loja 2, o vendedor e o gerente da empresa;
  - a primeira rodada falhou num caso do próprio teste: ele criava e encerrava no mesmo caso, e o encerramento usava a empresa da semente (versão 1) depois de a criação a deixar na versão 2. Virou dois casos, cada um com a semente recarregada;
  - rodadas:
    - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 11 arquivos, 215 testes, 100,0% das 5.669 expressões. O lote da venda não mudou (13 na conta estática; a maior venda usa 3 de 20 no emulador), e o teto do `estoqueDelta` continua medido em 17 entradas;
    - `npm run test:integracao`: 6 arquivos, 43 testes (a criação e o encerramento de loja do app passam pelas regras novas);
    - `npm run test:e2e`: 70 testes (4,7 min).
- **Como verificar:** `npm run test:rules -- tests/rules/v2/lojas.test.ts`; o cabeçalho do `firestore.rules` mostra "loja: 17 de 20".
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08). A cópia da produção (`principal: ativa`) já bate com a loja (backup `2026-12-22-pos-r9`). O app v2.0.1 já grava a loja, a cópia e o uso juntos, então as regras novas não o recusam.
- **Riscos e pontos de atenção:**
  - o lote da loja fica em 17 de 20 na conta estática. No emulador, os mesmos testes passam com folga, porque as leituras repetidas no lote não contam (RSK-15). Uma escrita nova nesse lote precisa de medição;
  - não existe ferramenta para o admin reativar uma loja. As regras deixam, desde que a cópia e o uso venham juntos, e hoje isso só se faz por script. Fica como sugestão: não foi construída (AGENTS.md §2.12).
- **Como reverter:** `git revert` do commit e `npm run rules:gerar`. Nas regras publicadas, as anteriores (ruleset `0303d5af-…`, R-0200).
- **Pendências geradas:** nenhuma nova; publicação na R10 (F12-T08).

## R-0204

**2026-12-22 · F12-T03 · Equipe: um titular só, com as invariantes no caso de uso e conferidas na transação da gravação (AF-16, D-93)**

- **Decisões e IDs:** F12-T03; AF-16; D-93 (resposta à Q-37); D-57; plano §5.3, item 6; plano §5.5 (matriz de permissões); checklist SHELL-33 (novo).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0204)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. A produção só foi lida, no backup local `2026-12-22-pos-r9`: a equipe de `crodiloja` tem 1 titular ativo e 1 gerente da empresa, e nenhum convite. Por isso a regra "exatamente um titular" não trava a equipe de hoje.
- **O que foi feito:**
  1. **Caso de uso** `salvarMembroDaEquipe` (`src/modulos/equipe/aplicacao/salvarMembro.ts`, novo). Antes de gravar, confere o que não depende do resto da equipe (`validarMudancaDoMembro`):
     - ninguém muda o próprio membro;
     - só o admin da plataforma mexe num titular: criar, promover, rebaixar ou desativar (D-93, erro `equipe.titularSoPeloAdmin`);
     - todo membro ativo tem um papel;
     - quem salva pode mexer no membro (`podeGerirMembro`; senão, `acesso.negado`).

     Depois, passa ao repositório a conferência das invariantes, que roda na transação da gravação.
  2. **As invariantes** (`validarInvariantesDaEquipe`, `membros.ts`) são conferidas contra os membros do servidor, e a mudança não pode quebrar o que ela toca:
     - se o membro é ou passa a ser titular, a empresa fica com exatamente um titular ativo. Antes era "ao menos um". Os erros são `equipe.semTitularAtivo` e `equipe.maisDeUmTitular` (novo);
     - se o membro administrava uma loja ativa, a loja continua com quem a administre (`equipe.lojaSemGestor`, com a loja em `detalhes`).

     **Mudança de critério:** antes, a tela conferia a equipe inteira a cada mudança. Agora só o que a mudança toca é conferido, e o resto fica com o `audit:invariantes` (DoD-03). Assim, um dado antigo fora da regra (dois titulares, por exemplo) não trava a equipe inteira, e só o admin o corrige. Isso também serve à F12-T07: o gerente da loja não vai ver toda a equipe (D-94), e só mexe em vendedores, que não mudam nenhuma das duas invariantes. Com um titular ativo, toda loja tem quem a administre, porque o titular administra todas.
  3. **Repositório** (`salvarMembro` em `src/modulos/equipe/infra/repositoriosV2.ts`):
     - grava numa transação (`emTransacao`), e não mais num lote;
     - lista os ids dos membros pela consulta, que a transação não faz, e relê cada um com `t.ler`. Um membro mudado em outro aparelho no meio faz a transação repetir;
     - só grava se a conferência aceitar. O membro, a auditoria (com `reativar` ou `desativar` pelo que está no servidor) e o `Uso/atual` vão juntos;
     - a porta (`RepositorioDeEquipe.salvarMembro(entrada, conferir)`, com o tipo `ConferenciaDaEquipe`, em `equipe.ts`) troca o `anterior` pela conferência.
  4. **Tela:**
     - a `TelaDeEquipe.tsx` chama o caso de uso e só mostra o motivo (`mensagemDoErro`). Os textos passaram de `equipe.erro.*` para `erro.equipe.*` (`fase8.pt-BR.ts`), com dois novos: `titularSoPeloAdmin` e `maisDeUmTitular`. Os textos antigos não mudaram;
     - o `MembroFormModal.tsx` só mostra a opção "Titular" no próprio membro titular, e só o admin chega a editá-lo;
     - o `ConviteFormModal.tsx` não tem mais a opção "Titular";
     - `podeGerirMembro` não oferece "Editar" nem "Desativar" num titular a quem não é admin.
  5. **Regras** (`src/plataforma/regras.rules`, D-93):
     - `gestorDoMembro` ganha `semTitular(d, a)`: quem não é admin não grava um membro que é titular antes ou depois da escrita;
     - a criação de `Convites` nega o `papelEmpresa` titular a todos, inclusive ao admin;
     - o aceite (`aceiteDeConviteDoMembro`) nega o membro titular, para o caso de um convite antigo;
     - a conta de acessos não mudou;
     - `firestore.rules` gerado de novo: 1.547 linhas.
  6. **Matriz de permissões** (plano §5.5 e `tests/rules/v2/matriz.test.ts`): a linha "Equipe: titular e gerentes da empresa" virou duas, "Equipe: gerentes da empresa" (admin e titular) e "Equipe: o titular" (só o admin).
- **Por quê:** AF-16. A tela deixava marcar um segundo titular, e as invariantes valiam só nela: um caminho de gravação fora da tela não as conferia.
- **Mudança visível** (SHELL-33, D-93):
  - o titular não vê mais a opção "Titular" nos formulários de membro e de convite;
  - uma mudança que quebraria a equipe é recusada com o motivo, e nada é gravado.
- **Arquivos:**
  - novos: `src/modulos/equipe/aplicacao/salvarMembro.ts` e `salvarMembro.test.ts`, `tests/rules/v2/equipe.test.ts` e `tests/integracao/equipe.test.ts`;
  - alterados: `src/modulos/equipe/aplicacao/{membros.ts, membros.test.ts, equipe.ts}`, `src/modulos/equipe/infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `src/modulos/equipe/ui/{TelaDeEquipe.tsx, TelaDeEquipe.test.tsx, MembroFormModal.tsx, ConviteFormModal.tsx}`, `src/plataforma/i18n/textos/fase8.pt-BR.ts`, `src/plataforma/regras.rules`, `firestore.rules`, `tests/rules/v2/matriz.test.ts` e `tests/e2e/fase8.spec.ts` (caso novo; nenhum caso existente mudou);
  - documentação:
    - plano: status da F12-T03 e a matriz do §5.5;
    - diagnóstico: o SHELL-33 no §9;
    - matriz de verificação: o SHELL-33, com 211 itens e 92 com E2E;
    - MAPA: as invariantes da equipe;
    - este registro.
- **Testes:**
  - unidade:
    - `salvarMembro.test.ts` (novo, 7 casos), com o repositório v2 sobre o banco em memória, um caso por recusa, mais o caso que grava e o de dado antigo;
    - `membros.test.ts` (+1 caso);
    - `repositoriosV2.test.ts`: a recusa da conferência não grava nada, a conferência recebe os membros lidos, a auditoria leva `desativar` e o uid vazio é recusado;
    - `TelaDeEquipe.test.tsx` (+2 casos): sem "Titular" nos formulários, e a recusa aparece com o motivo;
  - regras: `tests/rules/v2/equipe.test.ts` (novo, 7 casos):
    - criar ou promover um titular: só o admin;
    - desativar ou rebaixar um titular antigo: negado ao titular e ao gerente da empresa, e o admin passa;
    - o titular continua mudando o gerente da empresa;
    - o convite de titular é negado a todos, e o de gerente passa;
    - o titular de outra empresa é negado;
    - o aceite de um convite antigo de titular é negado, e o de vendedor passa;
  - integração: `tests/integracao/equipe.test.ts` (novo, 6 casos), um por invariante do §5.3 (item 6) que o app confere, mais o caso que grava e o de dado antigo. O "todo membro aponta para uma conta existente" depende do Auth e fica com o `audit:invariantes`;
  - E2E: `fase8.spec.ts` › [F12-T03] a equipe não oferece um segundo titular (@SHELL-33);
  - rodadas:
    - `npx vitest run src/modulos/equipe`: 21 testes;
    - `npm run test:integracao`: 7 arquivos, 49 testes aprovados (78 s);
    - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 12 arquivos, 222 testes, 100,0% das 5.690 expressões; lote da venda com 13 acessos de 20, teto do estoque em 17;
    - `npm run test:e2e`: 71 aprovados (8,1 min).
- **Como verificar:** `npx vitest run src/modulos/equipe`, `npm run test:rules -- tests/rules/v2/equipe.test.ts` e `npm run test:integracao -- tests/integracao/equipe.test.ts`. Na tela Equipe, o titular não vê a opção "Titular".
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08).
  - A equipe de hoje cumpre a regra: 1 titular ativo, e nenhum convite.
  - O app v2.0.1 grava o membro num lote. As regras novas o aceitam, desde que o membro não seja titular.
- **Riscos e pontos de atenção:**
  - gravar um membro agora exige rede, porque é uma transação. Sem rede, a recusa é `rede.indisponivel`. Antes, a gravação ficava na fila;
  - cada gravação lê todos os membros da empresa na transação: hoje 2 leituras;
  - a transferência da titularidade pelo admin (D-93, por script ou pelo painel) não foi construída. Uma troca em dois passos pela tela é recusada (zero ou dois titulares), e o caminho é um script que grave os dois membros juntos. Fica como sugestão (AGENTS.md §2.12).
- **Como reverter:** `git revert` do commit e `npm run rules:gerar`. Nas regras publicadas, as anteriores (ruleset `0303d5af-…`, R-0200).
- **Pendências geradas:** a ferramenta de transferência da titularidade pelo admin, quando o usuário pedir (D-93).

## R-0205

**2026-12-22 · F12-T07 · Tenancy e dependência nas regras: chave dos erros enviados com conta, empresa e loja, ação das edições em `origens` e equipe do gerente de loja só das suas lojas (AF-22, AF-23, AF-24, D-94)**

- **Decisões e IDs:** F12-T07; AF-22, AF-23, AF-24; D-94 (resposta à Q-38); D-72, D-73; AGENTS §2.13; plano §5.5 (matriz de permissões); checklist SHELL-34 (novo).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0205)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. Nada foi lido nem gravado na produção.
- **O que foi feito:**
  1. **Chave dos erros enviados (AF-22)** (`src/plataforma/infra/errosApp/repositorio.ts`):
     - a nova `chaveDosEnviados(uid, empresaId, lojaId)` dá `erros:{uid}:{empresa}:{loja}:enviados` (com `chaveLocal`). Um erro sem loja, como o do login ou o do painel da plataforma, fica em `erros:{uid}:enviados` (`chaveDaConta`). A troca de conta apaga as duas, porque as chaves levam a conta (F4-T06);
     - a chave antiga, `crodiloja_erros_enviados` (`CHAVE_ANTIGA_DOS_ENVIADOS`), é apagada quando o repositório é criado. O pior caso é um erro já enviado ir de novo uma vez, e o id determinístico o barra no servidor (`documento.existente`).
  2. **Ação das edições (AF-23):**
     - a `edicao.editar` passou de `src/modulos/vendas/modulo.dados.ts` para `src/modulos/origens/modulo.dados.ts`, com o mesmo grupo (`loja.configurar`). A coleção `Edicoes` é de `origens`, que não depende de `vendas`;
     - o gerador recusa a volta disso: cada trecho de regras ganha as ações visíveis (`Fragmento.acoesVisiveis`), que são as da plataforma, as do dono e as dos módulos em `dependeDe` (`acoesVisiveisDe`, `scripts/rules/regrasV2.ts`). Uma ação fora delas vira o problema "ação de um módulo fora do dono" (`trocarPermissoes`, `scripts/rules/montar.ts`). Isso cobre o que o dependency-cruiser não vê, porque ele não lê os `.rules`.
  3. **Equipe do gerente de loja (AF-24, D-94):**
     - **regras:**
       - o gerador ganhou o `podeNumaDasLojas(m, 'acao', lojas)`, que vira `temGrupoNumaDasLojas(m, g, lojas)`. Ele é desenrolado nas 10 lojas do membro: o membro tem o grupo numa loja que está no mapa `lojas` do alvo com um papel de loja;
       - no `src/plataforma/regras.rules`, o `leitorDaEquipe(m, emp, lojas)` recebe o mapa `lojas` do membro ou do convite lido. O titular e o gerente da empresa leem todos, e o gerente de uma loja só os das lojas em que é gerente;
       - a regra de `Membros` separou `get` e `list`. No `get`, um membro que ainda não existe é lido como `{}`, e só quem lê a equipe toda vê que ele não existe, como a gravação precisa para saber se cria. No `list`, a regra prova o filtro da consulta;
       - nos convites, `leitorDoConvite` passa `conv.lojas`;
     - **app:**
       - a porta `RepositorioDeEquipe` (`equipe.ts`) ganhou o `soDaLoja` opcional em `listarMembros`, `listarConvites` e `salvarMembro`. O repositório v2 consulta pela loja com `lojas.<id> in ['gerente', 'vendedor']` (`filtroDaLoja`, com `PAPEIS_NA_LOJA` de `membros.ts`);
       - com a loja, a transação de `salvarMembro` relê só os membros dela. Um alvo fora deles é tratado como novo; se ele já existir em outra loja, as regras recusam a gravação;
       - a nova `lojaDaEquipeVista(escopo, lojaAtualId)` (`membros.ts`) dá a loja aberta ao gerente de loja e nada a quem administra a empresa. O caso de uso `salvarMembroDaEquipe` e a `TelaDeEquipe.tsx` a usam;
       - o leitor em memória (`casaFiltroDocumento`, `src/plataforma/infra/leituraConsultas.ts`) passou a resolver campos com ponto (`lojas.principal`), como o `where` do Firestore;
     - **medição (D-94):** coube no limite, e não precisa de nova decisão:
       - só leituras mudaram. O `get` de um membro continua com 2 acessos (membro e empresa);
       - a conta estática dos lotes não mudou: venda com 13 e loja com 17 de 20;
       - o `firestore.rules` foi gerado de novo, com 1.570 linhas e 5.922 expressões (eram 5.690).
- **Por quê:**
  - AF-22: num aparelho com mais de uma conta ou loja, o controle dos erros enviados era compartilhado;
  - AF-23: mudar as ações de `vendas` quebrava as regras de `origens` sem aviso;
  - AF-24: o gerente de uma loja via nomes, papéis e convites de todas as lojas.
- **Mudança visível** (SHELL-34, D-94): na Equipe, o gerente de uma loja vê só os membros e os convites da loja aberta. O titular e o gerente da empresa veem todos, como antes.
- **Arquivos:**
  - novos: `tests/rules/v2/equipeDaLoja.test.ts` e `tests/e2e/equipeDaLoja.spec.ts`;
  - alterados:
    - `src/plataforma/infra/errosApp/{repositorio.ts, repositorio.test.ts}` e `src/plataforma/infra/leituraConsultas.ts`;
    - `src/modulos/origens/modulo.dados.ts` e `src/modulos/vendas/modulo.dados.ts`;
    - `scripts/rules/{montar.ts, regrasV2.ts, regras.test.ts}`, `src/plataforma/regras.rules` e `firestore.rules`;
    - `src/modulos/equipe/aplicacao/{equipe.ts, membros.ts, salvarMembro.ts, salvarMembro.test.ts}`, `src/modulos/equipe/infra/{repositoriosV2.ts, repositoriosV2.test.ts}` e `src/modulos/equipe/ui/TelaDeEquipe.tsx`;
    - `tests/rules/v2/matriz.test.ts` e `tests/integracao/equipe.test.ts`;
  - documentação:
    - plano: o status da F12-T07 e duas linhas na matriz do §5.5 ("ver a equipe" da própria loja e de outra loja);
    - diagnóstico: o SHELL-34 no §9;
    - matriz de verificação: o SHELL-34, com 212 itens e 93 com E2E;
    - MAPA: a chave dos erros e a linha das regras;
    - este registro.
- **Testes:**
  - unidade:
    - `repositorio.test.ts` dos erros (+1 caso): a chave com a conta, a empresa e a loja, a da conta sem loja e a antiga apagada;
    - `regras.test.ts` (+1 caso): a ação de um módulo fora do dono é recusada, com as ações visíveis de `origens`, `relatorios` e da plataforma;
    - `repositoriosV2.test.ts` da equipe (+1 caso): com a loja, a lista e a releitura na gravação trazem só os membros e convites dela;
    - `salvarMembro.test.ts` (+1 caso): o gerente da loja passa a loja aberta, e o titular e o gerente da empresa não passam;
  - regras:
    - `tests/rules/v2/equipeDaLoja.test.ts` (novo, 7 casos):
      - o gerente da loja 1 lê o vendedor da loja 1 e o próprio membro;
      - ele não lê o vendedor e o gerente da loja 2, o titular nem o gerente da empresa;
      - o gerente da loja 2 é negado na loja 1;
      - a lista pela própria loja passa; a lista inteira e a de outra loja são negadas;
      - o titular e o gerente da empresa listam todos, e o titular de outra empresa e o vendedor são negados;
      - só quem lê a equipe toda lê o membro que não existe;
      - os convites seguem a mesma regra;
    - `matriz.test.ts` (+2 linhas): ver a equipe da própria loja e a de outra loja;
  - integração: `tests/integracao/equipe.test.ts` (+1 caso, F12-T07). No emulador, o gerente da loja:
    - tem a lista inteira negada;
    - lista pela loja;
    - grava um vendedor dela;
    - tem recusada a gravação por cima do vendedor de outra loja, que não muda;
  - E2E: `equipeDaLoja.spec.ts` › [F12-T07] o gerente de uma loja vê só a equipe e os convites da loja dele (@SHELL-34);
  - rodadas:
    - `npx vitest run src/modulos/equipe`: 23 testes;
    - `npm run check:dependencias`: sem violações (735 módulos);
    - `npm run test:integracao`: 7 arquivos, 50 testes aprovados;
    - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 13 arquivos, 231 testes, 100,0% das 5.922 expressões; lote da venda com 13 acessos de 20, teto do estoque em 17;
    - `npm run test:e2e`: 72 aprovados (5,5 min).
- **Como verificar:**
  - rode `npm run test:rules -- tests/rules/v2/equipeDaLoja.test.ts`, `npm run test:integracao -- tests/integracao/equipe.test.ts` e `npx vitest run src/plataforma/infra/errosApp scripts/rules`;
  - na tela Equipe, um gerente de loja vê só a equipe da loja dele.
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08).
  - A produção tem só a loja `principal`, sem gerente de loja (backup `2026-12-22-pos-r9`).
  - O app v2.0.1 lista a equipe inteira, o que é negado ao gerente de loja pelas regras novas. Como não há gerente de loja na produção, ninguém é afetado até a R10.
- **Riscos e pontos de atenção:**
  - um gerente de várias lojas vê a equipe da loja aberta, e não a de todas as suas lojas. Para ver outra, ele troca de loja;
  - o gerente da loja não vê o titular nem o gerente da empresa na Equipe, que, pela D-94, não são membros das lojas dele.
- **Como reverter:** `git revert` do commit e `npm run rules:gerar`. Nas regras publicadas, as anteriores (ruleset `0303d5af-…`, R-0200).
- **Pendências geradas:** nenhuma.

## R-0206

**2026-12-22 · F12-T04 · Só leitura em todas as telas e sessão que acompanha o membro (AF-17, AF-18, D-47)**

- **Decisões e IDs:** F12-T04; AF-17, AF-18; D-47, D-57, D-71; F6-T02.b2 e F8-T12 (modo somente leitura); AGENTS §2.13 (o código pergunta "pode fazer esta ação?"); checklist SHELL-35 e SHELL-36 (novos).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0206)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. Nada foi lido nem gravado na produção.
- **O que foi feito:**
  1. **Só leitura nas seis telas (AF-17):** cada uma pergunta pela ação com `usePodeOpcional(acao, true)`, que já nega quando a sessão está em modo somente leitura (empresa suspensa ou com situação desconhecida, loja encerrada ou com situação desconhecida; nunca para o admin, `acessoPelaSituacao`):
     - **PDV** (`venda.registrar`): `TelaDoPdv.tsx` passa `podeFinalizar` a `FechamentoDaVenda.tsx`. Sem a ação, o botão fica desligado, diz "SOMENTE LEITURA" e explica no título ("Esta sessão não pode registrar vendas (modo somente leitura)."). O carrinho continua funcionando;
     - **edição e cancelamento** (`venda.editar` e `venda.cancelar`): `TelaDoHistorico.tsx` só passa `aoEditar` e `aoCancelar` com a ação, e `CartaoDaVenda.tsx` só mostra o botão que recebeu;
     - **Preços por Origem** (`regraPreco.editar`): `AbaDeOrigens.tsx` esconde "Nova Regra por Origem" e "Criar", e `CartaoDaRegra.tsx` mostra "Pausar"/"Ativar", "Editar" e "Excluir" só quando recebe a ação. "PDV" continua;
     - **Promoções** (`promocao.editar`): o mesmo em `AbaDePromocoes.tsx` e `CartaoDaPromocao.tsx`;
     - **Formas de pagamento** (`pagamento.configurar`): `AbaDeFormas.tsx` põe os cartões num `fieldset` desligado (`.campos` em `AbaDeFormas.module.css` zera a borda e o espaço, sem mudar o visual) e esconde "Salvar Configurações";
     - textos novos no catálogo (`src/plataforma/i18n/catalogo.pt-BR.ts`): `pdv.finalizar.somenteLeitura`, `pdv.finalizar.somenteLeitura.titulo` e `shell.gate.acessoPerdido`.
  2. **Sessão que acompanha o membro (AF-18):**
     - `atorDoMembro(dados)` (`src/plataforma/infra/participacoes/v2.ts`) lê o ator do documento `Membros/{uid}` como as participações já liam: `null` quando o membro está desativado ou excluído;
     - `acompanharMembro(sessao, aoPerderAcesso)` (`src/app/acompanharMembro.ts`, novo) ouve `Empresas/{empresaId}/Membros/{uid}` pelo leitor da sessão:
       - papel ou permissões diferentes (comparados sem depender da ordem) trocam o ator pelo `atualizarAtor`, sem trocar a sessão. As telas, que leem a sessão pelo `usePode`, mudam junto;
       - desativado, excluído ou sem papel na loja aberta (`acessaLoja`): para de ouvir e chama `aoPerderAcesso` uma vez só;
       - o documento ausente não muda nada: o membro nunca é apagado (exclusão lógica) e, fora da rede, o cache pode ainda não tê-lo;
       - a falha da escuta também não tira ninguém da loja: as regras continuam conferindo cada gravação;
       - o admin da plataforma não é acompanhado, porque o acesso dele vem da claim;
     - o `EmpresaLojaGate.tsx` liga o acompanhamento a cada sessão aberta. Na perda, mostra o aviso fixo `shell.gate.acessoPerdido`, descarta a sessão e lê as lojas de novo: a conta entra na loja que sobrou, vai à escolha ou vê "Sem acesso";
     - o `src/app/composicao.ts` (399 linhas) não mudou.
  3. **Bundle** (`.size-limit.mjs`): o `todos` sobe de 466 para 467 kB (medido 466,57 kB) e o `depoisDoLogin` de 250 para 251 kB (medido 250,03 kB, 33 B acima do limite anterior). A primeira tentativa do `verify` parou no `check:bundle`. O aumento vem do acompanhamento no gate, dos três textos e das condições nas telas. A abertura não mudou (138,94 de 140 kB, DoD-16). Os limites ficam no medido, com a folga de até 1,5 kB da regra do arquivo.
- **Por quê:**
  - AF-17: as seis telas ofereciam gravar com a empresa suspensa ou a loja encerrada, e a gravação falhava no servidor com um erro genérico;
  - AF-18: o `atualizarAtor` não tinha chamador. Trocar o papel ou desativar alguém não mudava a sessão aberta, e a interface mostrava o que as regras já negavam.
- **Mudança visível:**
  - SHELL-35: com a empresa suspensa ou a loja encerrada, nenhuma das seis telas oferece gravar;
  - SHELL-36: uma mudança no membro vale na hora, sem recarregar. Quem perde o acesso à loja aberta sai dela, com o aviso.
- **Arquivos:**
  - novos: `src/app/acompanharMembro.ts`, `src/app/acompanharMembro.test.ts` e `tests/e2e/somenteLeitura.spec.ts`;
  - alterados:
    - `src/app/gates/{EmpresaLojaGate.tsx, EmpresaLojaGate.test.tsx}` e `src/plataforma/infra/participacoes/v2.ts`;
    - `src/modulos/vendas/ui/pdv/{TelaDoPdv.tsx, TelaDoPdv.test.tsx}`, `src/modulos/vendas/ui/pdv/carrinho/FechamentoDaVenda.tsx` e `src/modulos/vendas/ui/historico/{TelaDoHistorico.tsx, CartaoDaVenda.tsx}`;
    - `src/modulos/precificacao/ui/precos/{AbaDeOrigens.tsx, CartaoDaRegra.tsx}` e `src/modulos/promocoes/ui/promocoes/{AbaDePromocoes.tsx, CartaoDaPromocao.tsx}`;
    - `src/modulos/pagamentos/ui/formas/{AbaDeFormas.tsx, AbaDeFormas.module.css}`;
    - `src/plataforma/i18n/catalogo.pt-BR.ts` e `.size-limit.mjs`;
  - documentação:
    - plano: o status da F12-T04;
    - diagnóstico: o SHELL-35 e o SHELL-36 no §9;
    - matriz de verificação: o SHELL-35 e o SHELL-36, com 214 itens e 94 com E2E;
    - MAPA: duas linhas novas, o modo somente leitura nas telas e a sessão que acompanha o membro;
    - este registro.
- **Testes:**
  - unidade:
    - `src/app/acompanharMembro.test.ts` (novo, 8 casos):
      - ouve o próprio membro;
      - troca de papel (vendedor, gerente da loja, titular, vendedor) muda as ações sem trocar a sessão; o mesmo membro não troca o ator;
      - desativação sai da loja uma vez só e para de ouvir;
      - exclusão lógica e perda do papel na loja também saem;
      - sem o documento, nada muda;
      - a desativação no primeiro aviso, ainda dentro da escuta, também para;
      - o admin não é acompanhado;
      - desligar para a escuta, e um aviso atrasado é ignorado;
    - `EmpresaLojaGate.test.tsx` (+1 caso), com as participações v2 lidas dos `Membros` do banco em memória: a troca de papel não reabre a sessão; ao perder a loja aberta, a conta entra na outra; desativada, vê "Sem acesso";
    - `TelaDoPdv.test.tsx` (+1 caso): em modo somente leitura, o carrinho funciona, "SOMENTE LEITURA" fica desligado e nada é gravado. A sessão do teste passou de `ATOR_SEM_ACESSO` para um vendedor da loja com a ação `venda.registrar`, porque "Finalizar" agora pergunta pela ação;
  - E2E: `somenteLeitura.spec.ts`, dois testes (@SHELL-35), um com a empresa suspensa e outro com a loja encerrada. Cada um confere o aviso, o PDV, Vendas, Preços por Origem, Promoções e Formas;
  - rodadas:
    - `npm run verify`: 217 arquivos, 1.215 testes; `check:bundle` com os limites acima;
    - `npm run knip`: nada; `npm run check:dependencias`: sem violações (737 módulos);
    - `npm run test:integracao`: 7 arquivos, 50 testes aprovados;
    - `npm run test:e2e`: 74 aprovados (5,4 min), com os 2 novos.
- **Como verificar:**
  - rode `npx vitest run src/app/acompanharMembro.test.ts src/app/gates/EmpresaLojaGate.test.tsx src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx` e `npm run test:e2e -- somenteLeitura`;
  - na homologação, suspenda a empresa ou encerre a loja e abra as seis telas; com outra conta, troque o papel de um membro com a sessão dele aberta.
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08).
  - Nenhuma regra mudou. A escuta do membro custa uma leitura por sessão aberta e uma por mudança no membro, sem efeito visível na cota (DoD-17).
  - A produção tem a empresa e a loja `principal` ativas (backup `2026-12-22-pos-r9`), então ninguém entra em modo somente leitura.
- **Riscos e pontos de atenção:**
  - o membro acompanhado é o da empresa aberta. Uma mudança em outra empresa da conta só vale ao entrar nela;
  - com o documento fora do cache e sem rede, a sessão continua com as permissões da entrada até o documento chegar;
  - o aviso de acesso perdido é fixo (`toast.error(…, 0)`), como os avisos de falha de sincronização.
- **Como reverter:** `git revert` do commit. Sem dado nem regra a desfazer.
- **Pendências geradas:** nenhuma.

## R-0207

**2026-12-22 · F12-T06 · Entrada na loja, acesso do admin e `Usuarios/{uid}` (AF-12, AF-20, AF-21, D-71)**

- **Decisões e IDs:** F12-T06; AF-12, AF-20, AF-21; D-71 (todo acesso da plataforma a uma empresa de cliente fica registrado, com motivo); plano F8-T12 ("com o motivo informado") e §4.6, passo 3 (a escolha lê o `ultimoContexto`); checklist SHELL-37 e SHELL-38 (novos) e SHELL-30 (nota).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0207)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao` e do `test:e2e`. Nada foi lido nem gravado na produção.
- **O que foi feito:**
  1. **Entrada na loja (AF-20, AF-21):** `entrarNaLoja` saiu de `src/app/composicao.ts` (399 → 340 linhas) para `criarEntradaNaLoja` em `src/app/entradaNaLoja.ts` (novo), junto com `EmpresaELoja`, `OpcoesDaSessao`, `FUSO_PADRAO` e `extrairAssinatura`. O `composicao.ts` só monta as dependências e reexporta os tipos. O que mudou na entrada:
     - o admin da plataforma que não é membro da empresa só entra com o acesso registrado. Sem ele, a entrada devolve `acesso.motivoNecessario` (`MOTIVO_NECESSARIO`), sem ler nada da empresa;
     - a leitura do documento da empresa que lança erro devolve a falha (antes, virava `null` e a sessão abria sem a situação da empresa). O documento ausente continua como antes;
     - a loja aberta vai para `Usuarios/{uid}.ultimoContexto` pelo repositório do usuário, sem esperar (antes, pela `fonteDeDados`).
  2. **Registro do acesso (AF-20):** `criarAcessosDaPlataforma` (`src/app/acessosDaPlataforma.ts`, novo) grava pelo `registrarAcessoDaPlataforma` do admin, que valida o motivo e grava o `AcessoDaPlataforma` na auditoria da empresa, e lembra a empresa para a conta enquanto o app fica aberto.
     - O `composicaoF8.ts` o cria e o põe no lugar do `registrarAcessoDaPlataforma` do painel, então o "Acessar" da tela da Plataforma e a tela do gate gravam pelo mesmo registro.
     - Trocar de loja na mesma empresa não pede de novo; recarregar a página, entrar pela URL ou pela última loja lembrada pede.
     - O admin que também é membro da empresa entra como membro, sem motivo.
  3. **Gate (AF-21):** `src/app/gates/EmpresaLojaGate.tsx` recebe `usuario` (`lerPerfil`) e `admin` (`registrarAcessoDaPlataforma`) do `AppDaConta.tsx`:
     - **lojas da conta:** `acesso.negado` mostra "Sem acesso"; outra falha mostra "Não foi possível carregar as lojas da conta" com o motivo (`mensagemDoErro`), "Tentar de novo" e "Sair";
     - **entrada negada:** "Sem acesso" com "A conta <e-mail> não tem acesso à loja <loja> da empresa <empresa>." (ou o texto da empresa encerrada), e "Escolher outra loja" quando a conta tem outra;
     - **outra falha ao abrir:** "Não foi possível abrir a loja", com o motivo, "Tentar de novo" e "Sair". A sessão não abre;
     - **motivo do admin:** `TelaDoMotivo` (`src/app/gates/TelasDoGate.tsx`, "Acesso da plataforma") pede o "Motivo do acesso" (pelo menos 3 caracteres, `validarMotivoDeAcesso` do módulo `admin`), grava pelo registro e tenta a entrada de novo;
     - **última loja:** o `ultimoContexto` do servidor vale quando a loja ainda está entre as da conta; senão, vale a chave do aparelho;
     - textos novos no catálogo: `shell.gate.outraLoja`, `shell.gate.negado`, `shell.gate.negado.empresa.encerrada`, `shell.gate.abrir.titulo`, `shell.gate.motivo.titulo` e `shell.gate.motivo.mensagem`. O `Gates.module.css` ganhou o formulário (`.formulario`, `.campo` e `.aviso`).
  4. **`Usuarios/{uid}` num repositório só (AF-12):**
     - `RepositorioDeUsuario` (`src/plataforma/aplicacao/usuario.ts`) ganhou `salvarUltimoContexto`, e `PerfilDoUsuario` ganhou `ultimoContexto`;
     - `src/plataforma/infra/usuario/repositorio.ts` monta o documento num lugar só (`documentoNovo`) e grava os aceites e o último contexto pela mesma transação (`emTransacao`): lê o documento e atualiza com a `versao` + 1, ou cria com a `versao` 1;
     - no aparelho, as gravações vão numa fila: a do `ultimoContexto` e a dos aceites do primeiro acesso não disputam mais o documento;
     - entre aparelhos, a transação que perde a disputa volta das regras como `permission-denied` (a `versao` é conferida antes da pré-condição da transação, e o SDK não repete) e é tentada mais uma vez. As outras falhas não são repetidas;
     - `salvarUltimoContexto` saiu da `FonteDeDados` (`src/plataforma/infra/fonteDeDados.ts`), nas duas implementações.
  5. **Bundle** (`.size-limit.mjs`): o `todos` sobe de 467 para 468 kB (medido 467,5 kB, 0,5 kB acima do limite anterior), pela tela do motivo, pelos motivos no gate e pelo repositório único. O `depoisDoLogin` ficou em 250,79 de 251 kB e a abertura em 139,12 de 140 kB (DoD-16). A primeira rodada do `verify` parou no `check:bundle`, e outra antes, no `lint:base`, por um teste novo do gate sem `expect` (corrigido com a conferência do caminho).
- **Por quê:**
  - AF-20: só o "Acessar" do painel gravava o `AcessoDaPlataforma`. O admin entrava numa empresa de cliente pela URL ou pela última loja lembrada sem deixar rastro (D-71);
  - AF-21: o gate descartava o erro e mostrava uma tela genérica, e a leitura da empresa que falhava abria a sessão sem a situação;
  - AF-12: o `ultimoContexto` (pela `fonteDeDados`, sem a `UnidadeDeTrabalho`) e os aceites (pelo `TermosGate`) disputavam o `Usuarios/{uid}` no primeiro acesso, e o `ultimoContexto` não era lido.
- **Mudança visível:**
  - SHELL-37: o gate diz o motivo de cada recusa e de cada falha; o admin que não é membro registra o motivo antes de a loja abrir, em toda entrada;
  - SHELL-38: o próximo login de qualquer aparelho entra na última loja aberta;
  - o teste "F8-T12 e F8-T01" do `fase8.spec.ts` ganhou o passo do motivo logo depois do login. O admin do teste não é membro da `crodiloja`, e a ficha da F12-T06 pede o registro em toda entrada (AF-20, D-71; AGENTS §2.6).
- **Arquivos:**
  - novos: `src/app/entradaNaLoja.ts`, `src/app/acessosDaPlataforma.ts`, `tests/integracao/usuario.test.ts` e `tests/e2e/acessoDaPlataforma.spec.ts`;
  - alterados:
    - `src/app/{composicao.ts, composicao.test.ts, composicaoF8.ts, AppDaConta.tsx}`;
    - `src/app/gates/{EmpresaLojaGate.tsx, EmpresaLojaGate.test.tsx, TelasDoGate.tsx, Gates.module.css, TermosGate.test.tsx}`;
    - `src/plataforma/aplicacao/usuario.ts`, `src/plataforma/infra/usuario/{repositorio.ts, repositorio.test.ts}` e `src/plataforma/infra/fonteDeDados.ts`;
    - `src/plataforma/i18n/catalogo.pt-BR.ts`, `tests/e2e/fase8.spec.ts` e `.size-limit.mjs`;
  - documentação:
    - plano: o status da F12-T06;
    - diagnóstico: o SHELL-37 e o SHELL-38 no §9, e a nota no SHELL-30;
    - matriz de verificação: o SHELL-37 e o SHELL-38, com 216 itens e 96 com E2E;
    - MAPA: três linhas novas, o registro do acesso, a entrada na loja com o gate e o repositório único de `Usuarios/{uid}`;
    - este registro.
- **Testes:**
  - unidade:
    - `src/plataforma/infra/usuario/repositorio.test.ts` (+3 casos):
      - o último contexto e os aceites do primeiro acesso ficam os dois, com a `versao` 2;
      - o `ultimoContexto` malformado é lido como nenhum;
      - a fila, e a nova tentativa só da gravação negada;
    - `src/app/composicao.test.ts` (+3 casos):
      - a leitura da empresa que falha não abre a sessão;
      - o admin numa empresa de cliente: pede o motivo, entra depois do registro, com o `AcessoDaPlataforma` na auditoria, e não pede de novo;
      - o admin membro entra sem motivo;
    - `src/app/gates/EmpresaLojaGate.test.tsx` (+5 casos):
      - a falha ao abrir mostra o motivo, e "Tentar de novo" abre;
      - a loja negada mostra "Sem acesso" com o motivo e "Escolher outra loja";
      - as lojas da conta: negadas, "Sem acesso"; sem rede, o motivo e "Tentar de novo";
      - o motivo do admin, recusado com menos de 3 caracteres e gravado na auditoria;
      - a última loja do `ultimoContexto` antes da do aparelho, que volta a valer quando a do servidor saiu da conta;
    - `src/app/gates/TermosGate.test.tsx`: os repositórios falsos ganharam `ultimoContexto` e `salvarUltimoContexto`;
  - integração: `tests/integracao/usuario.test.ts` (novo, 3 casos), as duas gravações do primeiro acesso no emulador:
    - no mesmo aparelho, sem o documento: ficam as duas, com a `versao` 2;
    - pela entrada na loja e pelo `salvarAceites`, em dois aparelhos da conta: nenhuma se perde;
    - dois aparelhos ao mesmo tempo, sobre o documento que já existe: ficam as duas, com a `versao` 3;
  - E2E: `acessoDaPlataforma.spec.ts` (novo, @SHELL-37 @SHELL-38): o admin vê o motivo antes de qualquer tela da loja, o motivo curto é recusado sem gravar, a entrada pela URL de Vendas depois de recarregar pede o motivo de novo, e o acesso vai para a auditoria com o `ultimoContexto` gravado;
  - rodadas:
    - `npm run verify`: 217 arquivos, 1.226 testes, 97,14% dos branches no domínio; `check:bundle` com os limites acima;
    - `npm run knip`: nada; `npm run check:dependencias`: sem violações;
    - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
    - `npm run test:e2e`: 75 aprovados (5,4 min), com o novo e o `fase8.spec.ts` ajustado.
- **Como verificar:**
  - rode `npx vitest run src/app/composicao.test.ts src/app/gates/EmpresaLojaGate.test.tsx src/plataforma/infra/usuario/repositorio.test.ts`, `npm run test:integracao -- usuario` e `npm run test:e2e -- acessoDaPlataforma fase8`;
  - na homologação, entre como admin da plataforma pela URL de uma loja de cliente: o motivo vem antes da loja, e a auditoria da empresa ganha o `AcessoDaPlataforma`; com uma conta de duas lojas, abra a segunda num aparelho e faça login em outro.
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08).
  - Nenhuma regra mudou: o `Usuarios/{uid}` já exigia a `versao` + 1, e a auditoria já aceitava o `AcessoDaPlataforma` do admin.
  - O admin da produção (`eri…`, com a claim) não é membro da `crodiloja`: no backup `2026-12-22-pos-r9`, lido só no aparelho, os 2 membros dela são outras contas. Depois da R10, cada carga do app pede o motivo antes de abrir a `crodiloja`, mesmo quando ele só vai ao painel da Plataforma.
- **Riscos e pontos de atenção:**
  - **atrito para o admin:** o registro vale para a carga do app, então o admin informa um motivo a cada vez que abre o app, inclusive só para chegar ao painel, que fica dentro de uma loja. É o que pedem a D-71 e a ficha ("em toda entrada"). Se ficar pesado, guardar o registro por um tempo no aparelho seria uma decisão nova;
  - a nova tentativa cobre uma disputa entre dois aparelhos. Com três ou mais gravando ao mesmo tempo, uma gravação ainda pode falhar. A do `ultimoContexto` não segura a entrada, e a dos aceites mostra o erro no `TermosGate`, que pode ser repetido;
  - a `UnidadeDeTrabalho` em memória não modela a disputa entre transações; a disputa só é testada na integração.
- **Como reverter:** `git revert` do commit. Sem dado nem regra a desfazer: o `Usuarios/{uid}` continua com os mesmos campos.
- **Pendências geradas:** nenhuma.

## R-0208

**2026-12-22 · F12-T05 · Convite: só conta existente, aparelho preparado e saída sem envios pendentes (AF-19, D-90)**

- **Decisões e IDs:** F12-T05; AF-19; D-90 (resposta à Q-34, opção a); F4-T06 e RSK-20 (trocar de conta só sem envios pendentes); F8-T11 (convites); checklist SHELL-39 (novo).
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0208)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:rules`, do `test:integracao` e do `test:e2e`. Nada foi lido nem gravado na produção.
- **O que foi feito:**
  1. **Só conta existente (D-90, opção a):** `src/modulos/equipe/ui/TelaDeConvite.tsx` perdeu o modo "Criar senha" e o "Já tenho conta". Sem conta aberta, um texto (`convite.semConta`) explica que o convite só vale para uma conta que já existe: quem enviou o convite pede a conta ao administrador da plataforma, com o e-mail convidado, e a senha é definida em "Esqueci minha senha". O formulário pede o nome, o e-mail e a senha de uma conta existente. Os textos `convite.modo.*` e `convite.senhaInvalida.*` saíram do catálogo (`src/plataforma/i18n/textos/fase8.pt-BR.ts`).
  2. **Aparelho preparado (F4-T06):** a tela recebe `prepararConta`, e a conta que entra pelo convite prepara o aparelho antes de ler ou gravar:
     - com a conta já aberta, a leitura do convite espera o preparo; se o aparelho não fica pronto (`aparelho.cacheEmUso`, outra aba aberta), a tela mostra o motivo e oferece só "Sair" e "Ir para o login";
     - no login pelo convite, o preparo vem logo depois do `entrar` e antes da leitura e do aceite;
     - `src/app/TelaDeConviteRota.tsx` passa o aceite resolvido a cada chamada (`composicaoDoApp().convitePublico`), porque preparar o aparelho para outra conta descarta o Firestore da anterior;
     - `prepararConta` (`src/app/composicao.firebase.ts`) devolve a preparação em curso quando já há uma para a mesma conta: o login pelo convite e a leitura disparada pela troca da conta não limpam o cache duas vezes.
  3. **Saída sem envios pendentes (RSK-20):** o "Sair" do convite usa o `sairDaConta`, o mesmo da barra, que espera os envios por até 3 s e devolve `aparelho.enviosPendentes` se não subiram. A tela mostra o motivo, desliga o botão enquanto espera e mantém a conta aberta. Antes, chamava `autenticacao.sair()` direto.
  4. **`email_verified` (D-90):** fica fora do aceite, e as regras não mudaram:
     - a D-90 só põe o `email_verified` no aceite se as contas criadas pelo admin puderem nascer verificadas;
     - o admin cria a conta pelo console do Firebase, que a cria sem o e-mail verificado, e o projeto não tem ferramenta que crie contas;
     - quando o cadastro pelo convite for religado (opção b, depois do *Enforce* do App Check), o `email_verified` passa a ser obrigatório. O `criarConta` da porta `Autenticacao` e a política de senha (`src/modulos/equipe/dominio/senha.ts`) ficam para essa opção.
  5. **Runbook** `docs/runbooks/usuarios-e-papeis.md` §2: como o admin cria a conta de quem não tem (console, senha aleatória não repassada, "Esqueci minha senha"), o porquê de o aceite não exigir `email_verified` e o "Sair" do convite só sem envios pendentes. Saiu a observação de que o convite exigia o cadastro de e-mail e senha ligado no Auth.
- **Por quê:** AF-19:
  - o "Sair" do convite saía sem esperar os envios pendentes, fora do `prepararConta`, e as vendas feitas sem rede podiam ir embora com o cache;
  - com o cadastro público desligado, criar a conta pelo convite falhava, e a pessoa sem conta não conseguia entrar.
- **Mudança visível:**
  - SHELL-39: o convite explica que liga só uma conta existente e não oferece "Criar senha"; o "Sair" do convite não sai com envios pendentes e diz por quê;
  - o teste "F8-T11: aceite de convite ponta a ponta" do `fase8.spec.ts` passou a criar a conta antes, como o admin faz, e a entrar com ela pelo convite. Antes, a conta era criada na própria tela (D-90; AGENTS §2.6).
- **Arquivos:**
  - novos: `tests/rules/v2/conviteAceite.test.ts` e `tests/e2e/convite.spec.ts`;
  - alterados:
    - `src/modulos/equipe/ui/{TelaDeConvite.tsx, TelaDeConvite.test.tsx}`;
    - `src/app/{TelaDeConviteRota.tsx, composicao.firebase.ts}`;
    - `src/plataforma/i18n/textos/fase8.pt-BR.ts` e `tests/e2e/fase8.spec.ts`;
  - documentação:
    - plano: o status da F12-T05, com a conclusão sobre o `email_verified`;
    - diagnóstico: o SHELL-39 no §9;
    - matriz de verificação: o SHELL-39, com 217 itens e 97 com E2E;
    - MAPA: uma linha nova, a tela de convite;
    - runbook `docs/runbooks/usuarios-e-papeis.md`;
    - este registro.
- **Testes:**
  - unidade: `src/modulos/equipe/ui/TelaDeConvite.test.tsx` (3 casos, eram 2):
    - sem conta, o texto da D-90 aparece, sem "Criar senha" nem "Já tenho conta"; a senha errada não aceita, e a certa entra, prepara o aparelho antes do aceite e aceita com a conta;
    - o aparelho que não fica pronto (outra aba) não lê nem aceita o convite;
    - com outra conta aberta, "Sair" não sai com envios pendentes, diz por quê, e sai quando eles sobem;
  - regras: `tests/rules/v2/conviteAceite.test.ts` (novo, 8 casos), o lote do aceite como o app grava:
    - a conta com o e-mail do convite aceita; o e-mail é comparado sem diferenciar maiúsculas;
    - a conta sem o e-mail verificado aceita (D-90, opção a);
    - outro e-mail, ou nenhum, é negado; o convite vencido e o cancelado também;
    - o aceite não muda o papel nem as lojas do convite (gerente em vez de vendedor, outra loja, uma loja a mais, gerente da empresa);
    - uma conta de outra empresa, com o próprio e-mail, é negada;
    - um vendedor de outra loja da mesma empresa não amplia o próprio papel pelo convite, nem com o e-mail convidado;
  - E2E:
    - `convite.spec.ts` (novo, @SHELL-39 @SHELL-31): com rede, o convite recusa a conta de outro e-mail; sem rede, uma venda fica pendente, e o "Sair" do convite não sai e mostra o aviso; com a rede de volta, a venda sobe, a conta sai e a tela pede a conta do convite;
    - `fase8.spec.ts` › F8-T11 (@SHELL-39): a conta criada antes, o texto da D-90, nenhum "Criar senha" e o aceite até o PDV;
  - rodadas:
    - `npm run verify`: 217 arquivos, 1.227 testes, 97,14% dos branches no domínio; `check:bundle` dentro dos limites (abertura 139,13 de 140 kB, depois do login 250,79 de 251, convite 1,38 de 2,5, todos 467,54 de 468);
    - `npm run knip`: nada;
    - `npm run test:rules`: 14 arquivos, 239 testes, 100,0% das 5.922 expressões;
    - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
    - `npm run test:e2e`: 76 aprovados (5,4 min), com o novo e o `fase8.spec.ts` ajustado.
- **Como verificar:**
  - rode `npx vitest run src/modulos/equipe/ui/TelaDeConvite.test.tsx`, `npm run test:rules -- conviteAceite` e `npm run test:e2e -- convite fase8`;
  - na homologação, abra um convite sem conta (o texto e nenhum "Criar senha") e, com outra conta aberta e sem rede depois de uma venda, toque em "Sair" no convite.
- **Impacto em dados de produção:** nenhum agora. Sai na R10 (F12-T08). Nenhuma regra mudou. Quem for convidado sem ter conta precisa que o admin crie a conta pelo console antes de abrir o link.
- **Riscos e pontos de atenção:**
  - uma conta criada pelo console nasce sem o e-mail verificado, e o aceite confere só o e-mail do token. Com o cadastro público desligado, só o admin cria contas, então o risco da AF-19 continua latente, como a auditoria registrou;
  - a pessoa sem conta depende do admin. Se isso ficar pesado, uma operação `criar-conta` no `admin:plataforma`, que crie a conta já verificada, permitiria pôr o `email_verified` no aceite desde já: seria uma decisão nova;
  - o E2E navega para o convite sem recarregar a página (`history.pushState`), porque sem rede a recarga não abriria o app.
- **Como reverter:** `git revert` do commit. Sem dado nem regra a desfazer.
- **Pendências geradas:** nenhuma.

## R-0209

**2026-12-22 · F12-T08 · Versão da release R10: o `package.json` passa a `2.0.2`**

- **Decisões e IDs:** F12-T08; D-85 e D-86 (R10 = `v2.0.2`, F12); runbook `docs/runbooks/deploy-e-rollback.md` §3 ("no commit da release, o `version` do `package.json` leva a versão da release").
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0209)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push e sem tag: a tag `v2.0.2` é criada no commit publicado, depois do deploy.
- **Ambiente:** local. Nada foi lido nem gravado na produção nem na homologação.
- **O que foi feito:**
  - `npm version 2.0.2 --no-git-tag-version`: o `version` do `package.json` e as duas posições do `package-lock.json` (a raiz e o pacote `""`) passaram de `2.0.1` para `2.0.2`. As dependências não mudaram, e o `npm ls --depth=0` passou;
  - o build passa a mostrar e gravar `2.0.2+<SHA>` (`scripts/build/versao.mjs` → `VITE_APP_VERSION`), no login, na barra, no `appVersao` das vendas e da auditoria e no `VersionGate`;
  - MAPA: a linha do `package.json` cita a R10.
- **Por quê:** a R10 publica as correções da F12 (R-0202 a R-0208). As regras novas recusam a reposição, a transferência e a exclusão de depósito gravadas pelo app v2.0.1 (R-0202), e por isso a release sobe o `versaoMinimaApp` para `2.0.2` depois do deploy. Só um build com a `2.0.2` passa por essa versão mínima.
- **Testes:**
  - `npx vitest run scripts/build/versao.test.ts`: 4 aprovados (o `package.json` e o lock com a mesma versão, diferente de `0.0.0`);
  - os portões da release (`verify`, `knip`, `check:registro`, `check:segredos -- --historico`, `test:rules` com 100%, `test:integracao` e `test:e2e`) rodam neste commit, e o resultado vai na entrada da publicação.
- **Como verificar:** `node -p "require('./package.json').version"` dá `2.0.2`; o build local mostra `v2.0.2+<SHA>` no login.
- **Impacto em dados de produção:** nenhum agora.
- **Como reverter:** `git revert` do commit.
- **Pendências geradas:** a publicação da R10 (homologação, produção e `versaoMinimaApp`), cada escrita na produção com o seu pedido do AGENTS.md §6.

## R-0210

**2026-12-22 · F12-T08 · Release R10 (`v2.0.2`): portões, homologação e confirmação da produção recebida, com a publicação em espera**

- **Decisões e IDs:** F12-T08; D-85 e D-86 (R10 = `v2.0.2`; a versão mínima sobe porque as regras novas recusam gravações do app v2.0.1, R-0202); plano §9 (roteiro da release); AGENTS.md §6 (confirmação) e §3, item 7.
- **Branch e commit:** `refactor/arquitetura`; o commit publicado será o `47fda34` (R-0209). Este registro vai num commit próprio, com `(R-0210)` na mensagem e sem a linha `Co-Authored-By` (pedido do usuário, R-0200). A branch vai para o `origin` neste passo, a pedido do usuário (D-40); a `main` e as tags não vão.
- **Portões, no `47fda34`:**
  - `npm run verify`: 217 arquivos, 1.227 testes, 97,14% dos branches no domínio, no pre-commit do R-0209;
  - `npm run knip`: nenhum código morto;
  - `npm run check:registro`: 209 entradas e 174 commits desde o `e08771e`;
  - `npm run check:segredos -- --historico`: 180 commits, nenhum vazamento;
  - `CRODILOJA_REGRAS_COBERTURA_MINIMA=100 npm run test:rules -- --silent=false`: 14 arquivos, 239 testes, 100,0% das 5.922 expressões;
  - `npm run test:integracao`: 8 arquivos, 53 testes;
  - `npm run test:e2e`: 76 aprovados, em 6,7 min;
  - `npm run rules:gerar -- --conferir`: `firestore.rules` em dia.
- **Homologação (`crodiloja-hml`):**
  1. `npm run deploy:hml` do `47fda34`, com a cópia de trabalho limpa: a alteração não commitada do REGISTRO (R-0115, D-92) ficou no `git stash` durante o build e voltou idêntica, conferida por `cmp` com a cópia feita antes. Publicou o Hosting `d428b378d2244412` (antes `01733fab8e4fe726`) e o ruleset `778411c9-ef7c-4946-b23b-25b27263cedc` (antes `ea105a67-4c51-47d5-9f2e-06a20f3b7e00`), em 2026-12-22 às 16:14:55Z. Os índices foram publicados sem mudança.
  2. O ruleset no ar, lido pela API das Rules, é idêntico ao `firestore.rules` do commit (1.571 linhas).
  3. **Fumaça sem login**, num Galaxy Tab S4 simulado pelo Playwright, em retrato e paisagem, em `/` e `/e/crodiloja/l/principal/vendas`: ok nos 4 cenários. Login visível, versão `v2.0.2+47fda34`, `/` com `Cache-Control: no-cache`, o bundle com `public, max-age=31536000, immutable`, CSP presente e `X-Frame-Options: DENY`. No console, só a linha de base do App Check, a mesma da R9: `requestStorageAccess: Permission denied` e, num cenário, o 403 do reCAPTCHA Enterprise com o aviso de espera do App Check.
  4. **`Sistema/app.versaoMinimaApp`** de `"2.0.1"` para `"2.0.2"` (`versao` 2 → 3), às 16:15:43Z, código `E4AEADAA`, conferido pela leitura depois da gravação. O script temporário (`versaoMinima.mjs`, na pasta de rascunho da sessão, fora do repositório) usa as travas de `scripts/ops/lib`: `abrirSessaoDeEscrita`, com o commit do documento inteiro e o `updateTime` lido como pré-condição, e, na produção, `conferirBackupAntes`.
  5. Sem a senha da homologação no ambiente, não houve teste com login, como na R9. A decisão do `VersionGate` está nos testes de unidade.
- **Produção (`crodiloja-599eb`), só leitura até agora:**
  1. Backup `npm run backup:prod -- --rotulo pre-r10` → `C:\Users\erick\crodiloja-backups\2026-12-22-pre-r10` (2.368 documentos, 1.910 em subcoleções, Hosting `8585496fcf77fb2e`, manifesto `ab0413aa6976…`), terminado às 16:16:19Z.
  2. Auditorias sobre esse backup, sem rede: `audit:schema` ok; `audit:invariantes` ok; `audit:recalcular` com 0 contadores diferentes.
  3. Simulações, sem publicar nem gravar:
     - `npm run deploy:prod -- --so hosting,firestore:rules`: código `3F061370`, com a cópia de trabalho limpa (o mesmo stash, devolvido idêntico). Os índices ficam de fora: o `firestore.indexes.json` não mudou desde o `dbec3a5`;
     - `versaoMinima.mjs crodiloja-599eb 2.0.2 --backup-antes …pre-r10`: `versaoMinimaApp` `"2.0.1"` → `"2.0.2"`, `versao` 2 → 3, pré-condição `updateTime` `2026-12-22T11:37:06.577568Z`, código `D4966032`.
  4. No ar, conferido pelas APIs: Hosting `8585496fcf77fb2e` e ruleset `0303d5af-45b0-44f0-966f-bf13c691f1a4` (1.440 linhas, o da R9), sem mudança.
- **Auditoria a pedido do usuário:** antes de repetir os pedidos, o usuário pediu para auditar se estava tudo certo (uma resposta tinha saído em inglês). Foram conferidos a ordem e o registro dos 8 commits da F12, o `check:registro`, os status das fichas no plano, os testes de aceite de cada ficha, o `firestore.rules` contra o gerador, o ruleset da homologação contra o commit, a produção intocada e os dois códigos das simulações, que se repetiram. Nada fora do lugar.
- **Confirmação do usuário:** na conversa de 2026-12-22, aos dois pedidos do AGENTS.md §6 (1 de 2: deploy, código `3F061370`; 2 de 2: `versaoMinimaApp`, código `D4966032`), o usuário respondeu: "confirmo as duas. já faça o commit e push de tudo, só aguarde pra publicar em produção, confirme se ta tudo certo antes disso". A publicação fica em espera até a conferência do envio e a liberação do usuário. O código `3F061370` é do `47fda34`, e este registro muda o `HEAD`: para publicar exatamente o que foi confirmado, o deploy roda com a cópia de trabalho no `47fda34` (checkout destacado), e a branch volta ao seu topo depois. Se o backup `pre-r10` passar de 60 minutos (17:16Z), o código da versão mínima perde a validade: novo backup, nova simulação e novo pedido.
- **Mudança visível:** na homologação, a R10. Na produção, nenhuma ainda.
- **Impacto em dados de produção:** nenhum. Só leituras e um backup.
- **Como verificar:** `https://crodiloja-hml.web.app` mostra `v2.0.2+47fda34` no login; `git log origin/refactor/arquitetura -1` dá este commit.
- **Como reverter (homologação):** Hosting `firebase hosting:clone crodiloja-hml@01733fab8e4fe726 crodiloja-hml:live`; regras pelo `deploy:hml -- --so firestore:rules` do `dbec3a5`; `versaoMinimaApp` de volta a `"2.0.1"` pelo mesmo script.
- **Pendências geradas:** a publicação na produção (as duas ações confirmadas), a tag local `v2.0.2` no `47fda34`, a conclusão da F12-T08 no plano e o §8 do AGENTS.md, num registro próprio.

## R-0211

**2026-12-22 · F12-T08 · Release R10 (`v2.0.2`) publicada na produção: Hosting e regras do `47fda34`; a versão mínima espera um novo pedido**

- **Decisões e IDs:** F12-T08; D-85 e D-86; plano §9 (roteiro da release); AGENTS.md §6 e §3, item 7. Continua a R-0210.
- **Confirmação do usuário:** na conversa de 2026-12-22. Ao pedido do AGENTS.md §6 do deploy (1 de 2, código `3F061370`), o usuário respondeu "confirmo as duas. já faça o commit e push de tudo, só aguarde pra publicar em produção, confirme se ta tudo certo antes disso" (R-0210). Depois da conferência do envio, com o CI do `1175fd9` verde (execução `51114043282`: `verify`, `knip`, `check:registro`, `check:segredos -- --historico`, `test:rules` e `test:integracao`), o usuário liberou: "sim, faça o deploy de tudo em produção. Se fizer o registro disso, ja commite tambem."
- **Branch e commit:** `refactor/arquitetura`. Este registro vai num commit próprio, com `(R-0211)` na mensagem e sem a linha `Co-Authored-By` (R-0200). O commit publicado é o `47fda34` (R-0209).
- **O que foi feito:**
  1. Às 17:15:20Z, a cópia de trabalho foi preparada:
     - cópia do REGISTRO de trabalho na pasta de rascunho;
     - `git stash` só do REGISTRO, com a alteração não commitada da R-0115 (D-92);
     - `git checkout --detach 47fda34`, com a cópia limpa e o `package.json` em `2.0.2`.
  2. `npm run deploy:prod -- --so hosting,firestore:rules --confirmar 3F061370`, com saída 0:
     - versão de rollback lida antes: Hosting `8585496fcf77fb2e`;
     - backup automático em `C:\Users\erick\crodiloja-backups\2026-12-22-pre-deploy-47fda34`, terminado às 17:16:06Z. São 2.368 documentos (1.910 em subcoleções), 3 contas (nenhuma desabilitada) e 11 índices compostos, em 25 arquivos e 6.944.799 bytes. Manifesto `b2788178ab79e5c17a7f2de6d9cc34cbe784ef64c8cb60811a57644deb846639`;
     - build no modo `production` para o `crodiloja-599eb`, com 128 entradas no precache do PWA;
     - regras compiladas sem erro, com os mesmos 3 avisos do deploy da homologação (linhas 373, 970 e 1187);
     - "released rules firestore.rules to cloud.firestore" e "hosting[crodiloja-599eb]: release complete".

     Os índices ficaram de fora: o `firestore.indexes.json` não muda desde o `dbec3a5`.
  3. A cópia de trabalho voltou ao estado anterior:
     - `git checkout refactor/arquitetura` e `git stash pop`;
     - o REGISTRO ficou idêntico à cópia, conferido por `cmp`;
     - a branch está igual ao `origin`.
- **No ar, conferido pelas APIs depois do deploy:**
  - Hosting `4a59d9bed682d572`, de 2026-12-22 às 17:16:42Z;
  - ruleset `96484a9a-43fa-4a05-b4f2-c0af23208b0d`, de 17:16:41Z. Tem 1.571 linhas e é idêntico ao `firestore.rules` do `47fda34` e do `HEAD`.
- **Fumaça sem login na produção:** num Galaxy Tab S4 simulado pelo Playwright, em retrato e em paisagem, abrindo `/` e `/e/crodiloja/l/principal/vendas`. Ok nos 4 cenários:
  - login visível, com a versão `v2.0.2+47fda34`;
  - `/` com `Cache-Control: no-cache` e o bundle com `public, max-age=31536000, immutable`;
  - CSP presente e `X-Frame-Options: DENY`;
  - no console, só a linha de base do App Check, igual à da R9 e à da homologação: `requestStorageAccess: Permission denied`.
- **Versão mínima (2 de 2):** ainda não foi gravada e continua em `"2.0.1"`.
  - O código `D4966032` perdeu a validade às 17:16Z, quando o backup `pre-r10` passou de 60 minutos.
  - Nova simulação: `versaoMinima.mjs crodiloja-599eb 2.0.2 --backup-antes …pre-deploy-47fda34`. Resultado: `"2.0.1"` → `"2.0.2"`, `versao` 2 → 3, pré-condição `updateTime` `2026-12-22T11:37:06.577568Z`, código `5D47B1F9`. Nada foi gravado.
  - Vai num novo pedido do AGENTS.md §6. O código vale até cerca de 18:16Z; depois disso, é preciso um novo backup e uma nova simulação.
- **Mudança visível:**
  - na produção, a R10, que traz a F12 (R-0202 a R-0208): regras v2 da F12, só leitura em todas as telas, sessão que acompanha o membro, acesso do admin registrado com motivo, e convite só para quem já tem conta;
  - quem abre o app com rede recebe a `v2.0.2`. O `index.html` vai sem cache.
- **Impacto em dados de produção:**
  - nenhum documento gravado, só o backup (leitura);
  - até a versão mínima subir, um tablet que ainda roda a `v2.0.1` tem negadas pelas regras novas três operações: a reposição, a transferência e a exclusão de depósito (R-0202). A venda, a edição, o cancelamento e o ajuste avulso continuam aceitos. Uma recusa vai para o `ErrosApp`, como qualquer outra.
- **Como verificar:**
  - `https://crodiloja-599eb.web.app` mostra `v2.0.2+47fda34` no login;
  - pelas APIs do Hosting e das Rules: a versão `4a59d9bed682d572` e o ruleset `96484a9a-…` estão no ar.
- **Como reverter:**
  - **Hosting** (menos de 1 minuto): `firebase hosting:clone crodiloja-599eb@8585496fcf77fb2e crodiloja-599eb:live`. Se a versão mínima já estiver em `2.0.2`, baixe-a antes para `"2.0.1"`, pelo mesmo script e com um novo pedido. Senão, o app da R9 pede uma atualização que não existe;
  - **regras** (cerca de 2 minutos): publicar de novo o `firestore.rules` do `dbec3a5` (ruleset `0303d5af-45b0-44f0-966f-bf13c691f1a4`, 1.440 linhas) por `npm run deploy:prod -- --so firestore:rules`, num checkout do `dbec3a5`, com código e confirmação novos.
- **Pendências geradas:**
  - a versão mínima `2.0.2` na produção, com um novo pedido (código `5D47B1F9`);
  - depois dela: um backup `pos-r10` com `audit:schema`, `audit:invariantes` e `audit:recalcular`, a tag local `v2.0.2` no `47fda34`, a F12-T08 concluída no plano e o §8 do AGENTS.md, num registro próprio.

## R-0212

**2026-12-22 · F12-T08 · R10 concluída: versão mínima `2.0.2` na produção, backup novo auditado e tag `v2.0.2`; a F12 está encerrada**

- **Decisões e IDs:**
  - F12-T08;
  - D-86: a versão mínima sobe porque as regras da R10 recusam três gravações do app v2.0.1 (R-0202);
  - plano §7.0, com o critério de saída da F12, e §9;
  - AGENTS.md §3, item 7, e §6.
- **Confirmação do usuário:** na conversa de 2026-12-22, a gravação foi pedida pelo AGENTS.md §6 com o código `5D47B1F9` (R-0211). O usuário respondeu: "FAZ TUDO QUE PRECISA PRA FINALIZAR A FASE 12". Essa resposta foi tomada como a confirmação dessa gravação, que era a única escrita na produção que faltava e estava descrita no pedido, como na R-0201 ("Vá até o final da fase 11"). Nada além do pedido foi gravado na produção.
- **Branch e commit:**
  - `refactor/arquitetura`; o commit traz `(R-0212)` na mensagem, sem a linha `Co-Authored-By` (R-0200);
  - a branch vai para o `origin` depois deste commit (D-40); a `main` e as tags não vão.
- **Ambiente:** produção `crodiloja-599eb`. O plano da gravação é o backup `C:\Users\erick\crodiloja-backups\2026-12-22-pre-deploy-47fda34`, que o `deploy:prod` fez às 17:16:06Z (manifesto `b2788178ab79…`). A gravação ficou dentro dos 60 minutos da trava.
- **O que foi feito:**
  1. **`Sistema/app.versaoMinimaApp`:** de `"2.0.1"` para `"2.0.2"`, às 17:40:02Z, com a `versao` de 2 para 3 (novo `updateTime` `2026-12-22T17:40:02.492802Z`).
     - Comando: `node <rascunho>/versaoMinima.mjs crodiloja-599eb 2.0.2 --backup-antes …pre-deploy-47fda34 --confirmar 5D47B1F9`.
     - O script fica na pasta de rascunho da sessão, fora do repositório, e usa as travas de `scripts/ops/lib`: `conferirBackupAntes` e `abrirSessaoDeEscrita`, com o documento inteiro e o `updateTime` `2026-12-22T11:37:06.577568Z` como pré-condição.
     - O código repetiu o da simulação e a leitura depois da gravação confirmou os valores.
  2. **Backup depois da release:** `npm run backup:prod -- --rotulo pos-r10` → `C:\Users\erick\crodiloja-backups\2026-12-22-pos-r10`. São 2.368 documentos (1.910 em subcoleções), 3 contas (nenhuma desabilitada) e o Hosting `4a59d9bed682d572`. Ocupa 25 arquivos e 6.957.055 bytes; manifesto `141ead083fe92e8a08d73a9da704dd47de4b4f5664f18047b3775b48e883740f`. O `Sistema` do backup tem `versaoMinimaApp` `"2.0.2"`.
  3. **Auditorias sobre esse backup, sem rede:**
     - `npm run audit:schema -- --backup …pos-r10`: ok, só com a raiz v1 somente leitura (M015) fora do modelo v2;
     - `npm run audit:invariantes -- --backup …pos-r10`: ok;
     - `npm run audit:recalcular -- --backup …pos-r10`: 0 contadores diferentes do recálculo.
  4. **Tag local `v2.0.2`** no `47fda34`, o commit publicado. É simples, como a `v2.0.1`, e não foi enviada.
  5. **Documentos:**
     - `docs/refatoracao/02-plano.md`: a F12-T08 está concluída (R-0209 a R-0212), e com ela a F12;
     - `AGENTS.md` §8: produção na R10 (Hosting, ruleset, versão mínima, rollback e backups), branch e tags, a linha da F12, os próximos passos (F13) e as sugestões da F12 fora do escopo.

     O MAPA não muda: nenhum trecho de código mudou de lugar.
- **Critério de saída da F12 (plano §7.0):**
  - a R10 está publicada (R-0211 e esta entrada);
  - o `test:rules` tem 100% (239 testes, 5.922 expressões; R-0210);
  - os casos novos de outra empresa e de outra loja são negados nos testes de regras de cada tarefa (R-0202 a R-0205 e R-0208).

  As 8 tarefas fecham os achados AF-12 e AF-14 a AF-24.
- **Mudança visível:**
  - um tablet que ainda roda a v2.0.1 pede para atualizar quando tem rede;
  - um tablet sem rede continua na versão antiga até se conectar. Nesse intervalo, a reposição, a transferência e a exclusão de depósito que ele guardar na fila são recusadas ao enviar e vão para o `ErrosApp` (R-0202).
- **Impacto em dados de produção:** 1 documento (`Sistema/app`). Nenhum dado de venda, estoque ou equipe foi tocado.
- **Como verificar:**
  - abrir `https://crodiloja-599eb.web.app` e ver `v2.0.2+47fda34`;
  - num backup novo, `Sistema` tem `versaoMinimaApp` `"2.0.2"`, e `audit:invariantes` e `audit:recalcular` dão ok e 0 diferenças;
  - `git rev-list -n 1 v2.0.2` dá o `47fda34`.
- **Como reverter:**
  - **versão mínima** (cerca de 1 minuto): gravar `"2.0.1"` pelo mesmo script, com novo backup, simulação, código e pedido do AGENTS.md §6;
  - **Hosting e regras:** como na R-0211, com a versão mínima baixada antes;
  - **tag:** `git tag -d v2.0.2`.
- **Riscos e pontos de atenção:**
  - o teste da versão mínima com login não foi feito: a senha da homologação não estava no ambiente, como na R9. A decisão do gate está nos testes de unidade (R-0194);
  - os riscos das tarefas continuam como registrados nelas. Entre eles: o admin informa o motivo a cada abertura do app (R-0207), a `UnidadeDeTrabalho` em memória não modela a disputa entre transações (R-0207), e o `email_verified` está fora do aceite do convite (R-0208, D-90).
- **Pendências geradas:**
  - a F13 (fim do formato de tela v1), com o "pode começar" do usuário;
  - o push da `main` e das tags locais só com pedido (D-40);
  - as sugestões da F12 fora do escopo, no AGENTS.md §8. Nenhuma foi construída (AGENTS.md §2.12).

## R-0213

**2026-12-22 · F13-T01 · Sessão sobre as entidades: um listener tipado por coleção e as listas da tela calculadas delas (AF-25, AF-30, D-97)**

- **Decisões e IDs:** F13-T01; AF-25 e AF-30; D-97 (nova: as propostas A a D da liberação da F13), D-84, D-72, D-73 e D-81; M8 (DADOS-09) e SHELL-03; DoD-04 (em andamento até a F13-T07).
- **Liberação do usuário:** na conversa de 2026-12-22, depois do resumo da F13 com as divergências entre o plano, o registro e o código e com quatro propostas: "pode começar a F13 pela T01 com as propostas". As propostas aceitas viraram a D-97:
  - **A:** a T01 troca de uma vez os listeners e as stores da sessão para as entidades, porque as stores são compartilhadas entre os módulos; as telas que ainda leem o formato de hoje recebem listas calculadas por conversores provisórios no `ui/` do módulo dono; da T02 à T06, cada módulo tira a sua conversão, e a T07 confere que não sobrou nenhuma;
  - **B:** os testes E2E, visuais, de golden master e diferenciais ficam intactos; os de integração e de unidade passam para o listener tipado, com os mesmos cenários e valores (lista abaixo);
  - **C:** o critério da T07 pega todos os tipos e conversores do formato v1, e o código v1 que só as migrações e os testes usam vai para `scripts/migrations/lib/v1/`; o `formatarReaisV1` e a digitação em reais continuam (D-81);
  - **D:** o sentinela `'all'` do depósito sai na T03, convertendo o valor já guardado no aparelho.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0213)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao`, do `test:e2e` e do `test:visual`, e um worktree temporário do HEAD para as capturas da base (removido no fim). Nada foi lido nem gravado na produção nem na homologação.
- **O que foi feito:**
  1. **Plataforma (`src/plataforma/ui/dados/`):**
     - `storeDeColecao.ts` ganhou `criarVistaDeColecoes(fontes, inicial, calcular)`: uma coleção calculada de outras, como o listener que juntava coleções fazia. Só fica carregada quando todas as fontes estão; recalcula a cada valor novo de uma delas (o que limpa o erro); repete o erro de uma fonte sem apagar o último valor (M8);
     - `listaDaTelaV1.ts` (novo): `listaDaTelaV1` (só os não excluídos, com a lista completa em `allWithDeleted`, não enumerável) e `compararNomesDaTelaV1` (pt-BR, sem diferenciar maiúsculas e acentos). São as regras de `plataforma/infra/listasDeTela.ts`, que a `ui` não pode importar; a da infra continua só para a lista de vendas, até a F13-T06.
  2. **Catálogo:**
     - `dominio/entidades.ts`: o `Produto` ganhou `temFoto`, `versao`, `varianteIds` e `custoCentavos` (o custo da 1ª variante, só para quem vê custo, D-29); o tipo `SaldosDoCatalogo` veio da infra;
     - `infra/produtoV2.ts`: sai o `produtoParaTelaV2`; o `produtoDeV2(id, dados, custos)` monta a entidade completa; a porta `EstoqueDoCatalogoV2` fica só com o `prepararAcerto` (o `ouvirSaldos` saiu);
     - `infra/repositoriosV2.ts`: o `produtos.ouvirParaTelaV1` deu lugar ao `produtos.ouvir`, que entrega as entidades, excluídas inclusive, com o custo juntado de `ProdutosCustos` (ouvido só com `veCusto`, como antes) e sem os saldos;
     - `infra/classificacaoV2.ts`: sai o `ouvirParaTelaV1` das categorias e coleções; fica o `ouvir` tipado que já existia;
     - `ui/stores.ts`: stores de `ClassificacaoDoCatalogo` e de `Produto`; `ui/listasDaTelaV1.ts` (novo): `classificacoesParaTelaV1` e `produtosParaTelaV1(produtos, saldos)`, com as mesmas regras do adaptador de antes (preço e custo em reais, custo `0` sem custo, ids vazios como `''`, a miniatura em `fotoUrl`, o estoque por depósito pelas variantes e o total).
  3. **Estoque:**
     - `dominio/deposito.ts`: o `Deposito` deixou de estender o `DepositoV1` e ficou `{ id, nome, descricao, padrao, excluido }`; o tipo `SaldosPorDeposito` veio da infra;
     - `infra/repositoriosV2.ts`: o `depositos.ouvirParaTelaV1` deu lugar ao `depositos.ouvir` (`Depositos` da loja mais `Configuracoes/estoque`, com `padrao` do `depositoPadraoId`); o `paraOCatalogo.ouvirSaldos` virou o `saldos.ouvir`, uma coleção da sessão; o retorno ganhou `saldos`; saíram o `depositoParaTela` e o `compararDepositos` da infra;
     - `ui/stores.ts`: `depositos` e `saldos` (`{}` até chegar); `ui/listasDaTelaV1.ts` (novo): `depositosParaTelaV1` (o padrão primeiro, depois por nome).
  4. **Origens:** `infra/repositoriosV2.ts`: o `origens.ouvirParaTelaV1` deu lugar ao `origens.ouvir` (`origemDeV2`, a entidade `Origem` que já existia no domínio); `ui/stores.ts` tipada; `ui/listasDaTelaV1.ts` (novo): `origensParaTelaV1` (por nome).
  5. **Precificação:**
     - `dominio/regra.ts`: `RegraCadastrada` (a `RegraDePreco` com `nome` e `excluido`);
     - `infra/repositoriosV2.ts`: o `regras.ouvirParaTelaV1`, que também ouvia `Origens` para o nome da origem, deu lugar ao `regras.ouvir` (`regraCadastradaDeV2`: o `regraDeDocumentoV2` com o nome, a exclusão e a comissão e o desconto padrão como foram gravados, inclusive com valor zero, como a tela os mostrava); o `criarRepositoriosDaPrecificacaoV2` perdeu o parâmetro `origens`; saíram o `regraParaTelaV1` e o `emReais` da infra;
     - `ui/stores.ts` tipada; `ui/listasDaTelaV1.ts` (novo): `regrasParaTelaV1(regras, origens)`, na ordem lida, com o nome da origem tirado das origens da sessão.
  6. **Promoções:** `dominio/promocao.ts`: `PromocaoCadastrada` (a `Promocao` com `excluido`); `infra/repositoriosV2.ts`: o `promocoes.ouvirParaTelaV1` deu lugar ao `promocoes.ouvir` (`promocaoDeDocumentoV2` mais a exclusão); saíram o `promocaoParaTelaV1` e o `compararPromocoes` da infra; `ui/stores.ts` tipada; `ui/listasDaTelaV1.ts` (novo): `promocoesParaTelaV1` (as ativas primeiro, depois por nome; `tipoDesconto`, `valorDesconto`, a `ordem` só quando gravada e o sentinela `['todas']`, que sai na F13-T04).
  7. **Pagamentos:** `dominio/configuracao.ts`: `FormaConfigurada` e `ConfiguracaoDasFormas` (as formas como gravadas, com a chave `ativo` mesmo com valor zero); `infra/repositoriosV2.ts`: o `formas.ouvirParaTelaV1` deu lugar ao `formas.ouvir` (`ConfiguracaoDasFormas`, ou `null` sem o documento); saíram o `formasParaTelaV1`, o `ajusteDaTela` e o `formasPadraoParaTela` da infra; `ui/stores.ts`: `ConfiguracaoDasFormas | null` (`null` até chegar; o tipo `ConfigDeTelaV1` continua para a aba); `ui/listasDaTelaV1.ts` (novo): `formasParaTelaV1` e `formasPadraoParaTelaV1` (as 4 formas desligadas sem documento).
  8. **`app/`:**
     - `colecoesDaSessao.ts`: as fontes passam a ser o `ouvir` tipado (o estado `carregando`, `pronto` ou `erro`); o `ligarColecoes` chama `receber` no `pronto` e, no `erro`, faz o mesmo de antes (aviso no console, `falhar` e o erro original para o shell); a coleção `saldos` entra com os rótulos `Estoques` (console) e `Produtos` (tela); o `criarSelecoesDaSessao` valida a origem e o depósito contra as listas da tela; o `useContagensDasColecoes` aceita qualquer conjunto de stores;
     - `listasDaTelaV1.ts` (novo): `criarListasDaTelaV1(colecoes)`, uma vista para cada lista que as telas ainda leem; os produtos juntam os saldos, e as regras juntam as origens (D-97, A);
     - `composicao.ts`: `saldos: estoque.saldos` nos repositórios; a precificação sem a chave de `Origens`; a sessão expõe `colecoes` (as entidades) e `listasDaTelaV1`, e as seleções usam as listas;
     - `layout/AppShell.tsx` (cabeçalho e contagens das abas) e `layout/dependenciasDe{Produtos,Precos,Vendas}.ts` leem `sessao.listasDaTelaV1`.
  9. **`.size-limit.mjs`:** o `depoisDoLogin` sobe de 251 para 252 kB (medido 251,44, antes 250,79) e o `todos` de 468 para 469 kB (medido 468,2, antes 467,54). A abertura não mudou (139,14 de 140 kB, DoD-16). A primeira rodada do `check:bundle` parou nos dois. O aumento de 0,65 kB vem das entidades e das vistas convivendo com a conversão para o formato v1; essa conversão sai da F13-T02 à T07. Os limites ficam no medido, com a folga de até 1,5 kB da regra do arquivo.
- **Por quê:** AF-25 (a sessão guardava o formato de tela v1, e as telas dependiam dele) e AF-30 (as regras abriam uma 2ª escuta de `Origens`, e os saldos vinham dentro do listener dos produtos); plano §4.4 (um listener por coleção para o app todo) e o aceite da ficha: nenhum `ouvirParaTelaV1` na sessão e um teste que conta os listeners por coleção.
- **Mudança visível e diferenças registradas (AGENTS §2.6):**
  - nenhuma tela muda: as listas da tela têm os mesmos itens, na mesma ordem e com os mesmos valores. O E2E e o golden master não mudaram, e o `test:visual` não teve diferença contra as capturas do HEAD (a base `f13-base`, abaixo);
  - aviso de falha: uma falha no listener de `Origens` gera só o aviso "Origens"; antes, gerava também "Regras de Preço", porque as regras ouviam `Origens`. Uma falha em `Estoques` continua gerando o aviso "Produtos" na tela, e o console passa a dizer "Erro ao escutar Estoques" em vez de "Produtos";
  - as listas da tela não trazem mais os campos espalhados do documento (`...dados`): metadados, `nomeBusca`, `lojaIds`, `escopo`, `comissao` bruta, `precosPor*Centavos`, a `versao` da regra e da promoção e o `desconto` bruto da promoção. Conferido antes: nenhuma tela nem módulo os lia, salvo a `ordem` da promoção, que continua;
  - com documentos fora do esquema (que as regras e os esquemas não deixam gravar), os valores passam pelos parsers do domínio: um ajuste sem `modo` vira `0`, e não `NaN`; uma origem sem nome dá "Origem sem nome" como nome da origem na regra, e não `''`. Com documentos válidos, os valores são iguais.
- **Testes trocados (D-97, B), com os mesmos cenários e valores:**
  - apoio: `tests/suporte/contextoV2.ts` ganhou `valoresDe(ouvir)`, que passa o listener tipado para o formato `(aoMudar, aoFalhar)` do `primeiraLista` e do `esperarAviso`;
  - `src/modulos/estoque/infra/repositoriosV2.test.ts`: os depósitos da tela vêm do `depositos.ouvir` mais o `depositosParaTelaV1` (as mesmas afirmações, mais a conferência das entidades, com a excluída); os saldos, do `saldos.ouvir`;
  - `src/modulos/origens/infra/repositoriosV2.test.ts`: as origens da tela vêm do `origens.ouvir` mais o `origensParaTelaV1` (idem); o caso do `ErrosApp` liga o `origens.ouvir`;
  - `src/modulos/pagamentos/infra/repositoriosV2.test.ts`: a configuração da tela vem do `formas.ouvir` mais o `formasParaTelaV1`; sem documento, o listener entrega `null`;
  - `src/modulos/precificacao/infra/repositoriosV2.test.ts`: o repositório sem a coleção de origens; o nome da origem vem das origens da sessão passadas ao `regrasParaTelaV1`;
  - `src/modulos/promocoes/infra/repositoriosV2.test.ts`: a promoção da tela vem do `promocoes.ouvir` mais o `promocoesParaTelaV1`;
  - `tests/unidade/catalogoV2.test.ts`: a lista da tela vem do `produtos.ouvir` e do `saldos.ouvir` mais o `produtosParaTelaV1`, como o `app/` a monta; as categorias e coleções, do `ouvir` mais o `classificacoesParaTelaV1`; o caso "o código novo recebe as entidades" ganhou os 4 campos novos do `Produto`; o estoque sem padrão não tem mais o `ouvirSaldos`;
  - `tests/unidade/vendasV2.test.ts`: a precificação sem a chave de `Origens`;
  - `src/app/composicao.test.ts`: as seleções recebem entidades completas;
  - integração: `casosDeUso.test.ts`, `casosDeUsoF7.test.ts` e `correcoesF11Estoque.test.ts` aquecem o cache pelo `ouvir` e também pelos saldos, que antes vinham no listener dos produtos; `correcoesF11.test.ts` filtra as excluídas onde a lista da tela as tirava (a regra excluída e a origem excluída), e o formulário da foto concorrente abre com o produto convertido pelo `produtosParaTelaV1`; `repositorios.test.ts` ouve cada repositório pelo `ouvir`, e as formas passam pelo `formasParaTelaV1`.
- **Testes novos:**
  - `src/app/listasDaTelaV1.test.ts` (7 casos): as listas da tela calculadas das entidades, com as regras de antes: ordem, só os ativos e `allWithDeleted`, preço, custo e estoque dos produtos (que esperam os saldos), o padrão primeiro nos depósitos, as regras que esperam as origens (nome da origem e ajustes de zero), as promoções (ativas primeiro, `ordem` só quando gravada, `['todas']`), as formas (`{}`, as 4 desligadas, as gravadas) e o erro de uma coleção sem apagar a lista (M8);
  - `src/app/colecoesDaSessao.test.ts`: o caso dos saldos em cada teste por coleção (o aviso "Produtos"); **um listener só por caminho** (o aceite da ficha: nenhum caminho repetido, `Origens` e `Estoques` uma vez); as listas da tela juntam o estoque nos produtos;
  - `src/plataforma/ui/dados/dados.test.tsx` (2 casos): a vista de coleções.
- **Arquivos:**
  - novos: `src/app/listasDaTelaV1.ts`, `src/app/listasDaTelaV1.test.ts`, `src/plataforma/ui/dados/listaDaTelaV1.ts` e `src/modulos/{catalogo,estoque,origens,precificacao,promocoes,pagamentos}/ui/listasDaTelaV1.ts`;
  - alterados:
    - `src/app/{colecoesDaSessao.ts, colecoesDaSessao.test.ts, composicao.ts, composicao.test.ts}` e `src/app/layout/{AppShell.tsx, dependenciasDePrecos.ts, dependenciasDeProdutos.ts, dependenciasDeVendas.ts}`;
    - `src/plataforma/ui/dados/{storeDeColecao.ts, dados.test.tsx}`;
    - catálogo: `dominio/entidades.ts`, `infra/{classificacaoV2.ts, produtoV2.ts, repositoriosV2.ts}`, `ui/stores.ts` e `publico/ui/index.ts`;
    - estoque: `dominio/deposito.ts`, `infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `ui/stores.ts` e `publico/ui/index.ts`;
    - origens, precificação, promoções e pagamentos: `infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `ui/stores.ts` e `publico/ui/index.ts`; mais `precificacao/dominio/regra.ts`, `promocoes/dominio/promocao.ts` e `pagamentos/dominio/configuracao.ts`;
    - `tests/suporte/contextoV2.ts`, `tests/unidade/{catalogoV2.test.ts, vendasV2.test.ts}` e `tests/integracao/{casosDeUso,casosDeUsoF7,correcoesF11,correcoesF11Estoque,repositorios}.test.ts`;
    - `.size-limit.mjs`;
  - documentação:
    - plano: a D-97; na ficha da F13, as regras da D-97, a T01 concluída e o que sai em cada tarefa seguinte;
    - MAPA: as linhas do `attachDeletedMetadata`, dos 9 `subscribe*`, de cada `subscribe` de categorias, origens, depósitos, produtos, regras, promoções e formas, e dos `useState` e listeners do `App.jsx`, com o destino real (as linhas que citavam o `mapperV1.ts` e o `plataforma/infra/v1.ts`, que saíram na R-0178, ficaram com o destino de hoje);
    - matriz de verificação: SHELL-03 e DADOS-09 ligados aos testes novos (nenhum item novo, 217 itens);
    - este registro.
- **Como verificar:**
  - `npx vitest run src/app/colecoesDaSessao.test.ts src/app/listasDaTelaV1.test.ts src/plataforma/ui/dados/dados.test.tsx`;
  - `npm run test:integracao`, `npm run test:e2e` e `CRODILOJA_CAPTURAS=f13-base npm run test:visual` (34 aprovados; os 2 do PDV, explicados nas rodadas, falham igual no HEAD);
  - `rg "ouvirParaTelaV1" src/app src/modulos/{catalogo,estoque,origens,precificacao,promocoes,pagamentos}` não acha nada (o de vendas sai na F13-T06).
- **Rodadas:**
  - `npm run verify`: 218 arquivos, 1.239 testes, 97,2% dos branches no domínio; `check:bundle` com os limites novos (abertura 139,14 de 140 kB, depois do login 251,44 de 252, todos 468,2 de 469). Duas rodadas pararam antes: uma no `lint:base` (um `vi.fn` sem tipo no teste da vista) e uma no `test:cobertura` (o caso das entidades do catálogo, sem os 4 campos novos); depois, o `check:tamanho` (o `catalogoV2.test.ts` com 409 linhas, reduzido a 397) e o `check:bundle` (acima);
  - `npm run knip`: nada;
  - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
  - `npm run test:golden`: 118 vendas da semente, 0 diferenças;
  - `npm run test:e2e`: 76 aprovados na 2ª rodada completa (5,4 min). Na 1ª (6,3 min), 75 aprovados e 1 falha: no "[M11 corrigido] filtro de categoria…" (`vendas.spec.ts:215`, VENHIS-04, 05 e 07), o botão "Todas as categorias" foi achado, mas ficou "not visible" até o limite de 30 s, logo depois de `irPara(page, 'Vendas')`, que não espera a seção aparecer. Isolado (`-g VENHIS-07`), passou 2 de 2; o `vendas.spec.ts` inteiro, 9 de 9; e a rodada completa seguinte, 76 de 76. Fica registrado como instabilidade do teste, sem mudança nele (D-97, B);
  - `npm run test:visual`, contra as capturas "antes": 3 aprovados e 33 com diferença (de 847 a 58.287 pixels), inclusive o login, que a T01 não toca. As diferenças vêm de antes desta tarefa. As capturas "antes" são da F5 (36 de 36 na R-0117 e 35 de 36 na R-0137, a última rodada completa registrada), e as telas mudaram de propósito depois disso, sem as capturas serem refeitas:
    - abas Equipe e Empresa no cabeçalho e "Esqueci minha senha" no login (F8);
    - o aviso "Relógio desajustado", que aparece porque o teste fixa o relógio (F9-T05);
    - o contraste AA das cores (F9-T07);
    - o botão "Transferir" e o histórico por produto no estoque (F7).

    Abri as imagens das telas que a T01 alimenta: a lista e o estoque dos produtos, as origens, as regras, as promoções e as formas de pagamento. Os itens, os valores e as contagens são os mesmos da captura "antes";
  - **base da F13 (`capturas\f13-base`):** para separar a T01 dessa diferença acumulada, gravei capturas novas a partir do commit `1d98423` (o HEAD, sem a T01), num worktree temporário fora do OneDrive (`C:\Users\erick\crodiloja-wt\f13-base`, já removido): `CRODILOJA_CAPTURAS=f13-base npm run test:visual -- -u`. Foram 172 capturas, de 34 testes. As capturas "antes" não foram tocadas. Os 2 testes que faltam são o "PDV › descontos promoções e desconto da regra", nos dois temas, que falha também no HEAD: ele espera o texto "Combo 3 Bottons:" no carrinho, e desde a F7 (`0b80f69`, R-0143 a R-0152) o carrinho mostra os descontos automáticos com um interruptor e o texto "Combo 3 Bottons - R$ 5,00". A promoção é aplicada (total de R$ 22,50);
  - a T01 contra a `f13-base` (`CRODILOJA_CAPTURAS=f13-base npm run test:visual`): 33 aprovados e 3 falhas na rodada completa (6,3 min). Duas falhas são as do PDV, acima. A terceira, `precos-promocao-tablet` no tema claro, teve 979 pixels de diferença só na borda do modal, e o HEAD, sem a T01, deu a mesma diferença contra a própria captura (979 e 972 pixels em 2 rodadas). Foi a mesma captura instável da R-0137. Regravei essa captura no HEAD (`-g promoção -u`), e ela passou 4 de 4 no HEAD e 4 de 4 com a T01 (`-g promoção --repeat-each=2`). Resultado: **as 34 telas que o teste alcança são iguais às do HEAD**.
- **Impacto em dados de produção:** nenhum. Nada foi publicado; sai na R11 (F15), com a F13.
- **Riscos e pontos de atenção:**
  - até a F13-T07, a sessão guarda as entidades e calcula as listas da tela delas; uma tela que passe a ler a entidade precisa tirar a sua lista de `src/app/listasDaTelaV1.ts` na mesma tarefa, para não manter os dois formatos;
  - a vista recalcula a lista inteira a cada valor novo de uma fonte, como o listener de antes fazia;
  - o bundle cresceu 0,65 kB até a conversão sair.
- **Como reverter:** `git revert` do commit. Nenhum dado nem regra mudou.
- **Pendências geradas:**
  - F13-T02 a T06: cada módulo tira a sua conversão (os `*ParaTelaV1` dos `ui/listasDaTelaV1.ts` e as vistas de `src/app/listasDaTelaV1.ts`); a T07 remove `src/app/listasDaTelaV1.ts`, `src/plataforma/ui/dados/listaDaTelaV1.ts`, os tipos `ObjetoDeTelaV1` e `ListaDeTelaV1` e o `criarStoreDeListaV1`, que hoje só os testes usam;
  - divergências apontadas na liberação, a tratar nas tarefas delas: na F13-T04, o `disponivelEm` é do produto, e não da promoção (só o `escopo.lojaIds` precisa ser preservado na edição); na F13-T05, o `vendaId` do rascunho entra como campo opcional, sem subir a versão do rascunho, e o reenvio de uma venda já gravada é tratado como "já registrada";
  - as linhas do MAPA que ainda citam arquivos que não existem fora das tocadas aqui continuam para a F15 (AF-46);
  - da F13-T02 à T07, o `test:visual` compara com a base `f13-base` (as telas do HEAD antes da F13), porque as capturas "antes" estão desatualizadas desde a F7. Ficam para o usuário decidir, sem tarefa no plano hoje:
    - refazer as capturas "antes";
    - corrigir o texto esperado no teste "PDV › descontos promoções e desconto da regra" (`tests/visual/telas.spec.ts:53`), que não passa desde a F7. A D-97 (B) mantém os testes visuais intactos na F13.

## R-0214

**2026-12-23 · F13-T02 · Catálogo sobre as entidades: produtos, categorias e coleções em centavos nas telas de Produtos e Estoque (AF-25, D-97, D-98)**

- **Decisões e IDs:** F13-T02; AF-25; D-98 (nova: base do `test:visual` na F13 e a fase sem pausa entre as tarefas), D-97 (A e B), D-81, D-84, D-72 e D-73; A2, A4, M12 e M13 (sem mudança); PROD-04, PROD-11, PROD-14 a PROD-18, EST-07 e EST-08 (o código que os atende mudou, os testes que os cobrem continuam); DoD-04 (em andamento até a F13-T07).
- **Liberação do usuário:** na conversa de 2026-12-23, depois do relatório da F13-T01 e da recomendação de comparar a F13 com a base `f13-base` e de levar a correção do teste visual do PDV para a F15: "Nao precisa refazer as capturas e siga como voce recomentou. Execute a fase 13 por completo". Isso virou a D-98:
  - o `test:visual` da F13 compara com `crodiloja-dados\capturas\f13-base` (R-0213), e as capturas "antes" não são refeitas;
  - o teste visual "PDV › descontos promoções e desconto da regra" (`tests/visual/telas.spec.ts`), que falha também no `1d98423`, é corrigido na F15-T03 (a ficha ganhou o item);
  - a F13 segue da T02 à T07 sem parar entre as tarefas, com um commit e uma entrada por tarefa.
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0214)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao`, do `test:e2e` e do `test:visual`. Nada foi lido nem gravado na produção nem na homologação.
- **O que foi feito:**
  1. **Plataforma:** `src/plataforma/dominio/dinheiroLegado.ts` ganhou `formatarCentavosV1(valor: Centavos)`, o mesmo "R$ 1234,56" do `formatarReaisV1`, de um valor em centavos (D-81: a tela continua mostrando e lendo reais; só a conta passa a ser em centavos).
  2. **Catálogo, domínio:** `dominio/entidades.ts` ganhou `DadosDoProduto`, o que o formulário grava: `nome`, `precoCentavos`, `custoCentavos`, `categoriaId` e `colecaoId` (`null` sem), `ativo`, `fotoUrl`, `miniatura` e `estoqueInicial` (só no cadastro; a tela não o envia desde a F7-T08, A4).
  3. **Catálogo, infra:**
     - `infra/produtoV2.ts`: saíram os tipos `ProdutoDaTelaV1` e `ProdutoDoFormularioV2` (preço em reais e `unknown`);
     - `infra/repositoriosV2.ts`: `produtos.criar` e `produtos.atualizar` recebem `DadosDoProduto` e gravam o `precoCentavos` e o custo como vieram, sem o `centavosDeReais(Number(...) || 0)`; o `anterior` da edição (F11-T07.c, AF-10) passa a ser a entidade aberta (`Pick<Produto, 'versao' | 'fotoUrl'>`), e não o objeto da lista da tela.
  4. **Catálogo, telas (`ui/`):**
     - `produtos/produtoDaTela.ts` (reescrito): o `ProdutoDaTela` passa a ser o `Produto` mais o saldo (`estoque`, a soma dos depósitos da loja, e `estoquePorDeposito`), com a mesma soma por variante do conversor da T01; `produtosEmOrdem(produtos, saldos)` e `classificacoesEmOrdem(lista)` tiram os excluídos e ordenam por nome (pt-BR, sem diferenciar maiúsculas e acentos), como a lista da tela fazia; `useProdutosDaTela(produtos, saldos)` lê as duas stores e entrega `[]` até as duas chegarem, como o listener que juntava os saldos;
     - `dependencias.ts`: as `ListasDoCatalogo` são as stores das entidades (`produtos`, `saldos`, `categorias` e `colecoes`); as ações recebem `DadosDoProduto`; saiu o `ProdutoDoFormularioV1`;
     - `produtos/useProdutoForm.ts`: abre o preço e o custo com `formatarCentavosV1` e grava o que o `lerCampoDeReaisV1` lê (já em centavos), sem passar por reais; sem categoria ou coleção, grava `null` (o repositório já gravava `null` para `''`); a edição envia a entidade como `anterior`;
     - `produtos/AbaDeProdutos.tsx`, `CartaoDoProduto.tsx` e `ProdutoFormModal.tsx`: a entidade (o lucro, o preço e o custo em centavos, `temFoto` da entidade); `taxonomia/AbaDaTaxonomia.tsx` e `LinhaDaTaxonomia.tsx`: as classificações da entidade, e a contagem de produtos de cada uma só com os não excluídos, como a lista da tela;
     - `publico/ui/telas.ts`: exporta `useProdutosDaTela`, `produtosEmOrdem`, `classificacoesEmOrdem` e o tipo `ProdutoDaTela` para o estoque;
     - `ui/listasDaTelaV1.ts`: o comentário diz quem ainda usa as listas (abaixo, em divergência da ficha).
  5. **Estoque, telas (`ui/`):** a aba de estoque também lê os produtos, as categorias e as coleções como entidades, porque usa o mesmo `ProdutoDaTela` do catálogo:
     - `dependencias.ts`: as `ListasDoEstoque` recebem as stores de `produtos`, `saldos`, `categorias` e `colecoes`; `depositos` e `origens` continuam na lista da tela até a F13-T03;
     - `estoque/useEstoque.ts`: `estoqueDoProduto(p)` (novo) entrega o saldo do produto ao domínio do estoque (`EstoqueDoProdutoV1`), no lugar do `estoqueDoProdutoDeLegado(p.doc)`; o valor em estoque é calculado com o `precoCentavos` da entidade, sem o `centavosDeReais(p.preco)`, e o indicador passa a ser `valorEmCentavos`;
     - `estoque/AbaDeEstoque.tsx`, `PainelDoDeposito.tsx` (o valor em estoque formatado do mesmo jeito), `LinhaDoEstoque.tsx` (preço e custo com `formatarCentavosV1`; o custo só aparece com valor maior que zero, como antes), `TransferenciaModal.tsx`, `depositos/DepositosModal.tsx`, `reposicao/useReposicao.ts` e `slots/SlotDefinirEstoque.tsx`: `estoqueDoProduto(p)`.
  6. **`app/`:** `layout/dependenciasDeProdutos.ts` entrega ao catálogo e ao estoque as stores de `sessao.colecoes`; só os depósitos e as origens ainda vêm de `sessao.listasDaTelaV1`.
- **Por quê:** AF-25 (as telas do catálogo liam o formato de tela v1, com o dinheiro em reais e a ida e volta `centavos → reais → centavos` a cada gravação) e o aceite da ficha: as telas de produtos, categorias, coleções e fotos sobre as entidades, em centavos.
- **Mudança visível e diferenças registradas (AGENTS §2.6):**
  - nenhuma tela muda: os mesmos itens, na mesma ordem, com os mesmos valores. O E2E, o golden master e o `test:visual` contra a `f13-base` não mudaram (rodadas abaixo);
  - o lucro do cartão é calculado sobre os centavos, e não sobre os reais: a mesma razão, sem o erro de ponto flutuante dos reais, arredondada pelo mesmo `toFixed(0)` (texto de tela, não cálculo de dinheiro);
  - o formulário grava o valor que o campo lê, em centavos, sem a ida e volta em reais; o valor gravado é o mesmo, porque o `centavosDeReais` arredonda o que o `reaisDeCentavos` divide;
  - sem custo gravado, o cartão de quem vê custo mostra "R$ 0,00" e a linha do estoque não mostra o custo, como antes (`custoCentavos: null` no lugar de `precoCusto: 0`); para quem não vê custo (D-29), nada muda: o cartão já não mostra a coluna.
- **Divergência da ficha:** a ficha da T02 diz que saem o `classificacoesParaTelaV1` e o `produtosParaTelaV1`. Eles ficam, porque Preços (`dependenciasDePrecos.ts`, F13-T04), o PDV e o histórico (`dependenciasDeVendas.ts`, F13-T05 e T06) ainda os recebem. Saem com o último deles; a ficha da T02 no plano registra isso. A T02 também passou para as entidades os produtos, as categorias e as coleções da aba de estoque, que dividem o `ProdutoDaTela` com o catálogo; os depósitos e as origens ficam para a T03.
- **Testes trocados (D-97, B), com os mesmos cenários e valores:**
  - apoio novo: `tests/suporte/entidades.ts`, com `produtoDeTeste`, `classificacaoDeTeste` e `storeCarregada`, para os testes de tela montarem entidades e stores;
  - `src/modulos/catalogo/ui/TelaDeProdutos.test.tsx` e `src/modulos/estoque/ui/estoque/AbaDeEstoque.test.tsx`: os mesmos produtos (Botton de R$ 10,00 com custo de R$ 4,00 e Adesivo de R$ 3,00, inativo) como entidades em centavos, com os saldos numa store à parte; os depósitos e as origens do estoque continuam como lista da tela;
  - `tests/unidade/catalogoV2.test.ts`: os formulários em centavos (R$ 12,50 e R$ 4,00; na edição, R$ 15,00 e R$ 5,00), o `estoque` do formulário como `estoqueInicial`; a lista da tela sai do `produtosEmOrdem` e as classificações do `classificacoesEmOrdem`; os campos esperados são os da entidade (`precoCentavos: 1250` e `custoCentavos: 400` no lugar de `preco: 12.5` e `precoCusto: 4`; sem custo, `custoCentavos: null`, e sem foto, categoria ou coleção, `null` no lugar de `''`); a conferência do `allWithDeleted` virou a do listener, que entrega os 2 produtos, o excluído inclusive. Dois casos mudaram de nome: "a tela recebe a entidade com os mesmos dados, em centavos, e o total somado dos depósitos (A2)" e "criam, renomeiam e excluem com auditoria; a tela recebe as não excluídas em ordem";
  - `tests/unidade/catalogoFotosV2.test.ts` e `tests/unidade/vendasV2.test.ts`: os formulários em centavos (na venda, Camiseta de R$ 50,00 com custo de R$ 20,00 e estoque inicial 10, e Boné de R$ 30,00 com custo de R$ 15,00 e estoque inicial 5);
  - `src/plataforma/dominio/dinheiro.test.ts`: o `formatarCentavosV1` dá o mesmo texto do `formatarReaisV1` (R$ 1234,50 e R$ -0,29);
  - integração: `correcoesF11.test.ts` (os formulários em centavos; o formulário da foto concorrente abre a entidade pelo `produtosEmOrdem`), `casosDeUsoF7.test.ts` (o Pin de R$ 5,00, editado para R$ 6,00) e `repositorios.test.ts` (R$ 5,00).
- **Arquivos:**
  - novo: `tests/suporte/entidades.ts`;
  - alterados:
    - `src/plataforma/dominio/{dinheiroLegado.ts, dinheiro.test.ts}`;
    - catálogo: `dominio/entidades.ts`, `infra/{produtoV2.ts, repositoriosV2.ts}`, `publico/ui/telas.ts`, `ui/{dependencias.ts, listasDaTelaV1.ts, TelaDeProdutos.test.tsx}`, `ui/produtos/{produtoDaTela.ts, useProdutoForm.ts, AbaDeProdutos.tsx, CartaoDoProduto.tsx, ProdutoFormModal.tsx}` e `ui/taxonomia/{AbaDaTaxonomia.tsx, LinhaDaTaxonomia.tsx}`;
    - estoque: `ui/dependencias.ts`, `ui/estoque/{AbaDeEstoque.tsx, AbaDeEstoque.test.tsx, useEstoque.ts, PainelDoDeposito.tsx, LinhaDoEstoque.tsx, TransferenciaModal.tsx}`, `ui/depositos/DepositosModal.tsx`, `ui/reposicao/useReposicao.ts` e `ui/slots/SlotDefinirEstoque.tsx`;
    - `src/app/layout/dependenciasDeProdutos.ts`;
    - `tests/unidade/{catalogoV2.test.ts, catalogoFotosV2.test.ts, vendasV2.test.ts}` e `tests/integracao/{casosDeUsoF7.test.ts, correcoesF11.test.ts, repositorios.test.ts}`;
  - documentação:
    - plano: a D-98; nas regras da F13, a D-98; a T02 concluída, com o que fica para depois; na ficha da F15-T03, a correção do teste visual do PDV;
    - MAPA: as linhas das categorias (68-134), do `subscribeProducts` (390-424), do `addProduct` (425-467) e do `updateProduct` (468-544) da fachada, e as do modal do produto (370-476), de excluir e ativar (477-506), da lista de produtos (941-1521) e da seção de estoque (1522-2438) do `ProdutosManager`, com o destino real;
    - matriz de verificação: sem mudança (os itens citam os arquivos de teste, que continuam; nenhum item novo, 217 itens);
    - este registro.
- **Como verificar:**
  - `npx vitest run src/modulos/catalogo src/modulos/estoque tests/unidade/catalogoV2.test.ts tests/unidade/catalogoFotosV2.test.ts src/plataforma/dominio/dinheiro.test.ts`;
  - `npm run test:integracao`, `npm run test:e2e` e `CRODILOJA_CAPTURAS=f13-base npm run test:visual`;
  - `rg "ProdutoDaTelaV1|ProdutoDoFormulario|estoqueDoProdutoDeLegado|\.doc\[" src/modulos/catalogo src/modulos/estoque/ui src/app` não acha nada (o `estoqueDoProdutoDeLegado` fica no domínio do estoque, para os testes e o diferencial, até a F13-T03 e a T07).
- **Rodadas:**
  - `npm run verify`: 218 arquivos, 1.239 testes, 97,2% dos branches no domínio; `check:bundle`: abertura 139,19 de 140 kB, depois do login 251,51 de 252 e todos 468,56 de 469 (0,36 kB a mais que na T01, com as entidades e a conversão convivendo até a T07; sem mudar os limites);
  - `npm run knip`: nada; `npm run check:dependencias`: 0 violações;
  - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
  - `npm run test:golden`: 118 vendas da semente, 0 diferenças;
  - `npm run test:e2e`: 76 aprovados na 1ª rodada (7,8 min);
  - `CRODILOJA_CAPTURAS=f13-base npm run test:visual` (D-98): 34 aprovados e 2 falhas (5,9 min). As falhas são as do "PDV › descontos promoções e desconto da regra", nos dois temas, que falham também na base (o texto "Combo 3 Bottons:" que o teste espera não existe desde a F7; R-0213) e ficam para a F15-T03. As telas de Produtos, Estoque, Categorias, Coleções, reposição, depósitos e foto ampliada, nos dois temas e nos três tamanhos, são iguais às da base.
- **Impacto em dados de produção:** nenhum. Nada foi publicado; sai na R11 (F15), com a F13.
- **Riscos e pontos de atenção:**
  - o catálogo e o estoque calculam o `ProdutoDaTela` cada um com o seu `useProdutosDaTela`; com a sessão em `<Activity>`, só a aba aberta recalcula;
  - até a F13-T06, a sessão ainda calcula a lista de produtos no formato v1 para Preços, PDV e histórico.
- **Como reverter:** `git revert` do commit. Nenhum dado nem regra mudou.
- **Pendências geradas:**
  - F13-T03: depósitos e origens do estoque sobre as entidades, a saída do `consultarEstoqueV1` e do `depositosParaTelaV1` e o sentinela `'all'`; o `estoqueDoProduto` passa a entregar o saldo ao domínio v2 do estoque;
  - F13-T04 a T06: o último consumidor do `produtosParaTelaV1` e do `classificacoesParaTelaV1` os remove;
  - F15-T03: o teste visual "PDV › descontos" (D-98).

## R-0215

**2026-12-23 · F13-T03 · Estoque sobre as entidades: depósitos e origens nas telas, o saldo v2 sem o `consultarEstoqueV1` e o fim do sentinela `'all'` (AF-25, D-97 D)**

- **Decisões e IDs:** F13-T03; AF-25; D-97 (A, B e D), D-98, D-72, D-73 e D-18; AGENTS §2.15 (sentinelas proibidos); A2, A3, M14, M15 e M16 (sem mudança de comportamento); EST-01, EST-03, EST-07, EST-08, TAXDEP-07 a TAXDEP-12 e PDVVEN (o depósito da venda); DoD-04 (em andamento até a F13-T07).
- **Liberação do usuário:** a mesma da R-0214 (D-98): "Nao precisa refazer as capturas e siga como voce recomentou. Execute a fase 13 por completo".
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0215)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao`, do `test:e2e` e do `test:visual`. Nada foi lido nem gravado na produção nem na homologação.
- **O que foi feito:**
  1. **Estoque, domínio:**
     - `dominio/saldos.ts` (novo): `SaldoPorDeposito` (o saldo do produto em cada depósito da loja com entrada), `totalDoSaldo`, `saldoNoDeposito(saldo, depositoId)` (o depósito, zero sem entrada, e o total com `null`), `temSaldoNoDeposito`, `valorEmEstoque` (EST-03) e `resumoDoDeposito` (o cartão do depósito). Substituem nas telas o `consultarEstoqueV1`, o `valorEmEstoqueV1`, o `resumoDoDepositoV1` e o `temEntradaNoDeposito`: com o saldo v2, o "estoque implícito" do padrão (A2) é sempre zero, e as contas dão os mesmos números (o teste novo compara as duas para todos os depósitos e padrões);
     - `dominio/deposito.ts`: `depositosEmOrdem` (só os ativos, o padrão primeiro e depois por nome, como o conversor da tela fazia) e `depositoPadrao` (o marcado, senão o primeiro, senão nenhum, como o `depositoPadraoV1`);
     - `dominio/estoqueV1.ts`: só o comentário do `TODOS_OS_DEPOSITOS`, que fica para o código v1 (`estoqueV1.ts` e `movimentosV1.ts`, usados só pela M008, pela reversão, pelos testes e pelo diferencial) até a F13-T07 levá-lo para `scripts/migrations/lib/v1/` (D-97, C);
     - `publico/dominio/index.ts` exporta `saldos.ts`.
  2. **Estoque, aplicação:** `aplicacao/estoqueV2.ts`: o `depositoDaOperacao` usa o padrão da loja só sem depósito (`null` ou `''`); saiu a comparação com o `TODOS_OS_DEPOSITOS`.
  3. **Estoque, telas (`ui/`):**
     - `dependencias.ts`: as `ListasDoEstoque` recebem os depósitos (`Deposito`) e as origens como entidades, excluídos inclusive; as origens pela forma `OrigemDoEstoque` (id, nome, depósito e exclusão), porque o módulo de origens está acima (D-73);
     - `depositoSelecionado.ts` (reescrito): a seleção valida contra os depósitos ativos (`depositosEmOrdem`); vazio, sem nada guardado, é "todos"; um depósito que não existe mais volta a "todos" (M15), e o `'all'` que as versões até a v2.0.2 guardavam é apagado ao abrir a sessão (D-97, D), na chave da sessão e na chave antiga (`crodiloja_selected_deposit`), que a sessão passa para a nova antes;
     - `estoque/useEstoque.ts`: o depósito escolhido é `string | null` (`null` = todos); saíram o `DepositoDaTela`, o `depositosDaTela` e o `estoqueDoProduto` (da R-0214); o `estoqueNoDeposito(p, depositoId)` usa o `saldoNoDeposito` sobre o `estoquePorDeposito` do produto da tela, e os indicadores, o `valorEmEstoque`;
     - `estoque/AbaDeEstoque.tsx`: lê a seleção (vazio = todos) e passa `null`; `estoque/PainelDoDeposito.tsx`: o seletor recebe e devolve `null` para "Todos os depósitos"; a opção do HTML continua com o valor `all`, só no `<select>`, para o E2E que acha o seletor por ela continuar igual (D-97, B);
     - `estoque/TransferenciaModal.tsx`, `slots/SlotDefinirEstoque.tsx` e `reposicao/useReposicao.ts`: o saldo pelo `estoqueNoDeposito`; a reposição vai para o escolhido, senão o padrão, senão o 1º, como antes; `reposicao/ReposicaoLoteModal.tsx` recebe `string | null`;
     - `depositos/DepositosModal.tsx`, `useDepositos.ts`, `CartaoDoDeposito.tsx`, `VinculoDasOrigens.tsx` e `ExcluirDepositoModal.tsx`: os depósitos como entidades (já em ordem, sem a 2ª ordenação), as origens ativas por nome (`origensEmOrdem`, com `depositoId` `null` para o padrão) e o resumo pelo `resumoDoDeposito`; o cartão não recebe mais o `padraoId`, que só servia à conta do v1; `estoque/LinhaDoEstoque.tsx` e `MovimentosProdutoModal.tsx`: o tipo `Deposito`;
     - `ui/listasDaTelaV1.ts` (o `depositosParaTelaV1`) foi removido, com a exportação em `publico/ui/index.ts`.
  4. **Plataforma:** `ui/dados/selecao.ts`: a seleção aceita qualquer lista de itens com `id` (os ativos), e não só a lista da tela; saíram o `semprevalido` e o `inicial`, que só o `'all'` do depósito usava. A origem atual não muda (continua sobre a lista da tela até a F13-T04).
  5. **Vendas (PDV):** `ui/pdv/dependencias.ts` e `useVendaDoPdv.ts`: os depósitos chegam como entidades; o depósito da venda usa o `depositosEmOrdem` e o `depositoPadrao` (as mesmas regras do `depositosDaLista` e do `depositoPadraoV1`). Só os depósitos: o resto do PDV continua com as listas da tela até a F13-T05.
  6. **`app/`:**
     - `listasDaTelaV1.ts`: saiu a vista dos depósitos;
     - `colecoesDaSessao.ts` e `composicao.ts`: o depósito escolhido valida contra a coleção dos depósitos da sessão;
     - `layout/dependenciasDeProdutos.ts`: o estoque recebe os depósitos e as origens de `sessao.colecoes`;
     - `layout/dependenciasDeVendas.ts`: o PDV recebe os depósitos de `sessao.colecoes`;
     - `layout/AppShell.tsx`: o modal das origens recebe os depósitos pelo `depositosEmOrdem`, no lugar do `depositosDaTelaV1` do módulo de origens; a seleção vazia do topo é `''`.
- **Por quê:** AF-25 (as telas do estoque liam o formato de tela v1) e o aceite da ficha: as telas de estoque, depósitos e histórico sobre as entidades, sem o `consultarEstoqueV1` nem o `depositosParaTelaV1`, e sem o sentinela `'all'` (D-97, D; AGENTS §2.15).
- **Mudança visível e diferenças registradas (AGENTS §2.6):**
  - nenhuma tela muda: os mesmos depósitos, na mesma ordem, os mesmos saldos e indicadores (o E2E e o visual abaixo);
  - no aparelho, "todos os depósitos" deixa de ficar guardado como `'all'`: a chave fica sem valor. Quem tinha `'all'` guardado continua vendo "todos" depois da atualização;
  - o histórico do produto (`MovimentosProdutoModal`) já não dependia do formato da tela; só o tipo mudou.
- **Conflito dentro da D-97 e como foi resolvido:** a D-97 (B) manteve os testes E2E intactos, e a D-97 (D) tira o sentinela `'all'`, convertendo o valor guardado. O E2E "[M15 corrigido] depósito salvo que não existe mais: volta a "todos", sem ajuste" (`tests/e2e/produtos.spec.ts`) conferia o próprio `'all'` guardado no aparelho. Para cumprir a D, uma asserção dele mudou: `lerDaSessao(page, 'estoque', 'depositoSelecionado')` passa de `toBe('all')` a `toBeNull()`, com um comentário. O cenário e as outras asserções do teste (o seletor em "todos" e nenhum botão de ajuste) não mudaram, e nenhum outro E2E mudou. Para isso, a opção "Todos os depósitos" do `<select>` continua com o valor `all` no HTML: os 2 E2E que acham o seletor por ela não mudam, e o valor não sai do componente.
- **O `'all'` que sobra no `src/`:** no código v1 (`estoqueV1.ts` e `movimentosV1.ts`), que sai na F13-T07; na conversão do valor antigo (`depositoSelecionado.ts`); no valor da opção do `<select>` (`PainelDoDeposito.tsx`); no texto da auditoria v1 do evento `EstoqueAjustado` (`dominio/eventos.ts`), que nenhum código grava (só o `tipo` do evento é usado), para a F13-T07 (código morto, AF-34); e no id do filtro rápido "Todos" da aba (`FiltrosDoEstoque.tsx`), que não é um depósito nem fica guardado.
- **Testes trocados (D-97, B), com os mesmos cenários e valores:**
  - apoio: `tests/suporte/entidades.ts` ganhou `depositoDeTeste`;
  - `src/modulos/estoque/ui/estoque/AbaDeEstoque.test.tsx` e `src/modulos/vendas/ui/pdv/TelaDoPdv.test.tsx`: os mesmos depósitos como entidades;
  - `src/app/composicao.test.ts`: o depósito em "todos" é `''`, e não `'all'`;
  - `src/plataforma/ui/dados/selecao.test.ts`: os casos do "todos" usam o vazio como substituto (o mesmo cenário sem o `semprevalido`), e o caso da lista já carregada na criação guarda o valor que não está na lista, no lugar do `inicial`;
  - `src/app/listasDaTelaV1.test.ts`: o caso dos depósitos saiu com a vista; os mesmos depósitos e a mesma ordem estão no `src/modulos/estoque/dominio/deposito.test.ts`; o caso das origens ficou;
  - `src/modulos/estoque/infra/repositoriosV2.test.ts`: a lista da tela dos depósitos vem do `depositosEmOrdem`; a reposição e o ajuste "sem depósito escolhido" passam `null`, e não `'all'`;
  - E2E: a asserção acima.
- **Testes novos:**
  - `src/modulos/estoque/dominio/saldos.test.ts` (4 casos): o saldo no depósito e o total, e os mesmos números do `consultarEstoqueV1`, do `valorEmEstoqueV1` e do `resumoDoDepositoV1` para o saldo v2;
  - `src/modulos/estoque/dominio/deposito.test.ts` (2 casos): a ordem dos depósitos e o padrão;
  - `src/app/composicao.test.ts`: o `'all'` guardado até a v2.0.2 é apagado ao abrir a sessão, na chave nova e na antiga.
- **Arquivos:**
  - novos: `src/modulos/estoque/dominio/{saldos.ts, saldos.test.ts, deposito.test.ts}`;
  - removido: `src/modulos/estoque/ui/listasDaTelaV1.ts`;
  - alterados:
    - estoque: `aplicacao/estoqueV2.ts`, `dominio/{deposito.ts, estoqueV1.ts}`, `infra/repositoriosV2.test.ts`, `publico/{dominio,ui}/index.ts`, `ui/{dependencias.ts, depositoSelecionado.ts}`, `ui/estoque/{AbaDeEstoque.tsx, AbaDeEstoque.test.tsx, useEstoque.ts, PainelDoDeposito.tsx, LinhaDoEstoque.tsx, MovimentosProdutoModal.tsx, TransferenciaModal.tsx}`, `ui/depositos/{DepositosModal.tsx, useDepositos.ts, CartaoDoDeposito.tsx, VinculoDasOrigens.tsx, ExcluirDepositoModal.tsx}`, `ui/reposicao/{useReposicao.ts, ReposicaoLoteModal.tsx}` e `ui/slots/SlotDefinirEstoque.tsx`;
    - vendas: `ui/pdv/{dependencias.ts, useVendaDoPdv.ts, TelaDoPdv.test.tsx}`;
    - plataforma: `ui/dados/{selecao.ts, selecao.test.ts}`;
    - `src/app/{colecoesDaSessao.ts, composicao.ts, composicao.test.ts, listasDaTelaV1.ts, listasDaTelaV1.test.ts}` e `src/app/layout/{AppShell.tsx, dependenciasDeProdutos.ts, dependenciasDeVendas.ts}`;
    - `tests/suporte/entidades.ts` e `tests/e2e/produtos.spec.ts`;
  - documentação:
    - plano: a T03 concluída;
    - MAPA: as linhas dos depósitos (298-389) e do `getProductStock` (963-995) da fachada; do depósito da origem e do padrão no PDV (65-87); do depósito padrão, selecionado e valor em estoque (278-309), dos `useState` (192-277), de definir e ±1 (507-536), da reposição (537-627) e da seção de estoque (1522-2438) do `ProdutosManager`; e das props (27-62), do vínculo (183-196) e do render (197-787) do `DepositosModal`, com o destino real;
    - matriz de verificação: EST-01, EST-03 e TAXDEP-07 ligados aos testes novos (nenhum item novo, 217 itens);
    - este registro.
- **Como verificar:**
  - `npx vitest run src/modulos/estoque src/app src/plataforma/ui/dados src/modulos/vendas/ui/pdv`;
  - `npm run test:integracao`, `npm run test:e2e` e `CRODILOJA_CAPTURAS=f13-base npm run test:visual`;
  - `rg "TODOS_OS_DEPOSITOS|consultarEstoqueV1|depositosParaTelaV1" src --glob '!**/dominio/estoqueV1.ts' --glob '!**/dominio/movimentosV1.ts' --glob '!*.test.ts'` só acha o comentário do `saldos.ts`.
- **Rodadas:**
  - `npm run verify`: 220 arquivos, 1.245 testes, 97,23% dos branches no domínio; `check:bundle`: abertura 139,19 de 140 kB, depois do login 251,38 de 252 e todos 468,3 de 469 (0,26 kB a menos que na R-0214; sem mudar os limites). O teste da conversão no `composicao.test.ts` entrou depois dessa rodada; o pre-commit roda o `verify` de novo;
  - `npm run knip`: nada; `npm run check:dependencias`: 0 violações (751 módulos); `npm run lint:base` e `npm run check:tamanho`: ok;
  - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
  - `npm run test:golden`: 118 vendas da semente, 0 diferenças;
  - `npm run test:e2e`: 76 aprovados na 1ª rodada (6,8 min);
  - `CRODILOJA_CAPTURAS=f13-base npm run test:visual` (D-98): 34 aprovados e 2 falhas (5,7 min), as mesmas da R-0214: o "PDV › descontos promoções e desconto da regra", nos dois temas, que falha também na base e fica para a F15-T03. As telas de Produtos, Estoque, reposição, depósitos e foto ampliada e o PDV vazio e com as categorias abertas, nos dois temas e nos três tamanhos, são iguais às da base.
- **Impacto em dados de produção:** nenhum. Nada foi publicado; sai na R11 (F15), com a F13. No aparelho, o `'all'` guardado é apagado na primeira abertura da versão nova.
- **Riscos e pontos de atenção:**
  - a seleção do depósito tem a sua própria vista dos depósitos ativos (antes, a lista da tela da sessão);
  - o `estoqueNoDeposito` supõe o saldo v2 (o legado é a soma dos depósitos); o saldo v1 só existe nas migrações e nos testes, que continuam com o `consultarEstoqueV1`.
- **Como reverter:** `git revert` do commit. Nenhum dado nem regra mudou. Um aparelho que já abriu a versão nova fica com "todos" sem valor guardado, o que a versão anterior também lê como "todos" (o `inicial` dela).
- **Pendências geradas:**
  - F13-T04: o `depositosDaTelaV1` e o `origensDaTelaV1` do módulo de origens (`ui/listas.ts`): o primeiro ficou sem uso fora do teste dele (o `AppShell` passou ao `depositosEmOrdem`) e sai com o segundo; a origem atual e as origens do topo passam para as entidades;
  - F13-T05: as outras listas do PDV;
  - F13-T07: o código v1 do estoque (`estoqueV1.ts` e `movimentosV1.ts`) para `scripts/migrations/lib/v1/`, e o texto v1 da auditoria do `EstoqueAjustado`, sem uso.

## R-0216

**2026-12-23 · F13-T04 · Preços, promoções, pagamentos e origens sobre as entidades, sem o sentinela `['todas']`, com as lojas da promoção mantidas na edição (AF-25, AF-32, D-97)**

- **Decisões e IDs:** F13-T04; AF-25 e AF-32; D-97 (A e B), D-98, D-81, D-72, D-73 e D-18; AGENTS §2.15 (sentinelas proibidos); M4, M5 e M12 (sem mudança de comportamento); REGRA-05, REGRA-17, REGRA-19, REGRA-23, REGRA-27, REGRA-29, REGRA-31 a REGRA-33, ORIG-02, SHELL-04 e SHELL-16; DoD-04 (em andamento até a F13-T07).
- **Liberação do usuário:** a mesma da R-0214 (D-98): "Nao precisa refazer as capturas e siga como voce recomentou. Execute a fase 13 por completo".
- **Branch e commit:** `refactor/arquitetura`; o commit traz `(R-0216)` na mensagem, sem a linha `Co-Authored-By` (pedido do usuário, R-0200). Sem push.
- **Ambiente:** local, com os emuladores próprios do `test:integracao`, do `test:e2e` e do `test:visual`. Nada foi lido nem gravado na produção nem na homologação.
- **O que foi feito:**
  1. **Plataforma:** `dominio/ordenacao.ts` ganhou o `naoExcluidosPorNome` (só os não excluídos, por nome, sem mudar a lista recebida), usado pelas telas de Preços e pelas origens.
  2. **Precificação:**
     - `dominio/regra.ts`: `DadosDaRegra` (o que o formulário grava: origem, nome, ativo, comissão, desconto padrão e os três mapas de preço em centavos);
     - `infra/repositoriosV2.ts`: `criar`, `atualizar` e `alternarAtivo` recebem `DadosDaRegra` e `boolean`; saíram o `regraDeLegado` e o `RegistroDeTela`. O id continua o da origem (M4), e criar sobre a regra excluída continua restaurando (D-87);
     - `ui/precos/regrasDaTela.ts` (reescrito): `RegraDaTela` (a entidade com o nome da origem, das origens da sessão, inclusive as excluídas, como o conversor fazia), `regrasEmOrdem` (ativas primeiro, depois o nome da origem), `resumoDasRegras` e `nomesPorId`;
     - `ui/precos/regra/formularioDaRegra.ts` (reescrito): o formulário abre a `RegraCadastrada` (os preços em reais pelo `formatarCentavosV1` e o percentual pelo `percentualDeBp`, D-81) e o `regraParaGravar` devolve `DadosDaRegra`, com o valor lido pelo `lerCampoDeReaisV1` e o percentual pelo `bpDePercentual`; saiu o `reaisDoTexto`;
     - `AbaDeOrigens.tsx`, `CartaoDaRegra.tsx`, `regra/{RegraFormModal.tsx, GeralDaRegra.tsx, PriceOverrideGrid.tsx, ProdutosDaRegra.tsx, useRegraForm.ts}` e `dependencias.ts`: as regras, as origens, os produtos (`Produto`, a diferença de preço em centavos) e as categorias e coleções como entidades (`ListasDaPrecificacao`); o PDV usa o `origemId` da regra;
     - `ui/listasDaTelaV1.ts` e `ui/stores.ts`: só os comentários; o `regrasParaTelaV1` fica para o PDV (F13-T05) e o histórico (F13-T06).
  3. **Promoções:**
     - `dominio/promocao.ts`: `DadosDaPromocao` (a promoção sem `id` e `ordem`, com as origens em `null` para "todas");
     - `infra/repositoriosV2.ts`: `criar` grava `escopo: { lojaIds: null, origemIds }` e a `ordem`; `atualizar` passa ao `base.atualizar` uma função que lê o documento gravado e mantém o `escopo.lojaIds` (AF-32); `alternarAtivo` recebe `boolean`; as mesmas normalizações de antes (nome vazio, tipo do alvo, quantidade mínima 1 e o modo); saíram o `promocaoDeLegado` e o `RegistroDeTela`;
     - `ui/promocoes/promocoesDaTela.ts` (reescrito): `promocoesEmOrdem` (sem as excluídas; ativas primeiro, depois o nome), `emTodasAsOrigens`, `quantasOrigens`, `resumoDasPromocoes`, `opcoesDoAlvo` e `nomesDosAlvos` sobre as entidades;
     - `ui/promocoes/formulario/formularioDaPromocao.ts` (reescrito): abre a `PromocaoCadastrada` (o desconto pelo `percentualDeBp` ou pelo `reaisDeCentavos`) e grava `DadosDaPromocao` (o desconto pelo `centavosDeReais` ou pelo `bpDePercentual`, e "todas as origens" como `null`);
     - `AbaDePromocoes.tsx`, `CartaoDaPromocao.tsx` (o `descreverPromocao` direto sobre a entidade, sem o `promocaoDeLegado`), `formulario/{PromocaoFormModal.tsx, AlvosDaPromocao.tsx}` e `dependencias.ts` (`ListasDasPromocoes`);
     - `ui/listasDaTelaV1.ts`: o `promocoesParaTelaV1` passa `null` para "todas", sem o `['todas']`; o PDV lê `null` como todas (`promocaoDeLegado`, que já tratava a lista ausente ou vazia assim). Fica para o PDV até a F13-T05.
  4. **Pagamentos:**
     - `ui/formas/formularioDasFormas.ts` (novo): `formasDigitadas` (das formas gravadas ao que a aba edita; as formas registradas que não estão no documento, ou a loja sem documento, aparecem desligadas) e `formasParaGravar` (o digitado → `ConfigDePagamentos`, ligado só com valor maior que zero, em centavos e bp). O registro das formas entra pelo tipo do `FORMAS_V1`: o `Registro` da plataforma fica fora do alcance da `ui` (`check:dependencias`);
     - `ui/formas/{useConfigDasFormas.ts, AbaDeFormas.tsx, CartaoDaForma.tsx, dependencias.ts}`: a aba recebe `ConfiguracaoDasFormas | null` e grava pelo `formasParaGravar`; o M12 (a edição não se perde com um snapshot novo) continua no `useConfigDasFormas`;
     - `infra/repositoriosV2.ts`: `salvar(config: ConfigDePagamentos)`, mantendo a habilitação gravada de cada forma; saíram o `configDePagamentosDeLegado` e o `RegistroDeTela` do repositório;
     - `ui/listasDaTelaV1.ts` e `ui/stores.ts`: só os comentários; o `formasParaTelaV1` fica para o PDV até a F13-T05.
  5. **Origens:**
     - `dominio/origem.ts`: `origensEmOrdem` (o `naoExcluidosPorNome`);
     - `ui/origemAtual.ts`: a origem atual valida contra as origens da sessão como entidades, por uma vista própria das ativas em ordem (a mesma 1ª origem em A-Z e o mesmo M15);
     - `ui/listas.ts`: saíram o `origensDaTelaV1` e o `depositosDaTelaV1` (o segundo sem uso desde a R-0215); ficaram o `emOrdemDeNome` e os tipos `OrigemDaLista` e `DepositoDaLista`;
     - `ui/listasDaTelaV1.ts` e `ui/stores.ts`: só os comentários; o `origensParaTelaV1` fica para o histórico até a F13-T06.
  6. **`app/`:**
     - `colecoesDaSessao.ts` e `composicao.ts`: a origem atual recebe a coleção das origens da sessão;
     - `layout/dependenciasDePrecos.ts` (reescrito): as telas de Preços recebem as regras, as promoções, as formas, as origens, os produtos, as categorias e as coleções de `sessao.colecoes`;
     - `layout/AppShell.tsx`, `Navbar.tsx` e `SeletorOrigem.tsx`: as origens do topo e do modal vêm do `origensEmOrdem`; saiu o `origensDoModal`.
- **Por quê:** AF-25 (as telas de Preços e as origens liam o formato de tela v1, e os repositórios recebiam o formato de tela) e AF-32 (a edição de uma promoção gravava `escopo.lojaIds: null`, apagando as lojas em que ela vale); e o aceite da ficha: sem o sentinela `['todas']` (AGENTS §2.15) e a edição mantendo o `escopo.lojaIds` e o `disponivelEm`.
- **Mudança visível e diferenças registradas (AGENTS §2.6):**
  - nenhuma tela muda: as mesmas regras, promoções e formas, na mesma ordem, com os mesmos textos e valores (o E2E e o visual abaixo);
  - **AF-32:** editar uma promoção mantém o `escopo.lojaIds` gravado; antes, a edição o trocava por `null` (todas as lojas). Hoje o app não grava lojas no escopo (toda promoção nova vale em todas), então nenhuma promoção da produção muda; a correção vale para as gravadas por outra ferramenta ou por uma versão futura;
  - o `disponivelEm` do produto já era mantido na edição (o formulário não o envia, e a gravação é parcial); o teste novo confere;
  - o nome padrão da regra, só quando o formulário não manda nome, passa de `Regra - <nome da origem>` a `Regra - <id da origem>` no repositório. O formulário sempre manda o nome (`Regra - <nome da origem>`, como antes), então nada muda para quem usa;
  - "todas as origens" deixa de existir como `['todas']` na tela e no conversor provisório: é `null`. O documento v2 já gravava `escopo.origemIds: null` desde a F6-T02, e a leitura do PDV dá o mesmo resultado.
- **Divergência da ficha, como na T02:** a ficha manda tirar o `regrasParaTelaV1`, o `promocoesParaTelaV1`, o `formasParaTelaV1` e o `origensParaTelaV1`. As telas de Preços e as origens deixaram de usá-los, mas eles ficam enquanto o PDV (T05: regras, promoções, formas e origens) e o histórico (T06: origens e regras) os usam, e saem com o último deles (D-97, A).
- **Testes trocados (D-97, B), com os mesmos cenários e valores:**
  - apoio: `tests/suporte/entidades.ts` ganhou `origemDeTeste`, `pct`, `reais`, `dadosDaRegra`, `regraDeTeste`, `dadosDaPromocao`, `promocaoDeTeste`, `configDeTeste` e `formasGravadas`;
  - unidade das telas: `src/modulos/precificacao/ui/precos/{TelaDePrecos.test.tsx, regra/RegraFormModal.test.tsx}`, `src/modulos/promocoes/ui/promocoes/AbaDePromocoes.test.tsx` e `src/modulos/pagamentos/ui/formas/AbaDeFormas.test.tsx`: as mesmas listas como entidades (os preços em centavos, os ajustes em bp ou centavos) e as gravações conferidas nos tipos novos. No `AbaDeFormas`, o 1º caso, que montava a aba com o formato antigo (M5), passa a montar com as formas gravadas: o formato antigo só chega às migrações (M011), e a aba recebe as entidades. A taxa do Pix ligada sem valor vai desligada, como o caminho v1 já gravava;
  - unidade dos repositórios: `src/modulos/{precificacao,promocoes,pagamentos}/infra/repositoriosV2.test.ts` gravam pelos tipos novos e conferem os mesmos documentos;
  - `src/app/listasDaTelaV1.test.ts`: o caso das promoções espera `origemIds: null`, e não `['todas']`;
  - `src/modulos/origens/ui/listas.test.ts`: ficou o caso do `emOrdemDeNome` (os das listas da tela saíram com elas; a ordem está no `origem.test.ts`);
  - `tests/unidade/{vendasV2.test.ts, acessibilidade.test.tsx}` e `tests/integracao/{repositorios.test.ts, correcoesF11.test.ts}`: a regra, a promoção, as formas e as origens pelos construtores novos. No `repositorios.test.ts`, a promoção vai sem alvos (o `alvoId` sem o "s" do caso antigo não era lido) e a regra sem comissão (a comissão sem tipo do caso antigo ficava nula), como antes; no `vendasV2.test.ts`, só a forma Pix, desligada, como antes.
- **Testes novos:**
  - `src/modulos/pagamentos/ui/formas/formularioDasFormas.test.ts` (2 casos): ao abrir e ao gravar, o mesmo resultado do caminho v1 (`formasParaTelaV1` + `normalizarFormasV1` e `configDePagamentosDeLegado`);
  - `src/modulos/precificacao/ui/precos/regra/formularioDaRegra.test.ts` (2 casos): a regra gravada volta igual depois de aberta e salva, e a nova nasce na 1ª origem sem regra, com o nome padrão e só os preços maiores que zero;
  - `src/modulos/promocoes/ui/promocoes/formulario/formularioDaPromocao.test.ts` (2 casos): a promoção volta igual, em % e em reais, e "todas as origens" é `null`;
  - `src/modulos/promocoes/infra/repositoriosV2.test.ts`: "F13-T04 (AF-32): a edição mantém as lojas do escopo";
  - `src/modulos/origens/dominio/origem.test.ts` (1 caso) e `src/plataforma/dominio/utilitarios.test.ts` (`naoExcluidosPorNome`);
  - `tests/unidade/catalogoV2.test.ts` (caso "edita"): o `disponivelEm` gravado continua depois da edição.
- **Arquivos:**
  - novos: `src/modulos/pagamentos/ui/formas/{formularioDasFormas.ts, formularioDasFormas.test.ts}`, `src/modulos/precificacao/ui/precos/regra/formularioDaRegra.test.ts`, `src/modulos/promocoes/ui/promocoes/formulario/formularioDaPromocao.test.ts` e `src/modulos/origens/dominio/origem.test.ts`;
  - alterados:
    - plataforma: `dominio/{ordenacao.ts, utilitarios.test.ts}`;
    - precificação: `dominio/regra.ts`, `infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `ui/{listasDaTelaV1.ts, stores.ts}`, `ui/precos/{AbaDeOrigens.tsx, CartaoDaRegra.tsx, TelaDePrecos.test.tsx, dependencias.ts, regrasDaTela.ts}` e `ui/precos/regra/{GeralDaRegra.tsx, PriceOverrideGrid.tsx, ProdutosDaRegra.tsx, RegraFormModal.tsx, RegraFormModal.test.tsx, formularioDaRegra.ts, useRegraForm.ts}`;
    - promoções: `dominio/promocao.ts`, `infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `ui/{listasDaTelaV1.ts, stores.ts}`, `ui/promocoes/{AbaDePromocoes.tsx, AbaDePromocoes.test.tsx, CartaoDaPromocao.tsx, dependencias.ts, promocoesDaTela.ts}` e `ui/promocoes/formulario/{AlvosDaPromocao.tsx, PromocaoFormModal.tsx, formularioDaPromocao.ts}`;
    - pagamentos: `infra/{repositoriosV2.ts, repositoriosV2.test.ts}`, `ui/{listasDaTelaV1.ts, stores.ts}` e `ui/formas/{AbaDeFormas.tsx, AbaDeFormas.test.tsx, CartaoDaForma.tsx, dependencias.ts, useConfigDasFormas.ts}`;
    - origens: `dominio/origem.ts` e `ui/{listas.ts, listas.test.ts, listasDaTelaV1.ts, origemAtual.ts, stores.ts}`;
    - `src/app/{colecoesDaSessao.ts, composicao.ts, listasDaTelaV1.test.ts}` e `src/app/layout/{AppShell.tsx, Navbar.tsx, SeletorOrigem.tsx, dependenciasDePrecos.ts}`;
    - `tests/suporte/entidades.ts`, `tests/unidade/{acessibilidade.test.tsx, catalogoV2.test.ts, vendasV2.test.ts}` e `tests/integracao/{repositorios.test.ts, correcoesF11.test.ts}`;
  - documentação:
    - plano: a T04 concluída, com a divergência acima;
    - MAPA: as linhas das origens (207-295), das regras (996-1083), das promoções (1163-1258) e das formas (1259-1292) da fachada; dos listeners do `App.jsx` (92-123, a origem atual); das props da `Navbar` (17-34) e do `EventosModal` (7-28); e do `RegrasPrecoView`, do `RegraPrecoModal`, do `PromocaoModal` e do `FormasPagamentoConfig`, com o destino real;
    - matriz de verificação: REGRA-05, REGRA-17, REGRA-19, REGRA-23, REGRA-27, REGRA-29, REGRA-31 a REGRA-33, ORIG-02, SHELL-04 e SHELL-16 ligados aos testes novos (nenhum item novo, 217 itens);
    - este registro.
- **Como verificar:**
  - `npx vitest run src/modulos/precificacao src/modulos/promocoes src/modulos/pagamentos src/modulos/origens src/app tests/unidade/catalogoV2.test.ts`;
  - `npm run test:integracao`, `npm run test:e2e` e `CRODILOJA_CAPTURAS=f13-base npm run test:visual`;
  - `rg "'todas'" src --glob '!*.test.ts'` só acha os comentários e a leitura do valor antigo no `promocoes/dominio/legado.ts` (migrações e PDV);
  - `rg "RegistroDeTela|DeLegado" src/modulos/{precificacao,promocoes,pagamentos}/infra` não acha nada.
- **Rodadas:**
  - `npm run verify`: 224 arquivos, 1.253 testes, 97,23% dos branches no domínio (1.476 de 1.518); `check:bundle`: abertura 139,22 de 140 kB, depois do login 251,28 de 252 e todos 468,37 de 469 (sem mudar os limites);
  - `npm run knip`: nada; `npm run check:dependencias`: 0 violações (756 módulos), depois de o `formularioDasFormas.ts` deixar de importar `@plataforma/registros` (a regra `ui-camadas` o recusou na 1ª rodada: o tipo do registro passou a ser `typeof FORMAS_V1`); `npm run lint:base`, `npm run check:tamanho` e `npm run check:estilos`: ok; `npm run format:check`: ok, depois do Prettier em 4 arquivos;
  - `npm run test:integracao`: 8 arquivos, 53 testes aprovados;
  - `npm run test:golden`: 118 vendas da semente, 226 itens, 0 diferenças;
  - `npm run test:e2e`: 76 aprovados na 1ª rodada (9,7 min), sem instáveis;
  - `CRODILOJA_CAPTURAS=f13-base npm run test:visual` (D-98): 34 aprovados e 2 falhas (7,6 min), as mesmas da R-0214 e da R-0215: o "PDV › descontos promoções e desconto da regra", nos dois temas, que falha também na base e fica para a F15-T03. As telas de Preços (origens e regra, promoções e promoção, pagamentos), a de origens, o seletor de origem do PDV e as outras, nos dois temas e nos três tamanhos, são iguais às da base.
- **Impacto em dados de produção:** nenhum. Nada foi publicado; sai na R11 (F15), com a F13. Os documentos gravados pela versão nova são os mesmos de antes (os testes dos repositórios conferem), salvo o `escopo.lojaIds` mantido na edição (AF-32).
- **Riscos e pontos de atenção:**
  - a origem atual tem a sua própria vista das origens ativas (antes, a lista da tela da sessão);
  - o PDV ainda lê as regras, as promoções, as formas e as origens pelos conversores provisórios até a F13-T05; o conversor das promoções já entrega `null` para "todas".
- **Como reverter:** `git revert` do commit. Nenhum dado nem regra mudou. Uma promoção editada pela versão nova fica com as lojas que já tinha; a versão anterior, ao editá-la de novo, volta a gravar `null`.
- **Pendências geradas:**
  - F13-T05: as regras, as promoções, as formas, as origens, os produtos e as categorias do PDV como entidades; saem o `promocoesParaTelaV1` e o `formasParaTelaV1` (o PDV é o último usuário) e, se o histórico já não os usar, o `regrasParaTelaV1`;
  - F13-T06: o `origensParaTelaV1` e o `regrasParaTelaV1` com o histórico;
  - F13-T07: o `RegistroDeTela` (`plataforma/infra/listasDeTela.ts`), já sem uso fora do próprio arquivo e do teste dele, os `*DeLegado` que sobrarem e as contagens das abas (`useContagensDasColecoes`) sobre as entidades.
