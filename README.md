# Mordidela Burger & Grill — site + cardápio digital

Landing page institucional + cardápio digital com carrinho e **sistema de pedidos online**: o cliente faz o pedido no site, o pedido é gravado no banco de dados e aparece na hora no **painel administrativo** (`/admin`), onde a loja confirma, prepara, despacha e conclui. O cliente acompanha o andamento em `/pedido/<código>`.

**Stack:** React 19 · TypeScript · Tailwind CSS 3 · Lucide Icons · Vite · **Supabase** (Postgres, Auth, Realtime, Storage).

## Sistema de pedidos e painel

| Parte | Onde |
| --- | --- |
| Banco: tabelas, segurança (RLS), regras de status, cálculo do pedido, relatórios | `supabase/migrations/20261203000000_sistema_pedidos.sql` |
| Importação do cardápio que estava no código | `supabase/seed.sql` (gerado por `node --experimental-strip-types scripts/gerar-seed.ts`) |
| Testes do banco (segurança e fluxo) | `supabase/tests/seguranca_e_fluxo.sql` |
| Painel administrativo | `src/admin/` (login, visão geral, pedidos em etapas/lista, cardápio, relatórios, configurações) |
| Acompanhamento do pedido pelo cliente | `src/tracking/TrackingPage.tsx` |
| Conexão com o Supabase | `src/lib/supabase.ts`, `src/lib/backend/` |

### Como funciona a segurança

- O navegador só tem a chave **pública** (publishable/anon). Quem protege os dados são as regras RLS do banco.
- Visitantes só **leem** o cardápio ativo e as configurações da loja, e só **criam** pedidos pela função `place_order`, que **recalcula todos os preços no servidor**, confere loja aberta, produto disponível, adicionais válidos, pedido mínimo e evita pedido duplicado.
- Pedidos, clientes e relatórios só são visíveis para usuários cadastrados na tabela `admins`. O administrador só pode mudar o **status** (e o motivo de cancelamento), nunca os valores.
- Mudanças de status seguem regras no banco (não volta mais de uma etapa, cancelado é final, retirada não passa por "saiu para entrega") e ficam no histórico com quem alterou.
- **Reforço de segurança (dez/2026, `supabase/migrations/20261209000000_seguranca.sql`):** limite de pedidos por aparelho/IP (6 a cada 10 min), por telefone (5 a cada 10 min) e geral (40 a cada 5 min); tamanho máximo do pedido; verificação em duas etapas (código no celular) para o painel; fotos só em WebP de até 3 MB com nome gerado pelo painel; links e textos do painel com formato e tamanho limitados; funções novas não ficam públicas por padrão; link de acompanhamento expira em 30 dias. Testes: `supabase/tests/seguranca_reforco.sql`.
- **Cabeçalhos de segurança** (CSP, HSTS, anti-clickjacking etc.) em `vercel.json` (Vercel) e `public/_headers` (Netlify/Cloudflare). Se trocar o projeto Supabase não precisa mexer (a CSP libera `*.supabase.co`); se adicionar outro serviço externo (ex.: Google Analytics), inclua o domínio na CSP.
- **Painel:** freio após 5 senhas erradas, mensagem que não revela se o e-mail existe, tela obrigatória de senha nova no link "Esqueci minha senha" (mínimo 12 caracteres), verificação em duas etapas e "Sair de todos os aparelhos" em Configurações > Segurança da conta.

### Configurações de segurança no painel do Supabase (fazer uma vez)

1. **Authentication > Sign In / Providers:** desligue *Allow new users to sign up* (hoje está LIGADO: qualquer pessoa consegue criar conta; ela não acessa nada, mas não deveria existir).
2. **Authentication > Sign In / Providers > Email:** *Minimum password length* = 12 e *Password requirements* = letras e números. Se o plano permitir, ligue *Prevent use of leaked passwords*.
3. **Authentication > URL Configuration:** *Site URL* = endereço oficial do site; em *Redirect URLs* deixe só `https://SEU-DOMINIO/admin`.
4. **Authentication > Multi-Factor:** deixe o TOTP (aplicativo autenticador) habilitado e ative a verificação em duas etapas no painel da loja (Configurações > Segurança da conta).
5. **Project Settings > API Keys:** nunca coloque a chave *secret* / *service_role* no site, no `.env` do site ou na Vercel. O site só usa a *publishable*.

### Instalar em um projeto Supabase novo

