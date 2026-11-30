'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Clock,
  MessageCircle,
  Pencil,
  Search,
  SearchX,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { EmptyTableRow } from '@/components/Table/EmptyTableRow'
import { Pagination } from '@/components/Table/Pagination'
import { PaginationSkeleton } from '@/components/Table/PaginationSkeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SearchInput } from '@/components/ui/search-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/axios'

type CategoriaItem = 'CARNE' | 'SOBREMESA' | 'ACOMPANHAMENTO' | 'VEGETARIANA'

const CATEGORIA_STYLE: Record<CategoriaItem, string> = {
  CARNE: 'bg-red-100 text-red-700',
  SOBREMESA: 'bg-yellow-100 text-yellow-700',
  ACOMPANHAMENTO: 'bg-blue-100 text-blue-700',
  VEGETARIANA: 'bg-green-100 text-green-700',
}

const CATEGORIA_LABEL: Record<CategoriaItem, string> = {
  CARNE: 'Carne',
  SOBREMESA: 'Sobremesa',
  ACOMPANHAMENTO: 'Acompanhamento',
  VEGETARIANA: 'Vegetariana',
}

interface PessoaBasic {
  id: string
  nome: string
  sobrenome: string
  apelido: string | null
}

interface InscricaoCeia {
  idPessoa: string
  idCeia: string
  idItem: string
  createdAt: string
  pessoa: {
    id: string
    nome: string
    sobrenome: string
    apelido: string | null
    avatarUrl: string | null
    celular: string
    numeroEJC: number | null
  }
  item: {
    id: string
    nome: string
    categoria: CategoriaItem
    quantidade: number | null
    pessoasPorUnidade: number | null
  }
  descricaoItem: string | null
  observacao: string | null
  grupo: {
    membros: PessoaBasic[]
    convites: {
      id: string
      status: 'PENDENTE' | 'ACEITO' | 'RECUSADO'
      convidado: PessoaBasic
    }[]
  } | null
}

interface CeiaResponse {
  ceia: {
    id: string
    ano: number
    dataCeia: string | null
    itens: { id: string; nome: string }[]
  } | null
}

