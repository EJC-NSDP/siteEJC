'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Beef,
  Check,
  ChevronLeft,
  Infinity as InfinityIcon,
  Lock,
  MessageCircle,
  Users,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { Fragment, useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  PessoaSearchInput,
  type PessoaSelecionada,
} from '@/components/DA/PessoaSearchInput'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { hasRole } from '@/lib/auth/permissions'
import { api } from '@/lib/axios'

type CategoriaItem = 'CARNE' | 'SOBREMESA' | 'ACOMPANHAMENTO' | 'VEGETARIANA'

interface ItemCeia {
  id: string
  nome: string
  categoria: CategoriaItem
  quantidade: number | null
  pessoasPorUnidade: number | null
  _count: { inscricoes: number }
}

interface PessoaBasic {
  id: string
  nome: string
  sobrenome: string
  apelido: string | null
  avatarUrl: string | null
}

interface ConviteItemInfo {
  id: string
  status: 'PENDENTE' | 'ACEITO' | 'RECUSADO'
  grupo: {
    id: string
    idItem: string
    capacidade: number
    itemCeia: {
      item: { nome: string; categoria: CategoriaItem }
    }
    membros: { pessoa: PessoaBasic }[]
  }
}

interface InscricaoAtual {
  idItem: string
  descricaoItem: string | null
  observacao: string | null
  createdAt: string
  idGrupo: string | null
  itemCeia: {
    item: { nome: string; categoria: CategoriaItem }
    quantidade: number | null
    pessoasPorUnidade: number | null
  }
  grupo: {
    convites: {
      id: string
      status: 'PENDENTE' | 'ACEITO' | 'RECUSADO'
      convidado: PessoaBasic
    }[]
    membros: { pessoa: PessoaBasic }[]
  } | null
}

interface Ceia {
  id: string
  ano: number
  mensagemInicial: string | null
  dataCeia: string | null
  aberto: boolean
  itens: ItemCeia[]
  inscricoes: InscricaoAtual[]
}

interface PessoaInfo {
  nome: string
  sobrenome: string
  celular: string
  apelido: string | null
}

interface CeiaResponse {
  ceia: Ceia | null
  mensagemAnterior: string | null
  pessoa: PessoaInfo | null
  convitesItem: ConviteItemInfo[]
}

