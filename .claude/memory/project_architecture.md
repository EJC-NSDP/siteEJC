---
name: project-architecture
description: Stack completa, padrões arquiteturais, configurações e convenções do projeto Site EJC NSDP
metadata:
  type: project
---

# Arquitetura do Site EJC NSDP

## Identidade do Projeto
- **Nome:** siteejc_v4 / EJC NSDP (Encontro de Jovens da Paróquia Nossa Senhora da Divina Providência, Jardim Botânico, RJ)
- **Versão atual:** v5.17.5 (semver)
- **Versioning:** CHANGELOG.md com entradas detalhadas por versão

## Stack Tecnológico

### Core
- **Next.js 15.4.5** — App Router, Turbopack em dev, SSR/SSG misto
- **React 19.2.4**
- **TypeScript 5+** (strict)
- **pnpm 10.30.2** — gerenciador de pacotes
- **Porta dev:** 3003

### Banco de Dados
- **PostgreSQL** (Neon) com **Prisma 7.4.1**
- Driver: `@prisma/adapter-pg` + `pg`
- Client gerado em `prisma/generated/` (alias `@/generated`)
- Schema: `prisma/schema.prisma` (55 modelos, snake_case mapeado para camelCase)

### Auth
- **NextAuth.js 4.24.13** — estratégia JWT, Credentials Provider
- Config em `src/lib/auth/auth-options.ts`
- Permissões RBAC em `src/lib/auth/permissions.ts`
- 14 Roles: ADMIN, DIRIGENTE, BP, ENCONTREIRO, COORDENADOR, EXTERNA, SECRETARIA, APRESENTACAO, ENCONTRISTA, TIOEXTERNA, TIOSECRETO, TIOAPARENTE, RECEPCAO, BV

### UI & Styling
- **Tailwind CSS v4** via `@tailwindcss/postcss@4.1.14` — configurado em `src/app/globals.css` (sem tailwind.config.ts)
- **shadcn/ui** (estilo "default", baseColor zinc, sem cssVariables) — `components.json`
- **Radix UI** primitivos acessíveis
- **Lucide React 0.536.0** — ícones
- **Dark Mode** via next-themes (strategy: class)
- **Fonte:** Nunito (Google Fonts)

### Design Tokens (globals.css @theme)
- `--color-primary: #7c3aed` (violeta)
- `--color-secondary: #fbbf24` (âmbar)
- `--color-tertiary: #3a3440` (escuro)
- `--color-gradient-primary: #582c85`
- `--color-gradient-secondary: #653db0`
- Border color base: `theme(colors.zinc.200)`

### Forms & Validação
- **React Hook Form 7.56.2** + **Zod 3.24.4** + **@hookform/resolvers 5.0.1**
- **use-mask-input 3.4.2** — masks de input
- **cmdk 1.1.1** — command palette

### Data Fetching
- **TanStack React Query 5.90.21** — `useQuery`, `useMutation`, `invalidateQueries`
- **Axios 1.9.0** — client configurado em `src/lib/axios.ts`
- Padrão: API Routes RESTful + React Query no cliente

### Upload de Mídia
- **Cloudinary 2.9.0** + **next-cloudinary 6.17.5**
- Imagens remotas permitidas: `res.cloudinary.com`
- **Sharp 0.34.1** para otimização

### Exportação de Dados
- **xlsx** (vendor custom 0.20.2) — CSV
- **docx 9.5.0** — Word
- **file-saver 2.0.5**

### Drag & Drop
- **@dnd-kit** (core 6.3.1, sortable 10.0.0, modifiers 9.0.0, utilities 3.2.2)

### Outros
- **bcryptjs 3.0.2** — hash de senha
- **date-fns 4.1.0** + **dayjs 1.11.13** — datas
- **sonner 2.0.3** — toasts
- **embla-carousel-react 8.6.0** — carousel

## Estrutura de Pastas

