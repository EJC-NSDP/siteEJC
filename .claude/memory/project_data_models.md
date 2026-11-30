---
name: project-data-models
description: Modelos Prisma, enums e relacionamentos do banco de dados PostgreSQL do site EJC
metadata:
  type: project
---

# Modelos de Dados — Site EJC

Schema em `prisma/schema.prisma`. Client gerado em `prisma/generated/` (alias `@/generated`).
Convenção: snake_case no banco, camelCase no código (via `@map`).

## Modelos Principais

### Pessoa (tabela central de usuários)
```
id, nome, sobrenome, celular, telefone?, email (unique), enderecoCep, avatarUrl?,
password?, apelido?, roles Role[] @default([ENCONTRISTA]), slug (unique),
enderecoNumero?, changePassword Boolean
```
Relações: Account[], Session[], Carro[] (motorista e carona), Carta[],
Circulo? (tioAparente, tioSecreto), Encontreiro?, Encontrista?,
Lideranca[], AvaliacaoEncontro[], InscricaoDA[], CarroDA[], ConviteVeiculoDA[], PagamentoOnibusDA[]

### Encontrista (participante de encontrão)
- Estende Pessoa via `idPessoa @id`
- Dados: endComplemento, movimentoAnterior?, observacao?, contatos (1 e 2),
  indicadoPor*, isAutofill, idStatus, idReligiao, idMoracom, idStatusPais,
  cartasFisicas, idCarroEncontro?, cepEncontro?, obsExterna*, cartasOk, familiaOk, generosaOk
- Relações: Endereco?, CarroEncontro?, DomainMoraCom, Pessoa, DomainReligiao, DomainStatusPais, DomainStatus, ResponsavelExterna?

### Encontreiro (voluntário/organizador)
- Estende Pessoa via `idPessoa @id`
- Dados: instagram?, restricaoAlimentar?, idEncontro?, idCirculo?,
  idTamanhoCamisa?, obsBanda?, observacoes?, statusMontagem?, dataNasc,
  idDisponibilidade (default NAO_PREENCHEU), fichaAtualizadaEm?
- Relações: CarroEncontro[] (responsavel), Circulo?, DomainDisponibilidade?,
  Encontro?, Pessoa, DomainTamanhoCamisa?, EquipeEncontro[], EquipeMontagem?,
  ListaPreferencia[], ResponsavelExterna[], IndicacaoEncontro[]

### Encontro (evento/encontrão)
```
id, numeroEncontro (unique), idLocal, temaEspiritual?, temaFantasia?,
numeroCirculos, dataInicio (unique), dataTema (unique), ordemCirculos,
isReceivingCartas Boolean, isReceivingAvaliacoes Boolean
```
Relações: CarroEncontro[], Circulo[], Encontreiro[], Local, EquipeEncontro[],
Palestrantes[], ResponsavelExterna[], AvaliacaoEncontro[], DiaAmizade?

### Circulo (grupo dentro do encontrão)
```
id, idCorCirculo, idTioAparente? (unique), idTioSecreto? (unique), idEncontro, nome?
```
Relações: DomainCorCirculo, Encontro, Pessoa? (tioAparente, tioSecreto), Encontreiro[]

### Carro (veículo cadastrado)
```
id, idMotorista, modeloCarro, placaCarro, lugaresCarro, observacaoMotorista, idCarona?
unique([idMotorista, placaCarro])
```

### CarroEncontro (carro em encontro específico)
```
id, idCarro, idEncontro, numeroCarro, idExterna?, observacao?
unique([idCarro, idEncontro])
```

### Carta (carta digital)
```
id, idCategoria, para, de, conteudo, createdAt, slugEncontrista, isPrinted Boolean
```

### EquipeEncontro (participação em equipe por encontro)
```
idPessoa, idEncontro, idEquipe, coordenou Boolean, fichaPreenchida Boolean
@@id([idPessoa, idEncontro])
```

### EquipeMontagem (alocação na montagem atual)
```
idEncontreiro @id, valueEquipe, coordenando Boolean
```

### ListaPreferencia (preferências de equipe)
```
idPessoa, posicao, valueEquipe
@@id([idPessoa, posicao])
```

### Lideranca (cargos de liderança anuais)
```
idPessoa, idFuncao, idDom?, idPasta?, ano
@@id([idPessoa, ano])
```

### Quadrante (imagens do quadrante)
```
value Value_Quadrante @id, label, imageUrl, modifiedAt
```

## Sistema de Avaliação (pós-encontrão)
Ver [[project_avaliacao_feature]] para detalhes completos.

### PerguntaAvaliacao
```
id, ordem, chave (unique), texto, descricao?, tipo TipoPerguntaAvaliacao,
categoria CategoriaAvaliacao, removivel Boolean, ativo Boolean
```

### AvaliacaoEncontro
```
id, idEncontro, idAutor
unique([idEncontro, idAutor])
```
Relações: Encontro, Pessoa, RespostaAvaliacao[], IndicacaoEncontro[]

### RespostaAvaliacao
```
id, idAvaliacao, idPergunta, resposta? Text, fileUrl?, fileName?
unique([idAvaliacao, idPergunta])
```

### IndicacaoEncontro (indicação de encontreiro para equipe)
```
id, idAvaliacao, idEncontreiro, equipeIndicada, avaliacao Text,
observacaoDirigente? Text, idObservadoPor?
```