export default function CeiaEncontreiroPage() {
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const isAdmin = hasRole(session?.user?.roles ?? [], 'ADMIN')
  const isBP = hasRole(session?.user?.roles ?? [], 'BP')

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [itemSelecionado, setItemSelecionado] = useState<string | null>(null)
  const [descricaoItem, setDescricaoItem] = useState('')
  const [observacao, setObservacao] = useState('')

  const [nome, setNome] = useState('')
  const [sobrenome, setSobrenome] = useState('')
  const [celular, setCelular] = useState('')
  const [apelido, setApelido] = useState('')

  const [aceitarConviteId, setAceitarConviteId] = useState<string | null>(null)
  const [convidados, setConvidados] = useState<(PessoaSelecionada | null)[]>([])
  const [conviteRejeitados, setConviteRejeitados] = useState<string[]>([])

  const { data, isLoading } = useQuery<CeiaResponse>({
    queryKey: ['ceia'],
    queryFn: async () => (await api.get('/ceia')).data,
  })

  useEffect(() => {
    if (data?.pessoa) {
      setNome(data.pessoa.nome)
      setSobrenome(data.pessoa.sobrenome)
      setCelular(data.pessoa.celular)
      setApelido(data.pessoa.apelido ?? '')
    }
  }, [data?.pessoa])

  const updatePessoa = useMutation({
    mutationFn: () =>
      api.patch('/da/pessoa', {
        nome,
        sobrenome,
        celular,
        apelido: apelido || null,
      }),
    onError: (err: unknown) =>
      toast.error(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? 'Erro ao salvar dados.',
      ),
  })

  const inscrever = useMutation({
    mutationFn: () =>
      api.post('/ceia/inscricao', {
        idCeia: ceia!.id,
        idItem: aceitarConviteId ? undefined : itemSelecionado,
        descricaoItem: descricaoItem || null,
        observacao: observacao.trim() || null,
        aceitarConviteId: aceitarConviteId ?? undefined,
        convidados: convidados
          .filter((c): c is PessoaSelecionada => c !== null)
          .map((c) => c.idPessoa),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ceia'] })
      toast.success('Inscrição confirmada! Até a Ceia 🎉')
    },
    onError: (err: unknown) =>
      toast.error(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? 'Erro ao confirmar inscrição.',
      ),
  })

  const recusarConvite = useMutation({
    mutationFn: (id: string) =>
      api.patch(`/ceia/convites/${id}`, { status: 'RECUSADO' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceia'] }),
    onError: () => toast.error('Erro ao recusar convite.'),
  })

  async function handleConfirmarPessoa() {
    await updatePessoa.mutateAsync()
    setStep(3)
  }

  async function handleConfirmar() {
    // Envia recusas dos convites não aceitos
    const paraRecusar = conviteRejeitados.filter(
      (id) => id !== aceitarConviteId,
    )
    await Promise.all(paraRecusar.map((id) => recusarConvite.mutateAsync(id)))
    await inscrever.mutateAsync()
  }

  const ceia = data?.ceia
  const jaInscrito = (ceia?.inscricoes.length ?? 0) > 0
  const inscricaoAtual = ceia?.inscricoes[0]
  const convitesItem = data?.convitesItem ?? []

  const itemAtual = ceia?.itens.find((i) => i.id === itemSelecionado)
  const acceptedConviteItemId = convitesItem.find(
    (c) => c.id === aceitarConviteId,
  )?.grupo.idItem

  const precisaDescricao =
    !aceitarConviteId &&
    (itemAtual?.categoria === 'VEGETARIANA' ||
      (itemAtual?.categoria === 'SOBREMESA' &&
        !itemAtual.nome.toLowerCase().includes('sorvete')))

  const vagasConvidar = aceitarConviteId
    ? 0
    : (itemAtual?.pessoasPorUnidade ?? 0) - 1

  function renderCard() {
    if (isLoading) {
      return (
        <Card className="w-full items-center justify-center px-3 pt-8 text-center text-zinc-700">
          <CardContent className="flex w-full flex-col gap-4">
            <p className="text-xl font-bold">Bem-vindo(a)!</p>
            <Button disabled>
              <div className="flex items-center justify-center gap-3">
                <span className="text-xl font-normal text-nowrap">
                  Carregando...
                </span>
                <div role="status">
                  <svg
                    aria-hidden="true"
                    className="fill-primary/50 inline h-8 w-8 animate-spin text-zinc-100"
                    viewBox="0 0 100 101"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                      fill="currentColor"
                    />
                    <path
                      d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                      fill="currentFill"
                    />
                  </svg>
                </div>
              </div>
            </Button>
          </CardContent>
        </Card>
      )
    }

    if (!ceia) {
      return (
        <Card className="w-full px-3 py-8 text-center text-zinc-700">
          <CardContent className="flex flex-col items-center gap-3">
            <p className="text-lg font-semibold">Ainda não há Ceia</p>
            <p className="text-sm text-zinc-500">
              A Ceia de Fim de Ano ainda não foi criada pelos BPs.
            </p>
          </CardContent>
        </Card>
      )
    }

    if (jaInscrito && inscricaoAtual) {
      const grupo = inscricaoAtual.grupo
      const membrosAceitos = grupo?.membros ?? []
      const convitesPendentes =
        grupo?.convites.filter((c) => c.status === 'PENDENTE') ?? []
      const convitesAceitos =
        grupo?.convites.filter((c) => c.status === 'ACEITO') ?? []

      return (
        <Card className="w-full px-3 py-8 text-center text-zinc-700">
          <CardContent className="flex flex-col items-center gap-5">
            <div className="flex size-12 items-center justify-center rounded-full bg-green-100">
              <Check className="size-6 text-green-600" />
            </div>
            <p className="text-lg font-semibold">Você já está inscrito!</p>

            <div className="flex w-full flex-col gap-3">
              <div className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100">
                    <Beef className="size-4 text-amber-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
                      O que vai levar
                    </p>
                    <p className="text-sm font-semibold text-zinc-700">
                      {inscricaoAtual.descricaoItem ??
                        inscricaoAtual.itemCeia.item.nome}
                    </p>
                    {inscricaoAtual.descricaoItem && (
                      <p className="text-xs text-zinc-400">
                        {inscricaoAtual.itemCeia.item.nome}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Grupo de divisão */}
              {grupo &&
                (membrosAceitos.length > 1 || convitesPendentes.length > 0) && (
                  <div className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100">
                        <Users className="size-4 text-violet-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
                          Dividindo com
                        </p>
                        <div className="mt-1 space-y-1">
                          {[
                            ...membrosAceitos,
                            ...convitesAceitos.map((c) => ({
                              pessoa: c.convidado,
                            })),
                          ]
                            .filter((m) => m.pessoa.id !== session?.user?.id)
                            .map((m) => (
                              <p
                                key={m.pessoa.id}
                                className="text-sm text-zinc-700"
                              >
                                {m.pessoa.apelido ??
                                  `${m.pessoa.nome} ${m.pessoa.sobrenome}`}
                              </p>
                            ))}
                          {convitesPendentes.map((c) => (
                            <p
                              key={c.id}
                              className="text-sm text-zinc-400 italic"
                            >
                              {c.convidado.apelido ??
                                `${c.convidado.nome} ${c.convidado.sobrenome}`}{' '}
                              (aguardando resposta)
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              {inscricaoAtual.observacao && (
                <div className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-200">
                      <MessageCircle className="size-4 text-zinc-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
                        Observação
                      </p>
                      <p className="text-sm text-zinc-700">
                        {inscricaoAtual.observacao}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="text-xs text-zinc-400">
              Inscrito em{' '}
              {new Date(inscricaoAtual.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            {ceia.dataCeia && (
              <p className="text-primary text-sm font-medium">
                Te esperamos na Ceia dia{' '}
                {new Date(ceia.dataCeia).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  timeZone: 'UTC',
                })}
                !
              </p>
            )}
            <p className="text-xs text-zinc-400">
              Para alterar seus dados, fale com um BP.
            </p>
          </CardContent>
        </Card>
      )
    }

    if (!ceia.aberto && !isAdmin && !isBP) {
      return (
        <Card className="w-full px-3 py-8 text-center text-zinc-700">
          <CardContent className="flex flex-col items-center gap-4">
            <Badge variant="secondary">
              <Lock className="mr-1 size-3" />
              Fechado
            </Badge>
            <p className="text-lg font-semibold">Formulário fechado</p>
            <p className="text-sm text-zinc-500">
              O formulário da Ceia não está aberto no momento.
            </p>
          </CardContent>
        </Card>
      )
    }

    // Step 1: mensagem inicial
    if (step === 1) {
      return (
        <Card className="w-full items-center justify-center px-3 pt-8 text-center text-zinc-700">
          <CardContent className="flex w-full flex-col gap-4">
            {ceia.mensagemInicial ? (
              <div
                className="prose prose-sm max-w-none text-left text-zinc-700"
                dangerouslySetInnerHTML={{ __html: ceia.mensagemInicial }}
              />
            ) : (
              <p className="text-xl font-bold">Bem-vindo(a) à Ceia!</p>
            )}
            <Button onClick={() => setStep(2)}>
              <span className="text-xl font-semibold text-nowrap">
                Continuar
              </span>
            </Button>
          </CardContent>
        </Card>
      )
    }

    // Step 2: confirmar dados pessoais
    if (step === 2) {
      return (
        <Card className="w-full px-3 py-6 text-zinc-700">
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <button
                className="text-zinc-400 hover:text-zinc-600"
                onClick={() => setStep(1)}
              >
                <ChevronLeft className="size-5" />
              </button>
              <p className="text-base font-medium">Confirme seus dados</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-500">Nome</label>
                <Input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-500">
                  Sobrenome
                </label>
                <Input
                  value={sobrenome}
                  onChange={(e) => setSobrenome(e.target.value)}
                  placeholder="Seu sobrenome"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-500">
                  Celular
                </label>
                <Input
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-500">
                  Como gosta de ser chamado?
                </label>
                <Input
                  value={apelido}
                  onChange={(e) => setApelido(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <Button
              className="w-full"
              disabled={
                !nome.trim() ||
                !sobrenome.trim() ||
                !celular.trim() ||
                updatePessoa.isPending
              }
              onClick={handleConfirmarPessoa}
            >
              {updatePessoa.isPending ? 'Salvando...' : 'Continuar'}
            </Button>
          </CardContent>
        </Card>
      )
    }

    // Step 4: observações + confirmar
    if (step === 4) {
      return (
        <Card className="w-full px-3 py-6 text-zinc-700">
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <button
                className="text-zinc-400 hover:text-zinc-600"
                onClick={() => setStep(3)}
              >
                <ChevronLeft className="size-5" />
              </button>
              <p className="text-base font-medium">Alguma observação?</p>
            </div>
            <p className="text-sm text-zinc-500">
              Caso tenha algo a acrescentar aos BPs fique à vontade.
            </p>
            <Textarea
              placeholder="Ex: vou chegar às 19h, tenho alergia..."
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              className="resize-none text-sm"
              rows={4}
            />
            <Button
              className="w-full"
              disabled={inscrever.isPending}
              onClick={handleConfirmar}
            >
              {inscrever.isPending
                ? 'Confirmando...'
                : 'Confirmar presença na Ceia'}
            </Button>
          </CardContent>
        </Card>
      )
    }

    // Step 3: item selection
    return (
      <Card className="w-full px-3 py-6 text-zinc-700">
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <button
              className="text-zinc-400 hover:text-zinc-600"
              onClick={() => {
                setAceitarConviteId(null)
                setItemSelecionado(null)
                setConvidados([])
                setStep(2)
              }}
            >
              <ChevronLeft className="size-5" />
            </button>
            <p className="text-base font-medium">O que você vai levar?</p>
          </div>

          {/* Convites de compartilhamento pendentes */}
          {convitesItem.length > 0 && (
            <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-medium text-zinc-700">
                Convites para compartilhar
              </p>
              <div className="space-y-2">
                {convitesItem.map((c) => {
                  const isAceito = aceitarConviteId === c.id
                  const isRecusado = conviteRejeitados.includes(c.id)
                  const inviterRaw = c.grupo.membros[0]?.pessoa
                  const inviterNome = inviterRaw
                    ? `${inviterRaw.nome} ${inviterRaw.sobrenome}${inviterRaw.apelido ? ` (${inviterRaw.apelido})` : ''}`
                    : null
                  return (
                    <div key={c.id} className="flex items-center gap-3">
                      {inviterRaw && (
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage
                            src={inviterRaw.avatarUrl ?? undefined}
                          />
                          <AvatarFallback>{inviterRaw.nome[0]}</AvatarFallback>
                        </Avatar>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-zinc-700">
                          <span className="font-medium">
                            {inviterRaw?.nome ?? '?'}
                          </span>
                          {' · '}
                          <span className="text-zinc-500">
                            {c.grupo.itemCeia.item.nome}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-400">
                          Grupo de {c.grupo.capacidade} pessoas
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          variant={isAceito ? 'default' : 'outline'}
                          onClick={() => {
                            if (isAceito) return
                            setAceitarConviteId(c.id)
                            setItemSelecionado(c.grupo.idItem)
                            setConviteRejeitados((prev) =>
                              prev.filter((id) => id !== c.id),
                            )
                            if (inviterRaw) {
                              setConvidados([
                                {
                                  idPessoa: inviterRaw.id,
                                  nome: inviterNome!,
                                  avatarUrl: inviterRaw.avatarUrl,
                                },
                              ])
                            } else {
                              setConvidados([])
                            }
                          }}
                        >
                          Aceitar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className={
                            isRecusado
                              ? 'border-red-500 bg-red-500 text-white hover:bg-red-500/90'
                              : ''
                          }
                          onClick={() => {
                            if (isAceito) {
                              setAceitarConviteId(null)
                              setItemSelecionado(null)
                              setConvidados([])
                            }
                            setConviteRejeitados((prev) => [
                              ...prev.filter((id) => id !== c.id),
                              c.id,
                            ])
                          }}
                        >
                          Recusar
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Grade de itens */}
          <div className="grid gap-2">
            {ceia.itens
              .slice()
              .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
              .map((item) => {
                const ilimitado = item.quantidade === null
                const disponiveis = ilimitado
                  ? null
                  : item.quantidade! * (item.pessoasPorUnidade ?? 1) -
                    item._count.inscricoes
                const esgotado = !ilimitado && disponiveis! <= 0
                const selecionado = itemSelecionado === item.id
                const itemPrecisaDescricao =
                  selecionado &&
                  !aceitarConviteId &&
                  (item.categoria === 'VEGETARIANA' ||
                    (item.categoria === 'SOBREMESA' &&
                      !item.nome.toLowerCase().includes('sorvete')))

                return (
                  <Fragment key={item.id}>
                    <button
                      type="button"
                      disabled={esgotado}
                      onClick={() => {
                        const newId = esgotado ? null : item.id
                        setItemSelecionado(newId)
                        if (newId !== null) {
                          // Auto-rejeitar convites de outro item
                          const toReject = convitesItem
                            .filter((c) => c.grupo.idItem !== newId)
                            .map((c) => c.id)
                          if (toReject.length > 0) {
                            setConviteRejeitados((prev) => [
                              ...prev,
                              ...toReject.filter((id) => !prev.includes(id)),
                            ])
                          }
                          // Limpar convite aceito se item mudou
                          if (
                            aceitarConviteId &&
                            newId !== acceptedConviteItemId
                          ) {
                            setAceitarConviteId(null)
                            setConvidados([])
                          }
                          // Auto-aceitar se a pessoa selecionada nos convidados já tem convite
                          if (
                            !aceitarConviteId ||
                            newId === acceptedConviteItemId
                          ) {
                            const match = convitesItem.find(
                              (c) =>
                                c.grupo.idItem === newId &&
                                convidados.some(
                                  (p) =>
                                    p?.idPessoa ===
                                    c.grupo.membros[0]?.pessoa.id,
                                ),
                            )
                            if (match) {
                              setAceitarConviteId(match.id)
                              setConviteRejeitados((prev) =>
                                prev.filter((id) => id !== match.id),
                              )
                            }
                          }
                        }
                      }}
                      className={[
                        'flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all',
                        esgotado
                          ? 'cursor-not-allowed border-zinc-200 bg-zinc-50 opacity-50'
                          : selecionado
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'cursor-pointer border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50',
                      ].join(' ')}
                    >
                      <div>
                        <p
                          className={`text-sm font-medium ${selecionado ? 'text-primary' : 'text-zinc-700'}`}
                        >
                          {item.nome}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {esgotado ? (
                            'Esgotado'
                          ) : ilimitado ? (
                            <span className="flex items-center gap-1">
                              <InfinityIcon className="size-3" /> disponível
                            </span>
                          ) : (
                            `${disponiveis} ${disponiveis !== 1 ? 'vagas disponíveis' : 'vaga disponível'}`
                          )}
                        </p>
                      </div>
                      {selecionado && (
                        <Check className="text-primary size-5 shrink-0" />
                      )}
                    </button>

                    {itemPrecisaDescricao && (
                      <Input
                        placeholder={
                          item.categoria === 'VEGETARIANA'
                            ? 'Descreva o prato vegetariano'
                            : 'Ex: Pudim, Pavê, Bolo...'
                        }
                        value={descricaoItem}
                        onChange={(e) => setDescricaoItem(e.target.value)}
                      />
                    )}

                    {selecionado && vagasConvidar > 0 && (
                      <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                        <p className="text-sm font-medium text-zinc-700">
                          Convidar para dividir?{' '}
                          <span className="font-normal text-zinc-400">
                            (opcional)
                          </span>
                        </p>
                        <div className="space-y-2">
                          {Array.from({ length: vagasConvidar }).map((_, i) => (
                            <PessoaSearchInput
                              key={i}
                              value={convidados[i] ?? null}
                              onChange={(v) => {
                                setConvidados((prev) => {
                                  const next = [...prev]
                                  next[i] = v
                                  return next
                                })
                                if (v === null && aceitarConviteId) {
                                  const id = aceitarConviteId
                                  setAceitarConviteId(null)
                                  setConviteRejeitados((prev) => [
                                    ...prev.filter((x) => x !== id),
                                    id,
                                  ])
                                }
                                if (v && !aceitarConviteId) {
                                  const match = convitesItem.find(
                                    (c) =>
                                      c.grupo.idItem === itemSelecionado &&
                                      c.grupo.membros[0]?.pessoa.id ===
                                        v.idPessoa,
                                  )
                                  if (match) {
                                    setAceitarConviteId(match.id)
                                    setConviteRejeitados((prev) =>
                                      prev.filter((id) => id !== match.id),
                                    )
                                  }
                                }
                              }}
                              excluir={[
                                session?.user?.id ?? '',
                                ...convidados
                                  .filter(
                                    (c, j): c is PessoaSelecionada =>
                                      c !== null && j !== i,
                                  )
                                  .map((c) => c.idPessoa),
                              ]}
                              placeholder={`Pessoa ${i + 2}`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </Fragment>
                )
              })}
          </div>

          <Button
            className="w-full"
            disabled={
              !aceitarConviteId &&
              (!itemSelecionado || (precisaDescricao && !descricaoItem.trim()))
            }
            onClick={() => setStep(4)}
          >
            Continuar
          </Button>
        </CardContent>
      </Card>
    )
  }

  const dataFormatada = ceia?.dataCeia
    ? new Date(ceia.dataCeia).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : null

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-4">
      <div className="text-center">
        <span className="text-4xl font-bold text-white">
          {ceia ? `Ceia ${ceia.ano}` : 'Ceia de Fim de Ano'}
        </span>
        {dataFormatada && (
          <p className="mt-1 text-lg font-medium text-white/80">
            {dataFormatada}
          </p>
        )}
      </div>
      <div className="lg:w-card w-11/12 px-0 lg:px-8">{renderCard()}</div>
    </div>
  )
}
