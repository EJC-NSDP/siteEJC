---
name: project-pages-routes
description: Mapa completo de todas as páginas e rotas de API do site EJC, organizadas por role/domínio
metadata:
  type: project
---

# Páginas e Rotas de API — Site EJC

## Páginas Públicas (sem autenticação)

| Rota | Descrição |
|------|-----------|
| `/` | Home — Capa, eventos, depoimentos, mapa, missa, QuerParticipar |
| `/participe` | Inscrição de novos encontristas |
| `/login` | Login (NextAuth Credentials) |
| `/mensagem` | Página de mensagem genérica |
| `/movimento` | Institucional — sobre o movimento |
| `/espiritualidade` | Institucional — espiritualidade |
| `/paroquia` | Institucional — a paróquia |
| `/quadrante/[modo]` | Visualização pública de quadrantes (14 modos) |
| `/maintenance` | Página de manutenção |

## Área Admin — Por Role

### Comum a todos autenticados (`(loggedUser)`)
- `/admin/profile/[slug]` — Editar perfil
- `/admin/ficha-de-cadastro` — Formulário cadastral do encontreiro
- `/admin/minha-equipe` — Visualizar minha equipe
- `/admin/equipe/[value]` — Equipe específica

### APRESENTACAO
- `/admin/apresentacao/circulos` — Gerenciar círculos
- `/admin/apresentacao/(temas)` — Temas do encontro

### BP (Bem-Pastor) — Dia da Amizade
- `/admin/bp/da` — Dashboard DA
- `/admin/bp/da/itens` — Itens do churrasco
- `/admin/bp/da/transporte` — Transporte (carros/ônibus)
- `/admin/bp/da/inscritos` — Inscritos no DA
- `/admin/bp/da/pagamentos` — Histórico de pagamentos
- `/admin/bp/(pastorais)` — Listar pastorais

### COORDENADOR
- `/admin/coordenador/(sidebar-area)/avaliacao` — Avaliação de encontreiro

### DIRIGENTE (área mais completa)
- `/admin/dirigente/(sidebar-area)` — Dashboard
- `/admin/dirigente/(sidebar-area)/encontreiro/novo` — Novo encontreiro
- `/admin/dirigente/(sidebar-area)/encontreiro/[slug]/edit` — Editar encontreiro
- `/admin/dirigente/(sidebar-area)/aniversariantes` — Aniversariantes
- `/admin/dirigente/(sidebar-area)/diris-bps` — Dirigentes e BPs
- `/admin/dirigente/(sidebar-area)/diris-bps/editar-dirigentes` — Editar dirigentes
- `/admin/dirigente/(sidebar-area)/diris-bps/editar-bps` — Editar BPs
- `/admin/dirigente/(sidebar-area)/avaliacao` — Avaliações
- `/admin/dirigente/(sidebar-area)/avaliacao/perguntas` — Gerenciar perguntas
- `/admin/dirigente/(sidebar-area)/avaliacao/perguntas/nova` — Nova pergunta
- `/admin/dirigente/(sidebar-area)/historico/avaliacoes` — Histórico de avaliações
- `/admin/dirigente/(sidebar-area)/historico/encontroes` — Histórico de encontrões
- `/admin/dirigente/(sidebar-area)/historico/encontroes/[id]/edit` — Editar encontrão passado
- `/admin/dirigente/(sidebar-area)/historico/circulo` — Histórico de círculos
- `/admin/dirigente/(sidebar-area)/historico/circulo/[id]/edit` — Editar círculo passado
- `/admin/dirigente/(sidebar-area)/gerenciar-encontro/criar-encontro` — Criar encontro
- `/admin/dirigente/(sidebar-area)/gerenciar-encontro/montagem` — Montagem de equipes
- `/admin/dirigente/(sidebar-area)/gerenciar-encontro/equipes` — Gerenciar equipes
- `/admin/dirigente/(sidebar-area)/gerenciar-encontro/fechar-encontro` — Fechar encontro

### EXTERNA (equipe externa — logística)
- `/admin/externa` — Dashboard
- `/admin/externa/circulos` — Gerenciar círculos
- `/admin/externa/pendencias` — Ver pendências
- `/admin/externa/configuracoes` — Configurar (sort círculos)
- `/admin/externa/cartas` — Cartas digitais
- `/admin/externa/[slug]/edit` — Editar encontrista
- `/admin/externa/(tios externa)/tios` — Tios externos (motoristas)
- `/admin/externa/(tios externa)/carros` — Carros
- `/admin/externa/(tios externa)/carros/novo` — Novo carro
- `/admin/externa/(tios externa)/carros/[carro]/[encontro]/edit` — Editar carro
- `/admin/externa/(tios externa)/alocacao-carros` — Alocar carros

