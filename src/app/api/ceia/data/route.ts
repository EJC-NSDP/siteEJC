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

  const { idCeia, dataCeia } = (await request.json()) as {
    idCeia: string
    dataCeia: string | null
  }

  const ceia = await prisma.ceia.update({
    where: { id: idCeia },
    data: { dataCeia: dataCeia ? new Date(dataCeia) : null },
  })

  return NextResponse.json(ceia)
}
