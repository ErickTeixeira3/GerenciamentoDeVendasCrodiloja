# Runbook — Usuários, Papéis e Convites

## 1. Papéis com escopo (D-57)

| Papel | Onde é definido | Permissões principais |
|---|---|---|
| `admin` (plataforma) | Custom claim `plataformaAdmin: true` no Auth | Acessa todas as empresas (gravando `AcessoDaPlataforma` com motivo na auditoria, D-71), cria empresas, gerencia planos e situação |
| `titular` | `Empresas/{e}/Membros/{uid}.papelEmpresa = 'titular'` | Dono da empresa: tudo na empresa, criar/encerrar lojas dentro do limite, gerir equipe (inclusive gerentes da empresa), assinatura/uso, auditoria e exportação. Toda empresa ativa tem exatamente 1 titular ativo |
| `gerente` (empresa) | `papelEmpresa = 'gerente'` | Tudo nas lojas da empresa, catálogo (produtos, custos, fotos, categorias, coleções, promoções, depósitos), equipe de loja, auditoria e exportação da empresa. Não altera o titular nem outros gerentes da empresa |
| `gerente` (loja) | `lojas[lojaId] = 'gerente'` | Tudo naquela loja: origens, regras de preço, formas de pagamento, perfil/tema, vendedores da loja, ver custo/lucro e auditoria/exportação da loja. Não altera catálogo da empresa |
| `vendedor` | `lojas[lojaId] = 'vendedor'` | Vende no PDV, dá desconto manual, desliga descontos automáticos, edita/cancela qualquer venda da loja e ajusta/repõe/transfere estoque nos depósitos da loja. Não vê custo nem lucro (`ProdutosCustos`/`VendasCustos` negados nas regras) |

Contas compartilhadas são aceitas (D-48); cada operação registra o `uid` da conta autenticada na venda e na auditoria.

## 2. Convidar uma pessoa nova (via app)

1. Quem administra a equipe (`titular`, `gerente` da empresa ou `gerente` da loja para vendedores da própria loja) abre a seção **Equipe → Convidar**.
2. Informa o e-mail, o papel na empresa ou nas lojas e gera o link de convite (`/convite/{empresaId}/{conviteId}`).
3. Envia o link à pessoa convidada (expira em 7 dias).
4. Ao abrir o link, a pessoa cria sua senha (ou entra se já tiver conta) e aceita o convite atomicamente: o documento `Membros/{uid}` é criado com as `permissoes` resolvidas no mesmo lote em que o convite muda para `aceito`.
   - *Observação Spark (D-50):* no plano Spark sem Cloud Functions, o cadastro de conta nova pelo convite exige o cadastro de e-mail/senha habilitado no Auth; contas sem convite aceito não têm acesso a nenhuma empresa (barradas pelo `EmpresaLojaGate` e pelas regras do Firestore).

## 3. Alterar papel ou desativar membro

1. Abrir a seção **Equipe**, localizar o membro e clicar em **Editar** ou **Desativar**.
2. Invariantes aplicadas tanto no app quanto nas regras do Firestore:
   - Ninguém pode alterar o próprio papel.
   - A empresa nunca pode ficar sem titular ativo.
   - Nenhuma loja ativa pode ficar sem gerente (da loja ou da empresa).

## 4. Recuperação de senha ("Esqueci minha senha")

Na tela de login, clicar em **"Esqueci minha senha"**, informar o e-mail cadastrado e seguir o link enviado pelo Firebase Authentication.

## 5. Administrar contas da plataforma via CLI (`admin:plataforma`)

```bash
# Inspecionar contas (somente leitura, e-mails mascarados)
npm run ops:contas
npm run admin:plataforma -- listar --env <emulator|hml|prod>

# Conceder ou revogar claim plataformaAdmin (simula por padrão)
npm run admin:plataforma -- conceder --env <emulator|hml|prod> --uid <UID>
npm run admin:plataforma -- revogar --env <emulator|hml|prod> --uid <UID>

# Aplicar no emulador/hml:
npm run admin:plataforma -- conceder --env hml --uid <UID> --aplicar

# Aplicar em produção (exige backup recente < 60 min e confirmação §6):
npm run admin:plataforma -- conceder --env prod --uid <UID> --backup-antes C:\Users\erick\crodiloja-backups\<pasta> --confirmar <CODIGO>
```

> Após alterar a claim `plataformaAdmin`, o usuário precisa sair e entrar novamente no app para renovar o token JWT.