## Dia da Amizade (DA)
Ver [[project_da_feature]] para detalhes completos.

### DiaAmizade
```
id, idEncontro (unique), mensagemInicial? Text, dataDA?, aberto Boolean,
organizarTransporte Boolean
```

### Item (categoria de item do churrasco)
```
id, nome, categoria CategoriaItemDA
```

### ItemDA (item em DA específico)
```
idItem, idDA, quantidade?, pessoasPorUnidade?, visivel Boolean
@@id([idItem, idDA])
```

### InscricaoDA
```
idPessoa, idDA, idItem, comoVai ComoVaiDA?, pagouOnibus Boolean,
valorPago Decimal?, pendentePagamento Boolean, idOnibusDAAnterior?,
valorPagoAnterior?, idCarroDA?, idOnibusDA?, idResponsavelBP?,
descricaoItem?, observacao?, idGrupoCarne?
@@id([idPessoa, idDA])
```

### CarroDA
```
id, idDA, idMotorista, modelo?, placa?, vagas
```

### OnibusDA
```
id, idDA, nome, vagas?, valorPorPessoa Decimal
```

### PagamentoOnibusDA (log de pagamentos — por delta)
```
id, idDA, idPessoa, idOnibusDA, valor Decimal, idUsuario
```

### ConviteVeiculoDA (convite de carona)
```
id, idDA, idMotorista, idCarroDA?, idConvidado, status StatusConviteDA,
iniciador IniciadorConviteDA
```

### GrupoCarneDA (grupo para churrasco)
```
id, idDA, idItem, capacidade
```

### ConviteCarneDA (convite para grupo de carne)
```
id, idGrupoCarne, idConvidado, status StatusConviteDA
```

## Tabelas de Domínio (referência)

| Modelo | Enum/ID | Descrição |
|--------|---------|-----------|
| DomainStatus | Value_Status | Status do encontrista |
| DomainReligiao | Value_Religiao | Religião |
| DomainMoraCom | Value_MoraCom | Com quem mora |
| DomainStatusPais | Value_StatusPais | Status dos pais |
| DomainTamanhoCamisa | Value_TamanhoCamisa | Tamanho de camisa |
| DomainCorCirculo | Int autoincrement | Cores dos círculos |
| DomainDisponibilidade | Value_Disponibilidade | Disponibilidade do encontreiro |
| DomainEquipes | String equipeValue @id | Equipes cadastradas |
| DomainDom | String value @id | Dons espirituais |
| DomainPasta | String value @id | Pastas pastorais |
| DomainFuncoes | String id @unique | Funções de liderança |
| DomainPalestras | Int @autoincrement | Palestras do encontrão |
| DomainCategoriasCartas | String id @unique | Categorias de cartas |
| DomainBairroEncontro | Int @id | Bairros do RJ para encontrão |

## Tabelas de Auth (NextAuth)
- **Account** — `@@id([provider, providerAccountId])`
- **Session** — `sessionToken @unique`
- Ambas relacionadas a `Pessoa` via `userId`

## Enums Principais

```typescript
enum Role {
  ADMIN | DIRIGENTE | BP | ENCONTREIRO | COORDENADOR | EXTERNA |
  SECRETARIA | APRESENTACAO | ENCONTRISTA | TIOEXTERNA |
  TIOSECRETO | TIOAPARENTE | RECEPCAO | BV
}

enum Value_Status {
  confirmado | confirmado_sem_sexta | desistiu | ligar |
  lista_espera | nao_atende | prox_encontro | vai_pensar | delete
}

enum Value_Disponibilidade {
  MUITO_BAIXA | BAIXA | MEDIA | ALTA | MUITO_ALTA | NAO_PREENCHEU | INDISPONIVEL
}

enum StatusEncontreiro { ATIVO | CONVIDADO_ESPECIAL | INATIVO }

enum TipoPerguntaAvaliacao { TEXTO_LONGO | INDICACOES | ARQUIVO }

enum CategoriaAvaliacao {
  SUA_EQUIPE | CANDIDATOS | O_ENCONTRAO | PARA_O_FUTURO | DIRIGENCIA | OUTROS
}

enum ComoVaiDA { DIRIGINDO | CARONA | ONIBUS }
enum StatusConviteDA { PENDENTE | ACEITO | RECUSADO }
enum IniciadorConviteDA { MOTORISTA | CARONA | DONO }
enum CategoriaItemDA { CARNE | SOBREMESA | ACOMPANHAMENTO | VEGETARIANA }

enum Value_Quadrante {
  amarelo | azul | laranja | verde | vermelho | capa_pb | capa_colorida |
  circulos_pb | circulos_colorida | equipe | carta_padre | carta_papa |
  carta_diris | qrcode
}

enum Value_Religiao {
  catolica | evangelica | espirita | matriz_africana | judaica | nao_tenho | outra
}

enum Value_MoraCom { sozinho | conjuge | familiar | amigos }
enum Value_StatusPais { sim | nao | na }
enum Value_TamanhoCamisa { p | m | g | gg | xgg | outro | pp | xg }
```

**How to apply:** Usar estes modelos para entender a estrutura de dados ao criar APIs ou consultas Prisma. Sempre seguir o padrão de mapear colunas snake_case com `@map()`.
