import { prisma } from '@/lib/prisma'

export async function getCeiaAberta(): Promise<boolean> {
  const ceia = await prisma.ceia.findFirst({
    orderBy: { ano: 'desc' },
    select: { aberto: true },
  })
  return ceia?.aberto ?? false
}
