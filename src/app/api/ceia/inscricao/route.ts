import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

// POST /api/ceia/inscricao — encontreiro se inscreve na ceia
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP', 'ENCONTREIRO']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const {
    idCeia,
    idItem: idItemBody,
    descricaoItem,
    observacao,
    convidados,
    aceitarConviteId,
  } = (await request.json()) as {
    idCeia: string
    idItem?: string
    descricaoItem?: string | null
    observacao?: string | null
    convidados?: string[]
    aceitarConviteId?: string
  }

  if (!idCeia)
    return NextResponse.json(
      { error: 'idCeia é obrigatório.' },
      { status: 400 },
    )

  const ceia = await prisma.ceia.findUnique({
    where: { id: idCeia },
    select: { aberto: true },
  })

  if (!ceia)
    return NextResponse.json({ error: 'Ceia não encontrada.' }, { status: 404 })
  if (!ceia.aberto && !hasRole(session.user.roles, ['ADMIN', 'BP']))
    return NextResponse.json(
      { error: 'O formulário da Ceia está fechado.' },
      { status: 403 },
    )

  const jaInscrito = await prisma.inscricaoCeia.findUnique({
    where: { idPessoa_idCeia: { idPessoa: session.user.id, idCeia } },
  })

  if (jaInscrito)
    return NextResponse.json(
      { error: 'Você já está inscrito nesta Ceia.' },
      { status: 409 },
    )

  let idItem = idItemBody ?? null
  let idGrupo: string | null = null

  // Aceitando convite de compartilhamento — obtém item e grupo do convite
  if (aceitarConviteId) {
    const convite = await prisma.conviteItemCeia.findUnique({
      where: { id: aceitarConviteId },
      include: {
        grupo: {
          select: {
            id: true,
            idItem: true,
            capacidade: true,
            _count: { select: { membros: true } },
          },
        },
      },
    })
    if (!convite || convite.idConvidado !== session.user.id)
      return NextResponse.json({ error: 'Convite inválido.' }, { status: 400 })
    if (convite.status !== 'PENDENTE')
      return NextResponse.json(
        { error: 'Este convite não está mais disponível.' },
        { status: 409 },
      )
    if (convite.grupo._count.membros >= convite.grupo.capacidade)
      return NextResponse.json(
        { error: 'O grupo está cheio.' },
        { status: 409 },
      )
    idItem = convite.grupo.idItem
    idGrupo = convite.grupo.id
  }

  if (!idItem)
    return NextResponse.json(
      { error: 'idItem é obrigatório.' },
      { status: 400 },
    )

  const itemCeia = await prisma.itemCeia.findUnique({
    where: { idItem_idCeia: { idItem, idCeia } },
    include: {
      _count: { select: { inscricoes: true } },
      item: { select: { nome: true } },
    },
  })

  if (!itemCeia)
    return NextResponse.json(
      { error: 'Item não encontrado nesta Ceia.' },
      { status: 404 },
    )

  if (!itemCeia.visivel)
    return NextResponse.json(
      { error: 'Este item não está disponível para inscrição.' },
      { status: 409 },
    )

  // Verificação de capacidade — consistente com o display (inscricoes + pending invites)
  if (!aceitarConviteId && itemCeia.quantidade !== null) {
    const vagasTotal = itemCeia.quantidade * (itemCeia.pessoasPorUnidade ?? 1)
    const pendingInvites = await prisma.conviteItemCeia.count({
      where: { status: 'PENDENTE', grupo: { idCeia, idItem } },
    })
    if (itemCeia._count.inscricoes + pendingInvites >= vagasTotal)
      return NextResponse.json(
        { error: `"${itemCeia.item.nome}" não tem mais vagas disponíveis.` },
        { status: 409 },
      )
  }

  // Cria grupo se item é compartilhável e há convidados
  if (convidados && convidados.length > 0 && !aceitarConviteId) {
    if (itemCeia.pessoasPorUnidade && itemCeia.pessoasPorUnidade > 1) {
      const grupo = await prisma.grupoItemCeia.create({
        data: { idCeia, idItem, capacidade: itemCeia.pessoasPorUnidade },
      })
      idGrupo = grupo.id
    }
  }

  const inscricao = await prisma.inscricaoCeia.create({
    data: {
      idPessoa: session.user.id,
      idCeia,
      idItem,
      descricaoItem: descricaoItem ?? null,
      observacao: observacao?.trim() || null,
      idGrupo,
    },
    include: {
      itemCeia: { include: { item: { select: { nome: true } } } },
      pessoa: { select: { nome: true, sobrenome: true, apelido: true } },
    },
  })

  // Marca convite como aceito
  if (aceitarConviteId) {
    await prisma.conviteItemCeia.update({
      where: { id: aceitarConviteId },
      data: { status: 'ACEITO' },
    })
  }

  // Cria convites para os convidados
  if (idGrupo && convidados && convidados.length > 0 && !aceitarConviteId) {
    const maxConvites = (itemCeia.pessoasPorUnidade ?? 1) - 1
    const convidadosFiltrados = convidados
      .filter((id) => id !== session.user.id)
      .slice(0, maxConvites)
    if (convidadosFiltrados.length > 0) {
      await prisma.conviteItemCeia.createMany({
        data: convidadosFiltrados.map((idConvidado) => ({
          idGrupo,
          idConvidado,
          status: 'PENDENTE' as const,
        })),
      })
    }
  }

  return NextResponse.json(inscricao, { status: 201 })
}

