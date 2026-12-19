# AgriMag

Plataforma web da AgriMag, revista e plataforma de agronegócios de Moçambique.

## Arquitetura de produção

- **Cloudflare Pages:** frontend React/Vite e deploy contínuo a partir do branch `main`.
- **Cloudflare DNS:** domínio `agrimag.co.mz` e `www.agrimag.co.mz`.
- **Cloudflare R2:** PDFs, capas e imagens no bucket `agrimag-media`.
- **Cloudflare Worker:** API `agrimag-r2-api` para uploads e eliminações autenticados.
- **Firebase Authentication:** login administrativo por email/password.
- **Cloud Firestore:** catálogo de publicações, serviços e portfólio.
- **GitHub:** código-fonte e histórico do projeto.

O Firebase Storage e o Firebase Hosting não fazem parte da arquitetura de produção.

## Desenvolvimento local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Para autenticação e Firestore, preencha as variáveis `VITE_FIREBASE_*`. Para uploads administrativos, configure também:

```env
VITE_R2_API_URL=https://agrimag-r2-api.agrimag.workers.dev
```

## Build de produção

```bash
npm run build
```

No Cloudflare Pages:

```text
Build command: npm run build
Output directory: dist
```

Consulte [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) para Authentication, Firestore, custom claim `admin` e publicação das regras.
