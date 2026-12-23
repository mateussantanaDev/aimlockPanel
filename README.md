# NVER Panel — AIMLOCK Gestão (SvelteKit + Firebase)

Painel administrativo e portal de revendedores do projeto NVER/AIMLOCK, consumindo as
Cloud Functions callable do Firebase (`precision-b22d5`, região `us-central1`).

## Stack

- SvelteKit 3 / Svelte 5 (runes) + TypeScript
- Tailwind CSS 4 (tema claro com destaque roxo)
- `@sveltejs/adapter-static` (SPA estática; saída em `build/`)
- Firebase JS SDK (Auth + Functions callable)
- `@lucide/svelte` (ícones) e `qrcode` (QR Code PIX gerado no navegador)
- Hospedagem: Vercel (somente frontend; nenhuma service account/segredo no painel)

## Variáveis públicas

Copie `.env.example` para `.env` localmente e configure os mesmos valores na Vercel
(Production/Preview). Todas são públicas:

```
PUBLIC_FIREBASE_API_KEY=...
PUBLIC_FIREBASE_AUTH_DOMAIN=precision-b22d5.firebaseapp.com
PUBLIC_FIREBASE_PROJECT_ID=precision-b22d5
PUBLIC_FIREBASE_STORAGE_BUCKET=precision-b22d5.firebasestorage.app
PUBLIC_FIREBASE_MESSAGING_SENDER_ID=506250341762
PUBLIC_FIREBASE_APP_ID=1:506250341762:web:d4d1231398bfcd4914f39b
PUBLIC_FUNCTIONS_REGION=us-central1
PUBLIC_USE_EMULATORS=false
```

> SvelteKit 3: as variáveis públicas são declaradas em `src/env.ts` e importadas de
> `$app/env/public`.

## Rotas implementadas

### Admin (`role=admin`)
- `/` — dashboard: receita (pedidos PIX pagos + vendas diretas), vendas, clientes, keys por status, gráfico de 7 dias, ranking de revendedores, pedidos PIX e ativações recentes
- `/products` — cadastro de produtos: SKU, nome, duração, preço de venda, desconto do revendedor (%), ativo/inativo
- `/sales` — todas as vendas (diretas + revendedores), filtros, resumo, detalhes, marcar recebido/pendente, nova venda direta com geração de key, CSV
- `/orders` — pedidos PIX dos revendedores, QR Code/copia e cola, confirmação de pagamento (libera keys), cancelamento
- `/keys` — gerar keys por produto (opcionalmente vinculadas a revendedor/cliente), listar/filtrar, revogar/reativar, resetar HWID, alterar validade, excluir
- `/clients` — todos os clientes do cheat: vendedor, produto/key, status de ativação, HWID mascarado, validade, último acesso, venda e edição
- `/resellers` — cadastro de vendedores com desconto individual opcional, senha, contato e métricas (keys, clientes, vendas, receita de pedidos, a receber)
- `/releases` — upload/listagem de releases e publicação da release atual
- `/activations` — logs de ativação
- `/audit` — auditoria de ações
- `/settings` — chave PIX de recebimento (BR Code estático), manutenção, versão mínima do loader e mensagem

### Revendedor (`role=reseller`)
- `/` — dashboard: total vendido, a receber, clientes, keys disponíveis/ativas, gráfico de 7 dias, pedidos PIX e vendas recentes
- `/my-keys` — catálogo com preço de revendedor, compra via PIX imediato (QR + copia e cola), pedidos (pagar/ver keys/cancelar), keys com texto completo, registrar venda ao cliente, revogar/reset HWID
- `/my-sales` — vendas próprias: número, cliente, produto, valor, custo, lucro, status de pagamento, marcar recebido, CSV
- `/my-clients` — clientes do revendedor, status, HWID mascarado, validade, venda e edição
- `/account` — alterar senha (também acessível ao admin pelo chip de usuário)

## Fluxo comercial

1. Admin cadastra **produtos** com preço de venda e desconto de revendedor (%). Cada revendedor pode ter um **desconto individual** que substitui o padrão dos produtos.
2. Revendedor escolhe produto e quantidade em **Comprar Keys**. O sistema calcula o total com o desconto e gera **na hora** um PIX (BR Code EMV + CRC16) com o valor exato — sem créditos.
3. Admin confirma o pagamento em **Pedidos PIX** (ou cancela). Ao confirmar, as keys são geradas e liberadas para o revendedor ver/copiar.
4. Revendedor registra a venda de uma key a um cliente (valor cobrado, forma e situação do pagamento). Isso cria a venda, o cliente e o valor a receber.
5. Quando o cliente ativa a key no loader (`/activate`), o cliente é sincronizado automaticamente com HWID, validade e último acesso.
6. Vendas diretas do admin também geram key + cliente + venda em **Vendas → Nova venda**.

> O PIX é estático (BR Code com valor): a confirmação do pagamento é feita manualmente na tela **Pedidos PIX**. A chave PIX (pública no BR Code) é configurada em **Configurações**; sem ela os pedidos ficam pendentes sem QR Code.

## Desenvolvimento

```powershell
cd "C:\Users\vieir\Documents\Projeto Padrão\panel"
npm install
npm run dev        # http://localhost:5173
npm run check      # svelte-check (0 erros)
npm run build      # gera build/ (SPA estática)
```

Admin inicial: `admin@nver.local` (senha em `C:\Users\vieir\.secrets\nver-admin-credentials.txt`).

## Deploy na Vercel

```powershell
cd "C:\Users\vieir\Documents\Projeto Padrão\panel"
npx vercel@latest deploy --prod --yes
```

Projeto Vercel `aimlock` (produção: `https://aimlock-panel.vercel.app`). As funções são
publicadas separadamente via `firebase deploy --only functions` em `firebase/`.

## Observações

- O backend de gestão fica em `firebase/functions/src/commerce.ts` (produtos, pedidos PIX, vendas, clientes, métricas e dashboards) e os helpers/BR Code em `common.ts`; keys/releases/configurações/revendedores ficam em `panel.ts`.
- Seed inicial de produtos e migração de clientes legados: `firebase/functions/scripts/seed_management.cjs`.
- Smoke test ponta a ponta (cria e limpa os dados de teste): `firebase/functions/scripts/smoke_management.cjs`.
