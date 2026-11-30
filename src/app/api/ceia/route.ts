import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

// GET /api/ceia — retorna a ceia mais recente + dados do usuário
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP', 'ENCONTREIRO']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const pessoaSelect = {
    id: true,
    nome: true,
    sobrenome: true,
    apelido: true,
    avatarUrl: true,
  }

  const [ceia, pessoa] = await Promise.all([
    prisma.ceia.findFirst({
      orderBy: { ano: 'desc' },
      include: {
        itens: {
          where: { visivel: true },
          orderBy: { createdAt: 'asc' },
          include: {
            item: { select: { nome: true, categoria: true } },
            _count: { select: { inscricoes: true } },
            grupos: {
              include: {
                _count: {
                  select: { convites: { where: { status: 'PENDENTE' } } },
                },
              },
            },
          },
        },
        inscricoes: {
          where: { idPessoa: session.user.id },
          select: {
            idItem: true,
            descricaoItem: true,
            observacao: true,
            createdAt: true,
            idGrupo: true,
            itemCeia: {
              include: { item: { select: { nome: true, categoria: true } } },
            },
            grupo: {
              include: {
                convites: {
                  include: { convidado: { select: pessoaSelect } },
                },
                membros: { include: { pessoa: { select: pessoaSelect } } },
              },
            },
          },
        },
      },
    }),
    prisma.pessoa.findUnique({
      where: { id: session.user.id },
      select: { nome: true, sobrenome: true, celular: true, apelido: true },
    }),
  ])

  const convitesItem = ceia
    ? await prisma.conviteItemCeia.findMany({
        where: {
          idConvidado: session.user.id,
          status: 'PENDENTE',
          grupo: { idCeia: ceia.id },
        },
        include: {
          grupo: {
            include: {
              itemCeia: {
                include: { item: { select: { nome: true, categoria: true } } },
              },
              membros: {
                include: { pessoa: { select: pessoaSelect } },
                orderBy: { createdAt: 'asc' as const },
                take: 1,
              },
            },
          },
        },
      })
    : []

  const ceiaAnterior = !ceia
    ? await prisma.ceia.findFirst({
        orderBy: { ano: 'desc' },
        select: { mensagemInicial: true },
      })
    : null

  const ceiaMapped = ceia
    ? {
        ...ceia,
        itens: ceia.itens.map((i) => {
          const pendingInvites = i.grupos.reduce(
            (sum, g) => sum + g._count.convites,
            0,
          )
          return {
            id: i.idItem,
            nome: i.item.nome,
            categoria: i.item.categoria,
            quantidade: i.quantidade,
            pessoasPorUnidade: i.pessoasPorUnidade,
            _count: { inscricoes: i._count.inscricoes + pendingInvites },
          }
        }),
      }
    : null

  return NextResponse.json({
    ceia: ceiaMapped,
    mensagemAnterior: ceiaAnterior?.mensagemInicial ?? null,
    pessoa,
    convitesItem,
  })
}

// POST /api/ceia — cria ceia para o ano atual (BP/DIRIGENTE/ADMIN)
export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const anoAtual = new Date().getFullYear()

  const existing = await prisma.ceia.findUnique({
    where: { ano: anoAtual },
    select: { id: true },
  })

  if (existing)
    return NextResponse.json(
      { error: `Ceia de ${anoAtual} já existe.` },
      { status: 409 },
    )

  const ceia = await prisma.ceia.create({ data: { ano: anoAtual } })

  return NextResponse.json(ceia, { status: 201 })
}
