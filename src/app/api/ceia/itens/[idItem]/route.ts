import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

// PATCH /api/ceia/itens/[idItem]
// — com idCeia: toggle/atualiza item na ceia (ItemCeia)
// — sem idCeia: edita nome/categoria do item global
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ idItem: string }> },
) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { idItem } = await params
  const body = (await request.json()) as {
    idCeia?: string
    visivel?: boolean
    quantidade?: number | null
    pessoasPorUnidade?: number | null
    nome?: string
    categoria?: string
  }

  // Edit global item (nome/categoria)
  if (!body.idCeia) {
    const { nome, categoria } = body
    if (nome !== undefined && !nome.trim())
      return NextResponse.json(
        { error: 'Nome é obrigatório.' },
        { status: 400 },
      )
    const item = await prisma.item.update({
      where: { id: idItem },
      data: {
        ...(nome !== undefined && { nome: nome.trim() }),
        ...(categoria !== undefined && { categoria: categoria as never }),
      },
    })
    return NextResponse.json(item)
  }

  // Toggle/update ItemCeia
  const { idCeia, visivel, quantidade, pessoasPorUnidade } = body

  const existing = await prisma.itemCeia.findUnique({
    where: { idItem_idCeia: { idItem, idCeia } },
  })

  if (!existing) {
    const item = await prisma.itemCeia.create({
      data: {
        idItem,
        idCeia,
        visivel: visivel ?? true,
        quantidade: quantidade ?? null,
        pessoasPorUnidade: pessoasPorUnidade ?? null,
      },
    })
    return NextResponse.json(item)
  }

  const item = await prisma.itemCeia.update({
    where: { idItem_idCeia: { idItem, idCeia } },
    data: {
      ...(visivel !== undefined && { visivel }),
      ...(quantidade !== undefined && { quantidade }),
      ...(pessoasPorUnidade !== undefined && { pessoasPorUnidade }),
    },
  })

  return NextResponse.json(item)
}

// DELETE /api/ceia/itens/[idItem] — deleta item global
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ idItem: string }> },
) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { idItem } = await params

  const [inscricoesDA, inscricoesCeia] = await Promise.all([
    prisma.inscricaoDA.count({ where: { idItem } }),
    prisma.inscricaoCeia.count({ where: { idItem } }),
  ])

  if (inscricoesDA + inscricoesCeia > 0)
    return NextResponse.json(
      { error: 'Não é possível remover um item que já possui inscritos.' },
      { status: 409 },
    )

  await prisma.item.delete({ where: { id: idItem } })

  return new NextResponse(null, { status: 204 })
}
