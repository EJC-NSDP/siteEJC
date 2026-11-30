---
name: project-da-feature
description: Modelos, APIs, páginas e regras de negócio do sistema do Dia da Amizade (DA) incluindo transporte
metadata:
  type: project
---

# Sistema do Dia da Amizade (DA)

Cada encontrão tem seu próprio DA (churrasco ao final do evento).

**Why:** Os BPs precisam organizar o que as pessoas vão levar, gerenciar transporte (carros e ônibus) e controlar pagamento do ônibus.

**How to apply:** Qualquer extensão dessa feature deve seguir as regras abaixo.

## Modelos Prisma (adicionados em out/2026)
- `DiaAmizade` — um por encontrão (`idEncontro @unique`), tem `mensagemInicial`, `aberto`, `carros CarroDA[]`, `onibus OnibusDA[]`
- `Item` — catálogo global de itens; `ItemDA` vincula item ao DA com `quantidade Int?` (null = ilimitado)
- `InscricaoDA` — chave composta `@@id([idPessoa, idDA])` — sem id separado; campos: `idItem`, `comoVai ComoVaiDA?`, `pagouOnibus Boolean`, `idCarroDA String?`, `idOnibusDA String?`
- `CarroDA` — carro de um motorista (`idMotorista → Pessoa`) para aquele DA; campos: `modelo?`, `placa?`, `vagas`
- `OnibusDA` — ônibus/van para aquele DA; campos: `nome`, `vagas Int?` (null = ilimitado)
- `ComoVaiDA` enum — `DIRIGINDO | CARONA | ONIBUS`
- `CategoriaItemDA` enum — `CARNE | SOBREMESA | ACOMPANHAMENTO | VEGETARIANA`

## Regras de negócio
- Só pode participar quem tem role `ENCONTREIRO` (ou BP/DIRIGENTE/ADMIN)
- Encontreiro escolhe **1 item** E **como vai** (DIRIGINDO/CARONA/ONIBUS) na inscrição
- Se DIRIGINDO: cria um `CarroDA` (verifica carro anterior via `Carro` model do sistema de externa)
- Se ONIBUS: fica "sem veículo alocado" até BP associar a um `OnibusDA`
- Se CARONA: fica "sem veículo alocado" até BP associar a um `CarroDA`
- BP controla pagamento do ônibus via `pagouOnibus` (toggle na página de transporte)
- BP pode mover passageiro entre ônibus e carro via PATCH `inscricoes/[idPessoa]`
- Check de disponibilidade de item: `quantidade !== null && count >= quantidade`

## Arquivos
- Schema: `prisma/schema.prisma`
- APIs: `src/app/api/da/` — route.ts, carros/, carros/[id]/, onibus/, onibus/[id]/, transporte/, inscricao/, inscricoes/[idPessoa]/, itens/, replicar/, status/, mensagem/, data/
- Páginas BP: `src/app/(app)/admin/bp/da/` — page.tsx (gestão), inscritos/, itens/, transporte/
- Página encontreiro: `src/app/(app)/admin/da/page.tsx` (form com 3 steps: mensagem → comoVai → item)
- Sidebar BP: `src/components/Sidebar/BPsSidebar/MainNavigation/index.tsx`
