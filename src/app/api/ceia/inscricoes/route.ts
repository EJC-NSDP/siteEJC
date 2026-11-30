import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

// GET /api/ceia/inscricoes?idCeia=... — lista inscrições de uma ceia (BP/DIRIGENTE/ADMIN)
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const idCeia = searchParams.get('idCeia')

  if (!idCeia)
    return NextResponse.json(
      { error: 'idCeia é obrigatório.' },
      { status: 400 },
    )

  const pessoaSelect = {
    id: true,
    nome: true,
    sobrenome: true,
    apelido: true,
    avatarUrl: true,
  }

  const inscricoes = await prisma.inscricaoCeia.findMany({
    where: { idCeia },
    include: {
      pessoa: {
        select: {
          id: true,
          nome: true,
          sobrenome: true,
          apelido: true,
          avatarUrl: true,
          celular: true,
          encontreiro: {
            select: { encontro: { select: { numeroEncontro: true } } },
          },
        },
      },
      itemCeia: {
        include: { item: { select: { nome: true, categoria: true } } },
      },
      grupo: {
        include: {
          membros: { include: { pessoa: { select: pessoaSelect } } },
          convites: {
            include: { convidado: { select: pessoaSelect } },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  })

  const result = inscricoes.map((ins) => ({
    idPessoa: ins.idPessoa,
    idCeia: ins.idCeia,
    idItem: ins.idItem,
    createdAt: ins.createdAt,
    pessoa: {
      id: ins.pessoa.id,
      nome: ins.pessoa.nome,
      sobrenome: ins.pessoa.sobrenome,
      apelido: ins.pessoa.apelido,
      avatarUrl: ins.pessoa.avatarUrl,
      celular: ins.pessoa.celular,
      numeroEJC: ins.pessoa.encontreiro?.encontro?.numeroEncontro ?? null,
    },
    item: {
      id: ins.idItem,
      nome: ins.itemCeia.item.nome,
      categoria: ins.itemCeia.item.categoria,
      quantidade: ins.itemCeia.quantidade,
      pessoasPorUnidade: ins.itemCeia.pessoasPorUnidade,
    },
    descricaoItem: ins.descricaoItem,
    observacao: ins.observacao,
    grupo: ins.grupo
      ? {
          membros: ins.grupo.membros.map((m) => ({
            id: m.pessoa.id,
            nome: m.pessoa.nome,
            sobrenome: m.pessoa.sobrenome,
            apelido: m.pessoa.apelido,
          })),
          convites: ins.grupo.convites.map((c) => ({
            id: c.id,
            status: c.status,
            convidado: {
              id: c.convidado.id,
              nome: c.convidado.nome,
              sobrenome: c.convidado.sobrenome,
              apelido: c.convidado.apelido,
            },
          })),
        }
      : null,
  }))

  return NextResponse.json(result)
}