### RECEPCAO
- `/admin/recepcao` — Dashboard
- `/admin/recepcao/encontristas` — Encontristas para recepção
- `/admin/recepcao/palestrantes` — Palestrantes

### SECRETARIA
- `/admin/secretaria/encontreiros` — Encontreiros
- `/admin/secretaria/(encontristas)` — Encontristas
- `/admin/secretaria/(encontristas)/[slug]/edit` — Editar encontrista
- `/admin/secretaria/equipes` — Equipes
- `/admin/secretaria/quadrante` — Quadrante
- `/admin/secretaria/palestrantes` — Palestrantes
- `/admin/secretaria/pastorais` — Pastorais
- `/admin/secretaria/diris-bps` — Dirigentes e BPs
- `/admin/secretaria/tios-externa` — Tios externos

## Rotas de API por Domínio (~165 endpoints)

### Auth
- `POST /api/auth/[...nextauth]` — NextAuth handler
- `POST /api/auth/singin-request` — Login personalizado

### Avaliação
- `GET/POST /api/avaliacao`
- `GET/PATCH/DELETE /api/avaliacao/[id]`
- `GET /api/avaliacao/disponivel`
- `GET/POST /api/avaliacao/perguntas`
- `PATCH /api/avaliacao/status`

### Carros (encontrão)
- `GET/POST /api/carro`
- `POST /api/carro/import-carro`
- `GET /api/carro/check-placa/[placa]`
- `PUT /api/carro/[carro]/[encontro]/update`
- `PATCH /api/carro/[carro]/change-responsavel/[responsavel]`
- `DELETE /api/carro/[carro]/delete`

### Cartas
- `POST /api/carta/create-carta`
- `GET /api/carta/get-cartas-sumary`
- `PATCH /api/carta/update-carta-fisica`
- `PATCH /api/carta/update-carta-virtual`

### Círculos
- `GET/POST /api/circulo`
- `GET/PATCH /api/circulo/[id]`
- `GET /api/circulo/get-circulos-summary`

### Cloudinary
- `DELETE /api/cloudinary/delete`

### DA — Dia da Amizade (~28 endpoints)
- `GET/POST /api/da` — DA principal
- `GET/POST /api/da/inscricoes` — Inscrições
- `GET/POST /api/da/inscricao` — Inscrição individual
- `GET/POST /api/da/carros` — Carros de transporte
- `GET/POST /api/da/onibus` — Ônibus
- `GET/POST /api/da/pagamentos-onibus` — Pagamentos
- `GET/POST /api/da/itens` — Itens do churrasco
- `GET/POST /api/da/convites/veiculo` — Convites de carona
- `GET/POST /api/da/convites/carne/[id]` — Convites de carne (churrasco)
- `GET/POST /api/da/dados` — Dados gerais
- `PATCH /api/da/mensagem` — Mensagem inicial
- `PATCH /api/da/organizar-transporte` — Toggle organização transporte
- `POST /api/da/replicar` — Replicar DA
- `GET /api/da/get-da-aberto` — DA aberto atual
- `GET /api/da/bps` — BPs do DA
- `GET /api/da/pessoa` — Pessoas inscritas

### Domains (referências)
- `GET /api/domains/equipes` — Equipes
- `GET /api/domains/equipes/montagem` — Equipes para montagem
- `GET /api/domains/funcoes` — Funções de liderança
- `GET /api/domains/palestras` — Palestras
- `GET /api/domains/dons` — Dons espirituais
- `GET /api/domains/pastas` — Pastas pastorais
- `GET /api/domains/status` — Status de encontrista
- `GET /api/domains/religiao` — Religiões
- `GET /api/domains/mora_com` — Situação de moradia
- `GET /api/domains/status_pais` — Status dos pais
- `GET /api/domains/tamanho_camisa` — Tamanhos de camisa
- `GET /api/domains/disponibilidade` — Disponibilidades
- `GET /api/domains/bairrosRJ/[bairro]/zona` — Bairros RJ