// PATCH /api/ceia/inscricao — atualiza inscrição (própria, ou de outro se BP/ADMIN)
export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP', 'ENCONTREIRO']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const {
    idCeia,
    idItem,
    descricaoItem,
    observacao,
    idPessoa: idPessoaBody,
  } = (await request.json()) as {
    idCeia: string
    idItem?: string
    descricaoItem?: string | null
    observacao?: string | null
    idPessoa?: string
  }

  const isBP = hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP'])
  const idPessoa = isBP && idPessoaBody ? idPessoaBody : session.user.id

  if (!idCeia)
    return NextResponse.json(
      { error: 'idCeia é obrigatório.' },
      { status: 400 },
    )

  const ceia = await prisma.ceia.findUnique({
    where: { id: idCeia },
    select: { aberto: true },
  })

  if (!ceia)
    return NextResponse.json({ error: 'Ceia não encontrada.' }, { status: 404 })
  if (!ceia.aberto && !hasRole(session.user.roles, ['ADMIN', 'BP']))
    return NextResponse.json(
      { error: 'O formulário da Ceia está fechado.' },
      { status: 403 },
    )

  const inscricaoAtual = await prisma.inscricaoCeia.findUnique({
    where: { idPessoa_idCeia: { idPessoa, idCeia } },
  })

  if (!inscricaoAtual)
    return NextResponse.json(
      { error: 'Inscrição não encontrada.' },
      { status: 404 },
    )

  if (idItem && idItem !== inscricaoAtual.idItem) {
    const itemCeia = await prisma.itemCeia.findUnique({
      where: { idItem_idCeia: { idItem, idCeia } },
      include: {
        _count: { select: { inscricoes: true } },
        item: { select: { nome: true } },
      },
    })

    if (!itemCeia)
      return NextResponse.json(
        { error: 'Item não encontrado nesta Ceia.' },
        { status: 404 },
      )

    if (!itemCeia.visivel)
      return NextResponse.json(
        { error: 'Este item não está disponível para inscrição.' },
        { status: 409 },
      )

    if (itemCeia.quantidade !== null) {
      const unidadesPorPessoa = itemCeia.pessoasPorUnidade ?? 1
      const vagasTotal = itemCeia.quantidade * unidadesPorPessoa
      if (itemCeia._count.inscricoes >= vagasTotal)
        return NextResponse.json(
          { error: `"${itemCeia.item.nome}" não tem mais vagas disponíveis.` },
          { status: 409 },
        )
    }
  }

  const inscricao = await prisma.inscricaoCeia.update({
    where: { idPessoa_idCeia: { idPessoa, idCeia } },
    data: {
      ...(idItem && { idItem }),
      ...(descricaoItem !== undefined && { descricaoItem }),
      ...(observacao !== undefined && {
        observacao: observacao?.trim() || null,
      }),
    },
  })

  return NextResponse.json(inscricao)
}

// DELETE /api/ceia/inscricao?idPessoa=...&idCeia=... — BP/ADMIN remove inscrição
export async function DELETE(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const idPessoa = searchParams.get('idPessoa')
  const idCeia = searchParams.get('idCeia')

  if (!idPessoa || !idCeia)
    return NextResponse.json(
      { error: 'idPessoa e idCeia são obrigatórios.' },
      { status: 400 },
    )

  await prisma.inscricaoCeia.deleteMany({
    where: { idCeia, idPessoa },
  })

  return NextResponse.json({ success: true })
}
