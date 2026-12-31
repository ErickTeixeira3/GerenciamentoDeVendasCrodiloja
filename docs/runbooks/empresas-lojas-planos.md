# Runbook — Empresas, Lojas, Planos, Exportação e Encerramento

## 1. Criar uma nova empresa

Uma empresa nasce com seu documento `Empresas/{empresaId}` (com cópia resolvida da assinatura do plano e `situacaoLojas`), primeira loja (`Lojas/{lojaId}`), titular em `Membros/{titularUid}`, contadores `Uso/atual`, configuração de alertas e os dados iniciais declarados por cada módulo (depósito principal, configuração de estoque e formas de pagamento).

### Via app (Admin da plataforma)
1. Entrar com conta que possua claim `plataformaAdmin: true`.
2. Abrir a seção **Plataforma**, aba **Empresas**, e tocar em **Nova empresa**.
3. Informar o ID (obrigatório), o nome da empresa, o UID e o nome do titular, o nome da 1ª loja e o plano inicial (`interno`, etc.).
4. Se a criação falhar no meio (por exemplo, a rede cai), repita com o **mesmo ID e o mesmo titular**: o app termina só o que faltou, sem duplicar nem contar de novo (F11-T07.b). O mesmo ID com outro titular é recusado.

### Via CLI (`admin:empresa`)
O script roda a mesma criação do app num banco em memória e grava o resultado num commit só, com cada documento exigindo que ainda não exista: ou a empresa inteira é criada, ou nada (F11-T07.b). A simulação mostra quantos documentos serão gravados e o código de confirmação, que muda com qualquer dado da empresa: repita os mesmos parâmetros ao aplicar. Na produção, simule já com o `--backup-antes`, que também entra no código.
```bash
# Simulação (padrão; cria no plano interno — outro plano pode ser escolhido depois em Plataforma → Empresas)
npm run admin:empresa -- criar-empresa --env <emulator|hml|prod> --empresa <id> --nome "<Nome>" --loja-id principal --loja "<Nome da Loja>" --titular <UID> --titular-nome "<Nome do Titular>"

# Aplicação no emulador/hml
npm run admin:empresa -- criar-empresa --env hml --empresa <id> --nome "<Nome>" --loja-id principal --loja "<Nome da Loja>" --titular <UID> --aplicar

# Aplicação em produção (exige --backup-antes recente < 60 min e confirmação §6)
npm run admin:empresa -- criar-empresa --env prod --empresa <id> --nome "<Nome>" --loja-id principal --loja "<Nome da Loja>" --titular <UID> --backup-antes C:\Users\erick\crodiloja-backups\<pasta> --confirmar <CODIGO>
```

**Confira o UID do titular:** o script não verifica se a conta existe. Até o titular entrar pela primeira vez, o `npm run audit:invariantes` acusa "o membro não tem conta". Se o erro continuar depois disso, o UID está errado.

## 2. Criar uma nova loja em uma empresa existente

> **Lembrete Blaze (D-50):** antes de operar com mais de uma loja ativa em produção, migrar o projeto Firebase do plano Spark para o Blaze (com alerta de orçamento configurado).

- **Via app:** o `titular` (ou `admin` da plataforma) abre a seção **Empresa → Nova Loja** (sujeito ao limite `limites.lojas` do plano). O app cria a loja, atualiza `Empresas/{e}.situacaoLojas` e `Uso/atual.lojas` e executa os inicializadores da loja no mesmo fluxo. Se falhar no meio, tocar de novo em **Criar loja** com o mesmo nome termina a mesma loja, sem criar outra nem contar de novo (F11-T07.b).

## 3. Planos, limites e situação da empresa (D-59, D-83)

1. **Planos (`Planos/{planoId}` + `Versoes/{n}`):** gerenciados pelo `admin` na seção **Plataforma**, aba **Planos**. Cada plano define `limites` (`lojas`, `produtos`, `depositos`, `membros`, `fotos`, `vendasMes`, onde `null` = sem limite) e `recursos` (flags liga/desliga).
2. **Aplicação de limites:**
   - Cadastros (`lojas`, `produtos`, `depositos`, `membros`, `fotos`) conferem `Uso/atual` contra `assinatura.limites` tanto no app quanto nas regras do Firestore.
   - `vendasMes` (`Uso/{AAAA-MM}.vendas`) é contado em toda venda mas **nunca** bloqueia o PDV (Q-30). Acima do limite, a tela da Empresa avisa.
   - Reduzir o plano nunca apaga dados existentes nem bloqueia leitura.
3. **Situação da empresa:**
   - `ativa` ou `em_teste`: operação normal. Após vencer `assinatura.testeAte`, o app exibe aviso em tela sem bloquear funções (D-83).
   - `suspensa`: somente leitura (nenhuma gravação aceita pelas regras).
   - `encerrada`: bloqueada para membros; acessível apenas ao `admin` da plataforma.
   - Loja com `situacao: 'encerrada'`: somente leitura naquela loja.
4. **Acesso de suporte do `admin`:** ao entrar na empresa de um cliente, o `admin` informa o motivo, gravado na auditoria da empresa como evento `AcessoDaPlataforma` (D-71).

## 4. Exportação de dados (JSON e CSV)

- **Titular / Gerente da empresa:** seção **Empresa → Exportação**, botões **Exportar empresa (JSON)** e **(CSV)**.
- **Gerente da loja:** na mesma seção, **Exportar loja (JSON)** e **(CSV)**.
- Traz todas as coleções declaradas pelos módulos, o documento da própria empresa (ou loja) e o histórico das entidades versionadas (`Versoes` de produtos, promoções, regras de preço e formas de pagamento), com o id `<id>/<versão>`. Uma coleção nova entra sozinha.
- **Precisa de conexão:** lê tudo do servidor. Se uma coleção não puder ser lida, a exportação não sai, e a tela diz qual foi e por quê. Nunca sai um arquivo incompleto.
- **Custo:** uma leitura do Firestore por documento e por versão. Numa empresa grande, prefira o backup dela pelo script (§5).
- Formatos:
  - **JSON:** snapshot estruturado completo do escopo autorizado.
  - **CSV:** UTF-8 com BOM (compatível com Excel) e proteção contra injeção de fórmulas (`=`, `+`, `-`, `@`, `\t`, `\r` prefixados com `'`).

## 5. Encerramento de loja ou empresa

Exclusão definitiva é proibida nas regras do app; encerramento é sempre lógico e auditado:
1. Exportar os dados da empresa/loja (ou tirar um backup só dela: `npm run backup:prod -- --empresa <empresaId> --rotulo pre-encerramento-<empresa>`).
2. **Encerrar loja:** na seção **Empresa**, o `titular` (ou `admin`) encerra a loja (`situacao = 'encerrada'`, refletido em `Empresas/{e}.situacaoLojas`). A loja passa a somente leitura.
3. **Encerrar empresa:** o `admin` altera a situação da empresa para `encerrada` na seção **Plataforma**, aba **Empresas**, ou via CLI (com backup prévio e confirmação §6 em produção):
   ```bash
   # Simulação
   npm run admin:empresa -- encerrar-empresa --env <emulator|hml|prod> --empresa <empresaId>
   # Aplicação em produção
   npm run admin:empresa -- encerrar-empresa --env prod --empresa <empresaId> --backup-antes C:\Users\erick\crodiloja-backups\<pasta> --confirmar <CODIGO>
   ```
