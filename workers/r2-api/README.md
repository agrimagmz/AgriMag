# AgriMag R2 API

Worker Cloudflare que protege uploads para o bucket R2 com Firebase Authentication + custom claim `admin: true`.

## Configuração

```bash
cd workers/r2-api
npm install
npx wrangler login
npx wrangler r2 bucket create agrimag-media
npx wrangler secret put ALLOWED_ORIGIN
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
npx wrangler secret put EMAIL_REPLY_TO
```

O `ALLOWED_ORIGIN` deve incluir as origens exactas do frontend, por exemplo `https://agrimag.pages.dev`, `https://agrimag.co.mz`, `https://www.agrimag.co.mz` e `http://localhost:5173` para desenvolvimento.

## Desenvolvimento

```bash
npm run dev
```

## Deploy

```bash
npm run deploy
```

Depois do deploy, adicionar no `.env.local` do frontend:

```env
VITE_R2_API_URL=https://agrimag-r2-api.<subdomain>.workers.dev
```

O Worker expõe:

- `GET /health`
- `GET /assets/publications/{id}/pdf/{file}`
- `GET /assets/publications/{id}/thumbnail/{file}`
- `POST /api/public/send-latest-edition` — envia por email um link validado para o PDF da edição publicada mais recente seleccionada pelo frontend.
- `PUT /api/admin/assets/{key}`
- `DELETE /api/admin/assets/{key}`

As credenciais R2 ficam apenas nos bindings do Worker. O browser nunca recebe a Access Key ou Secret Key.

## Email transacional

O envio usa a API do Resend e o domínio `agrimag.co.mz` deve estar verificado no painel do Resend antes de enviar mensagens reais. Configure:

- `RESEND_API_KEY` — secret do Resend, criado em `resend.com/api-keys`.
- `EMAIL_FROM` — remetente verificado, por exemplo `AgriMag <newsletter@agrimag.co.mz>`.
- `EMAIL_REPLY_TO` — opcional, por exemplo `agrimagmz@gmail.com`.

O frontend continua a precisar de `VITE_R2_API_URL` apontando para este Worker. O endpoint rejeita URLs que não sejam assets PDF do próprio Worker.
