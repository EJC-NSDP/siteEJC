import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth/auth-options'
import { hasRole } from '@/lib/auth/permissions'
import { prisma } from '@/lib/prisma'

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(session.user.roles, ['ADMIN', 'DIRIGENTE', 'BP']))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { idCeia, aberto } = (await request.json()) as {
    idCeia: string
    aberto: boolean
  }

  if (aberto) {
    const ceia = await prisma.ceia.findUnique({
      where: { id: idCeia },
      include: { _count: { select: { itens: true } } },
    })

    if (!ceia)
      return NextResponse.json(
        { error: 'Ceia não encontrada.' },
        { status: 404 },
      )

    if (!ceia.dataCeia)
      return NextResponse.json(
        { error: 'Defina a data da Ceia antes de abrir o formulário.' },
        { status: 422 },
      )

    if (!ceia.mensagemInicial?.trim())
      return NextResponse.json(
        { error: 'Adicione uma mensagem inicial antes de abrir o formulário.' },
        { status: 422 },
      )

    if (ceia._count.itens === 0)
      return NextResponse.json(
        { error: 'Adicione pelo menos 1 item antes de abrir o formulário.' },
        { status: 422 },
      )
  }

  const ceia = await prisma.ceia.update({
    where: { id: idCeia },
    data: { aberto },
  })

  return NextResponse.json(ceia)
}