1. SQL Editor: rode as migrações em ordem (pasta `supabase/migrations`) e depois o `seed.sql`.
2. Authentication > Users > Add user (marque *Auto Confirm User*) e rode `select public.make_admin('email@do-dono.com', 'Nome');`.
3. Authentication > Sign In / Providers: desligue *Allow new users to sign up*.
4. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Na hospedagem (Vercel/Netlify), cadastre as mesmas duas variáveis.
5. A hospedagem precisa mandar todas as rotas para `index.html` (já configurado em `vercel.json` e `public/_redirects`).

Sem as variáveis do Supabase, o site volta ao modo antigo: pedido só pelo WhatsApp.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento em http://localhost:5173
npm run build     # gera /dist para publicar (qualquer hospedagem estática: Vercel, Netlify, Hostinger…)
npm run preview   # testa o build
```

## Onde editar

Com o Supabase ligado, **cardápio, preços, fotos, horários, taxa, pedido mínimo e formas de pagamento são editados no painel** (`/admin`). Os arquivos de `src/data/static/` ficam só como reserva para o modo sem banco e como fonte da importação inicial.

Textos institucionais continuam no código:

| O quê | Arquivo |
| --- | --- |
| Nome, logo, foto do hero, WhatsApp, Instagram, endereço, horários, delivery, taxa, pedido mínimo, formas de pagamento | `src/data/static/store.ts` (modo sem banco) |
| Categorias, produtos, preços, fotos, ingredientes, adicionais, ingredientes removíveis, disponibilidade, destaques, combos | `src/data/static/menu.ts` (modo sem banco) |
| História da marca, fotos do salão, galeria, avaliações, perguntas frequentes | `src/data/content.ts` |
| Links do menu | `src/data/navigation.ts` |

### Dados provisórios

Nada foi inventado. Tudo que ainda não foi informado pela Mordidela está marcado:

- Cardápio: copiado do cardápio online oficial da unidade (mordidelanovafriburgo.com.br, Brendi) em 02/12/2026. Fotos vêm do CDN da Brendi; baixe e salve localmente para não depender dele. Adicionais com preço ainda não cadastrados.
- `paymentMethods` com `provisional: true` → selo "Formas provisórias" no checkout.
- `delivery.fee: null` → "taxa a confirmar" (não soma no total).
- `logo`, `heroImage`, `about.story`, `about.photos`, `gallery`, `reviews` vazios → espaços reservados identificados.
- `whatsapp.number` → **confirmar número oficial para pedidos**.
- `siteUrl` / URLs em `index.html` (canonical, Open Graph, JSON-LD, robots, sitemap) → confirmar domínio.

### Fotos

Coloque as imagens em `public/images/…` em **WebP** (ou AVIF), ~1200 px no lado maior para produtos e ~1600 px para o hero, e referencie pelo caminho:

```ts
image: { src: '/images/produtos/classico.webp', alt: 'Hambúrguer Clássico com queijo derretido', width: 1200, height: 900 }
```

As imagens já usam `loading="lazy"` (exceto a principal). Crie também `public/og-image.jpg` (1200×630) para o compartilhamento em redes sociais.

### Personalização de produtos

```ts
optionGroups: [
  { id: 'ponto', name: 'Ponto da carne', type: 'single', required: true, options: [{ id: 'mal', name: 'Mal passado', price: 0 }] },
  { id: 'extras', name: 'Adicionais', type: 'multiple', max: 5, options: [{ id: 'bacon', name: 'Bacon', price: 5 }] },
],
removableIngredients: ['Cebola', 'Picles'],
```

O preço do item é recalculado automaticamente (preço base + adicionais) × quantidade.

## Estrutura

```
src/
  data/        dados da loja, cardápio e conteúdo (fonte única)
  types/       tipos do cardápio (contrato para futuro painel/banco de dados)
  lib/         regras puras: preços, checkout/validação, WhatsApp, horários, busca, formatação
  context/     estado do carrinho (com persistência local) e da interface
  hooks/       diálogo acessível, trava de rolagem, animação de entrada
  components/
    intro/     abertura curta (faixa vermelha + logo, ~1,6s)
    layout/    cabeçalho, rodapé, botões flutuantes, política de privacidade
    menu/      cardápio, linha de produto, modal de personalização
    cart/      carrinho, checkout, confirmação de envio
    sections/  seções da landing page
    ui/        componentes base
```

### Preparado para painel administrativo

Os componentes só leem `categories`, `products` e `store` com os tipos de `src/types/menu.ts`. Para migrar para banco de dados/API, basta substituir os arquivos de `src/data/` por uma busca que devolva os mesmos formatos. O carrinho salva apenas IDs e recalcula preços do cardápio atual, então mudanças de preço ou produtos removidos são refletidos automaticamente.
