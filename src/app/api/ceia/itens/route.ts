import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

// GET /api/ceia/itens — lista itens globais com status na ceia mais recente
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const ceiaAtual = await prisma.ceia.findFirst({
    orderBy: { ano: 'desc' },
    select: { id: true },
  })

  const itens = await prisma.item.findMany({
    orderBy: { nome: 'asc' },
    where: {
      OR: [{ itensDA: { none: {} } }, { itensCeia: { some: {} } }],
    },
    include: {
      itensCeia: {
        include: {
          _count: { select: { inscricoes: true } },
          ceia: { select: { ano: true } },
        },
      },
    },
  })

  const result = itens.map((item) => {
    const emCeiaAtual = ceiaAtual
      ? item.itensCeia.find((i) => i.idCeia === ceiaAtual.id)
      : undefined

    const ultimoItemCeia = item.itensCeia
      .filter((i) => i.idCeia !== ceiaAtual?.id)
      .sort((a, b) => b.ceia.ano - a.ceia.ano)[0]

    const itemInvisivel = emCeiaAtual && !emCeiaAtual.visivel
    const ultimaQuantidade = itemInvisivel
      ? emCeiaAtual.quantidade
      : (ultimoItemCeia?.quantidade ?? 1)
    const ultimaPessoasPorUnidade = itemInvisivel
      ? emCeiaAtual.pessoasPorUnidade
      : (ultimoItemCeia?.pessoasPorUnidade ?? null)

    return {
      id: item.id,
      nome: item.nome,
      categoria: item.categoria,
      naCeiaAtual: !!emCeiaAtual && emCeiaAtual.visivel,
      quantidade: emCeiaAtual?.quantidade ?? null,
      pessoasPorUnidade: emCeiaAtual?.pessoasPorUnidade ?? null,
      inscricoesCount: emCeiaAtual?._count.inscricoes ?? 0,
      ultimaQuantidade,
      ultimaPessoasPorUnidade,
      ultimaCeia: ultimoItemCeia ? { ano: ultimoItemCeia.ceia.ano } : null,
    }
  })

  return NextResponse.json(result)
}

// POST /api/ceia/itens — cria novo item global e opcionalmente adiciona à ceia atual
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { nome, categoria } = (await request.json()) as {
    nome: string
    categoria: string
  }

  if (!nome?.trim())
    return NextResponse.json({ error: 'Nome é obrigatório.' }, { status: 400 })
  if (!categoria)
    return NextResponse.json(
      { error: 'Categoria é obrigatória.' },
      { status: 400 },
    )

  const item = await prisma.item.create({
    data: { nome: nome.trim(), categoria: categoria as never },
  })

  return NextResponse.json(item, { status: 201 })
}
