---
name: project-avaliacao-feature
description: Sistema de avaliação de coordenadores pós-encontrão — modelos, APIs e páginas implementados
metadata:
  type: project
---

Sistema de avaliação de coordenadores implementado. **Why:** digitalizar o Google Forms de avaliação pós-encontrão direto no site. **How to apply:** referências abaixo para qualquer manutenção futura.

## Banco (Prisma)
- 4 novos models: `PerguntaAvaliacao`, `AvaliacaoEncontro`, `RespostaAvaliacao`, `IndicacaoEncontro`
- 1 novo enum: `TipoPerguntaAvaliacao` (TEXTO_LONGO | INDICACOES | ARQUIVO)
- Aplicado via `prisma db push` (banco tinha drift — coluna `ficha_atualizada_em` não estava no histórico)
- Seed inicial: `prisma/seed-perguntas.ts` (7 perguntas já inseridas)

## APIs
- `GET/POST /api/avaliacao` — listar (DIRIGENTE/ADMIN) e submeter (COORDENADOR+)
- `GET /api/avaliacao/[id]` — detalhe
- `GET /api/avaliacao/disponivel` — verifica se janela está aberta (encontro ativo + 3 dias)
- `GET/PUT /api/avaliacao/perguntas` — listar e editar perguntas
- `GET /api/encontreiro/search?q=` — typeahead para indicações

## Páginas
- `/admin/coordenador/avaliacao` — form de envio (COORDENADOR/DIRIGENTE/ADMIN)
- `/admin/dirigente/avaliacao` — lista de respostas
- `/admin/dirigente/avaliacao/perguntas` — editor de perguntas

## Regras de negócio
- Avaliação disponível 3 dias após `dataInicio` do encontro ativo (`DIAS_APOS_INICIO = 3`)
- Um envio por coordenador por encontro (@@unique([idEncontro, idAutor]))
- Perguntas `candidatos` e `dicas_futuros` têm `removivel: false` (não podem ser excluídas)
- Upload de arquivo via Cloudinary, pasta `dicas-coordenadores`, resource_type raw

## Componentes criados
- `src/components/Avaliacao/AvaliacaoForm.tsx`
- `src/components/Avaliacao/IndicacaoInput.tsx`
- `src/components/Avaliacao/AvaliacaoList.tsx`
- `src/components/Avaliacao/PerguntasEditor.tsx`
- `src/components/Sidebar/CoordenadorSidebar/`