### Encontreiro
- `GET/POST /api/encontreiro`
- `GET /api/encontreiro/list-all`
- `GET /api/encontreiro/search`
- `GET /api/encontreiro/montagem`
- `GET/PATCH /api/encontreiro/[id]/profile`
- `PATCH /api/encontreiro/[id]/reset-password`
- `PATCH /api/encontreiro/[id]/ficha-cadastro`
- `PATCH /api/encontreiro/[id]/change-status`
- `GET /api/encontreiro/[id]/equipe`

### Encontrista
- `GET/POST /api/encontrista`
- `PATCH /api/encontrista/update`
- `GET/PATCH /api/encontrista/[id]`
- `GET /api/encontrista/[id]/summary`
- `PATCH /api/encontrista/[id]/change-status`
- `PATCH /api/encontrista/[id]/change-circulo/[circulo]`
- `PATCH /api/encontrista/[id]/change-carro/[carro]`
- `GET /api/encontrista/check-email/[email]`
- `GET /api/encontrista/identification/[slug]`

### Encontro
- `GET/POST /api/encontro`
- `GET /api/encontro/[idEncontro]`
- `POST /api/encontro/create-encontro`
- `PATCH /api/encontro/edit-encontro`
- `PATCH /api/encontro/change-encontristas`
- `PATCH /api/encontro/change-carta-status`
- `DELETE /api/encontro/limpar-cartas`
- `DELETE /api/encontro/limpar-montagem`
- `PATCH /api/encontro/reset-roles`
- `/api/encontro/atual/[ignorar]/` — subrotas do encontro atual:
  - `get-current-encontro`, `circulos`, `temas`, `palestrantes`, `equipe/[value]`, `carros`, `pendencias`, `confirmados`, `is-open`

### Endereço/CEP
- `GET/POST /api/endereco`
- `PATCH /api/endereco/[cep]/update`

### Export (exportações)
- `GET /api/export/circulo` — Excel círculos
- `GET /api/export/carro/[id]` — Excel carro
- `GET /api/export/carta/[slug]` — DOCX cartas
- `GET /api/export/encontrista` — Excel encontristas
- `GET /api/export/montagem/encontreiros` — Excel montagem
- `GET /api/export/vigilia/encontreiros` — Excel vigília encontreiros
- `GET /api/export/vigilia/encontristas` — Excel vigília encontristas
- `GET /api/export/cozinha` — Excel cozinha
- `GET /api/export/da/carros` — Excel carros DA
- `GET /api/export/da/onibus` — Excel ônibus DA
- `GET /api/export/da/pagamentos-onibus` — Excel pagamentos DA
- `GET /api/export/da/inscritos-mini` — Excel inscritos mini DA

### Liderança
- `GET/POST /api/lideranca`
- `GET/POST /api/lideranca/[ano]/bps`
- `GET/POST /api/lideranca/[ano]/dirigentes`
- `GET/POST /api/lideranca/[ano]/pastorais`
- `GET/POST /api/lideranca/[ano]/diris-bps`

### Montagem (alocação de equipes)
- `GET/POST /api/montagem`
- `GET/POST /api/montagem/[slug]`
- `PATCH /api/montagem/alocate-equipe`
- `PATCH /api/montagem/change-coord-status`
- `GET /api/montagem/summary/[encontro]`
- `POST /api/montagem/divulgar`
- `GET/POST /api/montagem/roles`

### Pessoa
- `GET /api/pessoa`
- `GET /api/pessoa/aniversariantes`
- `GET /api/pessoa/tio-externa/[id]`
- `GET /api/pessoa/externa/[idExterna]`
- `GET /api/pessoa/id-from-slug/[slug]`

### Secretaria
- `GET/POST /api/secretaria/encontreiro`
- `GET/POST /api/secretaria/encontrista`
- `GET/PATCH /api/secretaria/equipe`
- `GET/POST /api/secretaria/quadrante/bom-pastor`
- `GET/POST /api/secretaria/quadrante/encontreiro`
- `GET/POST /api/secretaria/quadrante/encontrista`
- `GET/POST /api/secretaria/quadrante/palestrante`
- `GET/POST /api/secretaria/quadrante/pastoral`

### Outros
- `GET/POST /api/palestrantes`
- `GET /api/local`
- `GET /api/recepcao/encontristas`

**How to apply:** Usar este mapa para localizar rapidamente onde adicionar novas funcionalidades ou corrigir bugs existentes. Seguir o padrão de nomenclatura de rotas já estabelecido.
