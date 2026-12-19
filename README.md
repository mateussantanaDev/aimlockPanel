# AIMLOCK Panel — SvelteKit (Vercel)

Painel administrativo e portal de revendedores do projeto AIMLOCK, consumindo as
Cloud Functions callable do Firebase (`precision-b22d5`, região `us-central1`).

## Stack

- SvelteKit 3 / Svelte 5 (runes) + TypeScript
- Tailwind CSS 4
- `@sveltejs/adapter-static` (SPA estática; saída em `build/`)
- Firebase JS SDK (Auth + Functions callable)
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
- `/` — dashboard (contadores de keys, revendedores, release atual, ativações recentes)
- `/keys` — gerar keys (lote 1–100, SKU/duração/notas), copiar/CSV (exibidas uma única vez),
  listar/buscar/filtrar, revogar/reativar, resetar HWID, alterar validade, excluir
- `/resellers` — criar/atualizar revendedor (senha exibida uma única vez), créditos,
  tabela de preços JSON, limites, ativar/desativar, ajustar créditos
- `/releases` — listar releases/hashes, enviar nova release (driver, cheat, iqvw64e) via URLs
  assinadas, finalizar e publicar a release atual
- `/activations` — logs de ativação
- `/audit` — auditoria de ações
- `/settings` — manutenção, versão mínima do loader, mensagem

### Revendedor (`role=reseller`)
- `/` — dashboard (créditos e contadores)
- `/my-keys` — gerar keys com débito de créditos, copiar/CSV, listar, revogar, resetar HWID
- `/account` — alterar senha

Acesso sem login mostra a tela de login; o layout valida a sessão via `whoami` e exibe a
navegação conforme o custom claim `role`.

## Desenvolvimento

```powershell
cd aimlockPanel
npm install
npm run dev        # http://localhost:5173
npm run check      # svelte-check
npm run build      # gera build/ (SPA estática)
```

As credenciais do admin não são versionadas; mantenha-as em local seguro fora do repositório.

## Deploy na Vercel

1. Importar a pasta `panel/` (ou repositório) na Vercel.
2. Framework preset: SvelteKit; Build Command `npm run build`; Output Directory `build`
   (já configurado em `vercel.json`).
3. Configurar as variáveis públicas acima em Production/Preview.
4. Após o deploy, adicionar o domínio da Vercel em Firebase Console →
   Authentication → Settings → Authorized domains.
5. Testar login admin e as telas.

## Observações

- O upload de novas releases (driver/cheat/iqvw64e) pode ser feito pela própria página
  `/releases` (URLs assinadas de upload + finalização + publicação).
- Keys são armazenadas apenas como SHA-256 + pepper; o texto puro aparece uma única vez
  na geração.
- Nenhum segredo do Firebase Admin deve ser colocado na Vercel ou neste frontend.
