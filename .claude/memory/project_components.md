---
name: project-components
description: Inventário de componentes React, design system, sidebars por role e padrões de UI do site EJC
metadata:
  type: project
---

# Componentes e Design System — Site EJC

## Design System

### Cores Primárias (globals.css @theme)
- `primary`: `#7c3aed` — violeta principal
- `secondary`: `#fbbf24` — âmbar/dourado
- `tertiary`: `#3a3440` — escuro quase preto
- `gradient-primary`: `#582c85`
- `gradient-secondary`: `#653db0`
- Base border: `theme(colors.zinc.200)`

### Tipografia
- **Fonte:** Nunito (Google Fonts, subset latin)
- Configurada no Root Layout

### Dimensões Customizadas
- `width-a4: 1131px`, `height-a4: 1573px` — para impressão
- `width-a5: 800px`, `height-a5: 1112px`
- `width-card: 37rem`, `width-sheet: 1131px`
- `max-width-8xl: 96rem`, `max-width-carousel: 72rem`

### shadcn/ui Config
- **Estilo:** default
- **baseColor:** zinc
- **cssVariables:** false (usa classes diretamente)
- **RSC:** true, **TSX:** true

## Componentes shadcn/ui Instalados (src/components/ui/)
accordion, alert-dialog, avatar, badge, button, card, carousel, checkbox,
collapsible, command, dialog, drawer, dropdown-menu, form, hover-card,
input, label, popover, radio-group, scroll-area, search-input, separator,
sheet, skeleton, sonner, switch, table, tabs, textarea, tooltip

## Componentes de Formulário (src/components/Form/)
- **CardForm** — container padrão de formulário
- **CardFormNewData** — variante para novos dados
- **CardFormSection** — seção dentro de form
- **Combobox** — select pesquisável (react-hook-form + cmdk)
- **DisabledInput** — input somente leitura estilizado
- **ImageUpload** — upload de imagem
- **TextInput** — input controlado com label e error
- **UploadWidgetWrapper** — wrapper CldUploadWidget (Cloudinary)
- **RadioInputGroup / RadioInputItem** — grupo de radio buttons
- **SelectInput/SelectItem** — item de select

## Componentes de Tabela (src/components/Table/)
- **SortableTableHead** — cabeçalho clicável para ordenação
- **EncontristaStatus** — badge de status do encontrista
- **EncontreiroMontagemStatus** — badge de status de montagem
- **DeleteDialog / DeleteDrawer / DeleteGenericDialog** — confirmação de exclusão
- **DeleteCarroDialog** — exclusão específica de carro
- **EmptyTableRow** — linha vazia de tabela
- **PaginationSkeleton** — skeleton de paginação
- **SelectItemAvatar / SelectItemIcon** — itens de select com avatar/ícone
- **ImportCarroButton** — botão de importar carro
- **CarroEmpty / CarroExterna** — estados vazios de carro
- **EncontristaExterna** — linha de encontrista na externa
- **CardEncontristasListEmpty / CardEncontreirosListEmpty** — empty states
- **Cartas/** — CartaCheckbox, EncontristaCartaStatus, CheckCartasVirtuaisDialog, EditCartasStatus

## Sidebars por Role (src/components/Sidebar/)
Cada sidebar tem:
- `index.tsx` — componente principal da sidebar
- `MainNavigation/index.tsx` — navegação principal

| Role | Componente |
|------|-----------|
| APRESENTACAO | ApresentacaoSidebar |
| BP | BPsSidebar |
| COORDENADOR | CoordenadorSidebar |
| DIRIGENTE | DirigenteSidebar |
| EXTERNA | ExternaSidebar |
| RECEPCAO | RecepcaoSidebar |
| SECRETARIA | SecretariaSidebar |

Componentes comuns da sidebar:
- **FooterNavigation** — rodapé da sidebar (logout, perfil)
- **NavItem** — item de navegação
- **NavItemGroup** — grupo de itens com collapse

## Componentes de Features

### Avaliação (src/components/Avaliacao/)
- **EncontroSelector** — selector de encontro para avaliação
- **NovaPerguntaForm** — formulário de nova pergunta

### DA — Dia da Amizade (src/components/DA/)
- **PessoaSearchInput** — busca de pessoa para inscrição no DA

### Exportação (src/components/Docx/ e Xls/)
- **PrintCartasEncontristaDocx** — gera DOCX de cartas
- **PrintEncontristaCarroDocx** — gera DOCX de listas por carro
- **PrintEncontristasRecepcaoXls** — gera Excel para recepção

### Depoimentos (src/components/Testimonials/)
- **TestimonialsSlider** — carrossel de depoimentos (embla-carousel)

### Outros
- **Header / Footer** — layout público
- **Nav / NavItem** — navegação pública
- **LoadingSpiner / CardLoading** — estados de loading
- **AvatarGroup** — grupo de avatares
- **MultiStep / MultiStepGeneral** — formulário multi-etapa
- **TwoRowInput** — input com dois campos
- **intercepted-sheet-content** — conteúdo do sheet interceptado (parallel route)

## Assets (src/assets/)
- **LogoEJCColorido.tsx** — logo SVG colorida
- **LogoEJCVazado.tsx** — logo SVG vazada (outline)

## Providers (src/lib/providers/)
- **NextAuthSessionProvider** — wraps SessionProvider do NextAuth
- **ReactQueryProvider** — wraps QueryClientProvider com estado do client

## Padrões de Uso

### Adicionar novo componente shadcn/ui
```bash
pnpm dlx shadcn@latest add [componente]
```

### Padrão de Toast
```typescript
import { toast } from 'sonner'
toast.success('Mensagem')
toast.error('Erro')
```

### Padrão de Loading
Usar `<Skeleton>` do shadcn/ui ou `<CardLoading>` customizado.

### cn() — merge de classes
```typescript
import { cn } from '@/lib/utils'
// usa clsx + tailwind-merge
```

**How to apply:** Usar componentes existentes antes de criar novos. Para formulários, sempre usar CardForm + TextInput + React Hook Form + Zod. Para tabelas, usar os componentes Table do shadcn/ui com SortableTableHead. Para ações destrutivas, usar DeleteDialog ou DeleteDrawer.