```
src/
├── app/                    # Next.js App Router
│   ├── (app)/              # Route group com layout Sheet (parallel routes)
│   │   ├── (geral)/        # Rotas públicas
│   │   │   └── admin/      # Rotas autenticadas por role
│   │   ├── @sheet/         # Parallel route para modais interceptados
│   │   └── layout.tsx      # Wraps tudo em <Sheet>
│   ├── api/                # API Routes RESTful
│   ├── maintenance/
│   ├── layout.tsx          # Root: Nunito font, ThemeProvider, ReactQueryProvider, NextAuthSessionProvider, TooltipProvider, Toaster
│   └── globals.css         # Tailwind v4 @theme config
│
├── components/
│   ├── ui/                 # 31 componentes shadcn/ui
│   ├── Form/               # 11 componentes de formulário
│   ├── Sidebar/            # 1 sidebar por role (7 roles)
│   ├── Table/              # 22 componentes de tabela
│   ├── Avaliacao/          # Componentes do sistema de avaliação
│   ├── DA/                 # Componentes do Dia da Amizade
│   ├── Docx/               # Geração de documentos Word
│   ├── Xls/                # Geração de planilhas
│   ├── theme/              # ThemeProvider, SwitchThemeButton
│   └── [outros]            # Header, Footer, Nav, etc.
│
├── lib/
│   ├── auth/               # NextAuth config + permissions
│   ├── providers/          # SessionProvider, ReactQueryProvider
│   ├── quadrante/          # fetchAllData para quadrante
│   ├── prisma.ts           # Singleton Prisma Client
│   ├── axios.ts            # Axios instance
│   ├── react-query.ts      # QueryClient singleton
│   └── utils.ts            # cn() = clsx + tailwind-merge
│
├── utils/                  # 27 helpers (birthday, slug, cep, cloudinary, etc.)
└── assets/                 # SVGs (LogoEJCColorido, LogoEJCVazado)
```

## Padrões Arquiteturais

### Route Groups (Next.js App Router)
- `(app)` — layout compartilhado com Sheet para parallel routes
- `(geral)` — rotas públicas
- `(loggedUser)` — rotas comuns a todos autenticados
- `(sidebar-area)` — área com sidebar por role
- `(institucional)` — páginas institucionais

### Parallel Routes
- `@sheet` para modais interceptados (drawer/sheet de detalhes)
- Ex: `/admin/dirigente/(.)info-encontreiro/[slug]` abre como sheet

### RBAC — Role-Based Access Control
- `hasRole(userRoles, required)` — verifica role exata
- `hasAccess(userRoles, area)` — verifica hierarquia da área
- Hierarquia: ADMIN e DIRIGENTE têm acesso a todas as áreas

### API Routes
- Convenção RESTful: `GET/POST` em `route.ts`, helper functions em arquivos separados
- Lógica de negócio extraída para `create-*.ts`, `get-*.ts`, `update-*.ts`
- Path: `/api/[domínio]/[recurso]/route.ts`

### Formulários
- Componentes base: `CardForm`, `TextInput`, `Combobox`, `RadioInputGroup`
- Schema Zod no mesmo arquivo da página ou formulário
- React Hook Form com `resolver: zodResolver(schema)`

### Variáveis de Ambiente
```
DATABASE_PUBLIC_URL             # PostgreSQL Neon
NEXTAUTH_URL                    # Base URL (http://localhost:3003 em dev)
NEXTAUTH_SECRET                 # JWT secret
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
NEXT_PUBLIC_CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

## Configuração Next.js (next.config.mjs)
- `serverExternalPackages: ['@prisma/adapter-pg', 'pg']`
- `eslint.ignoreDuringBuilds` em Vercel (process.env.VERCEL === '1')
- Imagens remotas: `res.cloudinary.com`
- Turbopack habilitado em dev

## Scripts npm
```bash
pnpm dev        # prisma generate + next dev --turbopack -p 3003
pnpm build      # prisma generate + eslint --fix + next build
pnpm start      # next start -p 3003
pnpm lint       # eslint src --fix
pnpm seed       # tsx prisma/seed.ts
pnpm studio     # prisma studio
```

## Path Aliases (tsconfig)
- `@/components` → `src/components`
- `@/lib` → `src/lib`
- `@/utils` → `src/utils`
- `@/generated` → `prisma/generated`
- `@/enums` → Enums Prisma gerados

## Deploy
- **Vercel** (produção)
- PostgreSQL: Neon (database na nuvem)
- Cloudinary: upload de avatares e imagens

**Why:** Projeto de gestão completa para o movimento EJC (Encontro de Jovens Cristãos) da paróquia NSDP, cobrindo desde inscrições de participantes até gestão de equipes, transporte, cartas digitais, avaliações e eventos especiais (Dia da Amizade).

**How to apply:** Seguir os padrões existentes ao criar novas funcionalidades — React Query para data fetching, shadcn/ui para componentes, Zod+RHF para formulários, Prisma para banco de dados. Manter consistência com o design system (cores primary/secondary, font Nunito, Tailwind v4).