export default function CeiaInscritosPage() {
  const queryClient = useQueryClient()

  const [busca, setBusca] = useState('')
  const [buscaAtiva, setBuscaAtiva] = useState('')
  const [filtroItem, setFiltroItem] = useState('todos')
  const [pageIndex, setPageIndex] = useState(1)
  const perPage = 25
  const [modalEdicao, setModalEdicao] = useState<InscricaoCeia | null>(null)
  const [modalItemId, setModalItemId] = useState('')
  const [modalObservacao, setModalObservacao] = useState('')

  const { data: ceiaData, isLoading: ceiaLoading } = useQuery<CeiaResponse>({
    queryKey: ['ceia'],
    queryFn: async () => (await api.get('/ceia')).data,
  })

  const ceia = ceiaData?.ceia

  const { data: inscricoes, isLoading: inscritosLoading } = useQuery<
    InscricaoCeia[]
  >({
    queryKey: ['ceia-inscricoes', ceia?.id],
    queryFn: async () =>
      (await api.get(`/ceia/inscricoes?idCeia=${ceia!.id}`)).data,
    enabled: !!ceia,
    refetchInterval: 30000,
  })

  const { data: itensDisp } = useQuery<{ id: string; nome: string }[]>({
    queryKey: ['ceia-itens-disponiveis', ceia?.id],
    queryFn: async () => {
      const data = await api.get('/ceia/itens')
      return (data.data as { id: string; nome: string; naCeiaAtual: boolean }[])
        .filter((i) => i.naCeiaAtual)
        .map((i) => ({ id: i.id, nome: i.nome }))
    },
    enabled: !!ceia,
  })

  const salvarEdicao = useMutation({
    mutationFn: ({
      idPessoa,
      idItem,
      observacao,
    }: {
      idPessoa: string
      idItem: string
      observacao: string
    }) =>
      api.patch('/ceia/inscricao', {
        idCeia: ceia!.id,
        idPessoa,
        idItem,
        observacao: observacao.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['ceia-inscricoes', ceia?.id],
      })
      setModalEdicao(null)
      toast.success('Inscrição atualizada.')
    },
    onError: (err: unknown) =>
      toast.error(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? 'Erro ao atualizar.',
      ),
  })

  const removerInscricao = useMutation({
    mutationFn: (idPessoa: string) =>
      api.delete(`/ceia/inscricao?idPessoa=${idPessoa}&idCeia=${ceia!.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['ceia-inscricoes', ceia?.id],
      })
      toast.success('Inscrição removida.')
    },
    onError: () => toast.error('Erro ao remover inscrição.'),
  })

  const isLoading = ceiaLoading || inscritosLoading

  function formatNome(p: PessoaBasic) {
    return p.apelido ?? `${p.nome} ${p.sobrenome}`
  }

  const inscricoesFiltradas = (inscricoes ?? []).filter((ins) => {
    const nome = ins.pessoa.apelido
      ? `${ins.pessoa.apelido} ${ins.pessoa.nome}`
      : `${ins.pessoa.nome} ${ins.pessoa.sobrenome}`
    const matchBusca = nome.toLowerCase().includes(buscaAtiva.toLowerCase())
    const matchItem = filtroItem === 'todos' || ins.idItem === filtroItem
    return matchBusca && matchItem
  })

  const inscricoesPaginadas = inscricoesFiltradas.slice(
    (pageIndex - 1) * perPage,
    pageIndex * perPage,
  )

  function handleBuscar() {
    setBuscaAtiva(busca)
    setPageIndex(1)
  }
  function handleLimpar() {
    setBusca('')
    setBuscaAtiva('')
    setFiltroItem('todos')
    setPageIndex(1)
  }

  return (
    <div className="h-full w-full">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
        <div>
          <h1 className="text-tertiary text-2xl font-bold">
            Inscritos na Ceia
          </h1>
          <span className="text-base font-normal text-zinc-500">
            Acompanhe as inscrições e o que cada um vai levar
          </span>
        </div>
        {!isLoading && inscricoes && (
          <div className="w-full rounded-xl bg-white px-4 py-2 shadow-sm sm:w-auto">
            <p className="font-bold text-nowrap text-zinc-700">
              <span className="text-2xl">{inscricoesFiltradas.length}</span>{' '}
              <span className="text-sm font-normal text-zinc-400">
                {inscricoesFiltradas.length === 1 ? 'inscrito' : 'inscritos'}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-2 pb-4 sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap">
        <div className="w-full lg:flex-1">
          <SearchInput
            placeholder="Nome do inscrito..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleBuscar()}
          />
        </div>
        {ceia && (itensDisp ?? []).length > 0 && (
          <Select value={filtroItem} onValueChange={setFiltroItem}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os itens</SelectItem>
              {(itensDisp ?? []).map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={handleBuscar}
          >
            <Search className="mr-2 h-4 w-4" />
            Buscar
          </Button>
          <Button
            variant="destructive"
            className="w-full sm:w-auto"
            onClick={handleLimpar}
          >
            <SearchX className="mr-2 h-4 w-4" />
            Limpar
          </Button>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto bg-transparent">
        <Table className="min-w-[560px] text-xs">
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[160px] rounded-tl-xl pl-4">
                Nome
              </TableHead>
              <TableHead className="text-nowrap">Telefone</TableHead>
              <TableHead className="text-nowrap">O que vai levar</TableHead>
              <TableHead className="text-nowrap">Dividindo com</TableHead>
              <TableHead className="w-20 rounded-tr-xl">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-transparent">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="bg-white">
                  <TableCell className="pl-4">
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-12" />
                  </TableCell>
                </TableRow>
              ))}

            {!isLoading && inscricoesFiltradas.length === 0 && (
              <EmptyTableRow
                colspan={5}
                content={
                  inscricoes?.length === 0
                    ? 'Nenhum inscrito ainda.'
                    : 'Nenhum resultado para a busca.'
                }
              />
            )}

            {!isLoading &&
              ceia &&
              inscricoesPaginadas.map((ins) => {
                const nomePessoa = ins.pessoa.apelido
                  ? `${ins.pessoa.apelido} (${ins.pessoa.nome})`
                  : `${ins.pessoa.nome} ${ins.pessoa.sobrenome}`
                return (
                  <TableRow key={ins.idPessoa} className="bg-white">
                    {/* Nome */}
                    <TableCell className="pl-4">
                      <p className="text-sm font-medium text-zinc-700">
                        {nomePessoa}
                      </p>
                      {ins.pessoa.numeroEJC && (
                        <p className="text-zinc-400">
                          {ins.pessoa.numeroEJC}º EJC
                        </p>
                      )}
                    </TableCell>

                    {/* Telefone */}
                    <TableCell className="text-nowrap text-zinc-600">
                      {ins.pessoa.celular}
                    </TableCell>

                    {/* Item */}
                    <TableCell className="text-zinc-600">
                      <div>
                        <span>
                          {ins.descricaoItem
                            ? `${ins.descricaoItem} (${ins.item.nome})`
                            : ins.item.nome}
                        </span>
                        <span
                          className={`ml-2 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ${CATEGORIA_STYLE[ins.item.categoria]}`}
                        >
                          {CATEGORIA_LABEL[ins.item.categoria]}
                        </span>
                      </div>
                    </TableCell>

                    {/* Dividindo com */}
                    <TableCell className="text-zinc-600">
                      {ins.grupo ? (
                        (() => {
                          const outrosMembros = ins.grupo.membros.filter(
                            (m) => m.id !== ins.idPessoa,
                          )
                          const pendentes = ins.grupo.convites.filter(
                            (c) => c.status === 'PENDENTE',
                          )
                          const recusados = ins.grupo.convites.filter(
                            (c) => c.status === 'RECUSADO',
                          )
                          const temAlgo =
                            outrosMembros.length > 0 ||
                            pendentes.length > 0 ||
                            recusados.length > 0
                          if (!temAlgo)
                            return <span className="text-zinc-300">—</span>
                          return (
                            <div className="space-y-0.5">
                              {outrosMembros.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex items-center gap-1 text-xs"
                                >
                                  <Check className="size-3 shrink-0 text-green-500" />
                                  <span className="text-zinc-700">
                                    {formatNome(m)}
                                  </span>
                                </div>
                              ))}
                              {pendentes.map((c) => (
                                <div
                                  key={c.id}
                                  className="flex items-center gap-1 text-xs"
                                >
                                  <Clock className="size-3 shrink-0 text-amber-400" />
                                  <span className="text-zinc-400 italic">
                                    {formatNome(c.convidado)}
                                  </span>
                                </div>
                              ))}
                              {recusados.map((c) => (
                                <div
                                  key={c.id}
                                  className="flex items-center gap-1 text-xs"
                                >
                                  <X className="size-3 shrink-0 text-red-400" />
                                  <span className="text-zinc-300 line-through">
                                    {formatNome(c.convidado)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )
                        })()
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </TableCell>

                    {/* Ações */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setModalEdicao(ins)
                            setModalItemId(ins.idItem)
                            setModalObservacao(ins.observacao ?? '')
                          }}
                          title={
                            ins.observacao ? 'Ver observação' : 'Sem observação'
                          }
                          className={
                            ins.observacao
                              ? 'text-amber-500 hover:text-amber-600'
                              : 'text-zinc-200 hover:text-zinc-400'
                          }
                        >
                          <MessageCircle className="size-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setModalEdicao(ins)
                            setModalItemId(ins.idItem)
                            setModalObservacao(ins.observacao ?? '')
                          }}
                          className="text-zinc-400 hover:text-zinc-600"
                          title="Editar"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button
                              className="text-zinc-400 hover:text-red-500"
                              title="Remover"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Remover inscrição?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                {ins.pessoa.nome} será removido da Ceia.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  removerInscricao.mutate(ins.idPessoa)
                                }
                              >
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
          </TableBody>
          <TableFooter>
            {isLoading && <PaginationSkeleton totalCol={5} />}
            {!isLoading && !!ceia && (
              <Pagination
                pageIndex={pageIndex}
                totalCount={inscricoesFiltradas.length}
                perPage={perPage}
                totalCol={5}
                onPageChange={(idx) => setPageIndex(idx + 1)}
              />
            )}
          </TableFooter>
        </Table>
      </div>

      {/* Modal de edição */}
      <Dialog
        open={!!modalEdicao}
        onOpenChange={(open) => {
          if (!open) setModalEdicao(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modalEdicao
                ? modalEdicao.pessoa.apelido
                  ? `${modalEdicao.pessoa.apelido} (${modalEdicao.pessoa.nome})`
                  : `${modalEdicao.pessoa.nome} ${modalEdicao.pessoa.sobrenome}`
                : ''}
            </DialogTitle>
          </DialogHeader>
          {modalEdicao && ceia && (
            <div className="flex flex-col gap-4 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-500">O que vai levar</label>
                <Select value={modalItemId} onValueChange={setModalItemId}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(itensDisp ?? []).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-zinc-500">Observação</label>
                <Textarea
                  value={modalObservacao}
                  onChange={(e) => setModalObservacao(e.target.value)}
                  placeholder="Nenhuma observação..."
                  className="resize-none text-sm"
                  rows={3}
                />
              </div>
              <Button
                onClick={() =>
                  salvarEdicao.mutate({
                    idPessoa: modalEdicao.idPessoa,
                    idItem: modalItemId,
                    observacao: modalObservacao,
                  })
                }
                disabled={salvarEdicao.isPending || !modalItemId}
              >
                {salvarEdicao.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
